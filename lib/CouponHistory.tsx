// lib/CouponHistory.tsx
// "Geçmiş performans" — kolonu tüm geçmiş çekilişlerle karşılaştırır.
// Tutuşlar oyunun ikramiye kategorilerine göre (ör. Şans Topu 4+1) sayılır;
// ikramiye kuralı Kolonlarım ile aynıdır (couponMatch). Geçmiş, gelecek çekilişi etkilemez.

import React, { useEffect, useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '../components/ui/text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LoadingState } from '../components/ui/states';
import { AppTheme, GameAccent } from '../constants/theme';
import {
  computeMatchRank,
  getMatchDisplay,
  hasMainPrize,
  isJackpotTier,
  matchCouponToDraw,
  parseSuperStar,
  type MatchDisplayInput,
} from './couponMatch';
import { GAME_COLORS, getGameByName } from './games';
import { softHaptic } from './haptics';
import { CloseIcon } from './icons';
import { safeQuery, supabase } from './supabase';
import { useTheme } from './theme';

type Props = {
  game: string;
  numbers: number[];
  bonus: number[];
  superStar?: number;
  visible: boolean;
  onClose: () => void;
};

type Category = {
  /** Ör. "4+1", "5+1", "3", "0". */
  label: string;
  rank: number;
  count: number;
  /** Bu kategori ana sayılarla ikramiye kazandırır mı (SüperStar hariç). */
  prize: boolean;
  jackpot: boolean;
  /** En son görüldüğü çekilişin tarihi. */
  lastDate: string;
};

type HistoryResult = {
  totalDraws: number;
  /** İkramiye kazandıracağı çekiliş sayısı (SüperStar dahil). */
  prizeDraws: number;
  /** Rank'e göre azalan; yalnız görülmüş kategoriler. */
  categories: Category[];
  /** SüperStar oynandıysa "N+SüperStar" kategorileri; oynanmadıysa null. */
  superStar: {
    /** SüperStar verisi olan çekiliş sayısı (eski çekilişlerde "0" = veri yok). */
    draws: number;
    hits: number;
    /** Hepsi ikramiyeli; rank'e göre azalan. */
    categories: Pick<Category, 'label' | 'rank' | 'count' | 'lastDate'>[];
  } | null;
  recent: { date: string; draw_no: string; label: string; prize: boolean }[];
};

const historyCache = new Map<string, HistoryResult>();

function cacheKey(game: string, numbers: number[], bonus: number[], superStar?: number) {
  return `${game}|${numbers.join(',')}|${bonus.join(',')}|${superStar ?? ''}`;
}

/** Oyunun ikramiye tablosundaki adıyla kategori. */
function categoryLabel(game: string, main: number, bonusHit: boolean, joker: boolean): string {
  if (game === 'Şans Topu') return bonusHit ? `${main}+1` : String(main);
  if (game === 'Çılgın Sayısal Loto' && joker) return '5+1';
  return String(main);
}

/** Binom katsayısı C(n, k); küçük n için yeterince hassas. */
function comb(n: number, k: number): number {
  if (k < 0 || k > n) return 0;
  let r = 1;
  for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i;
  return r;
}

export default function CouponHistory({ game, numbers, bonus, superStar, visible, onClose }: Props) {
  const theme = useTheme();
  const c = theme.colors;
  const insets = useSafeAreaInsets();
  const s = useMemo(() => makeStyles(theme), [theme]);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<HistoryResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const gameConfig = getGameByName(game);
  const gameId = gameConfig?.id ?? 'cilgin';
  const mainColor = GameAccent[gameId] ?? c.brand;
  const starColor = GAME_COLORS[game]?.superstar ?? c.gold;

  const catColor = (cat: { prize: boolean; jackpot: boolean }) =>
    cat.jackpot ? c.gold : cat.prize ? mainColor : c.text3;

  useEffect(() => {
    if (!visible) {
      setResult(null);
      setError(null);
      return;
    }

    let cancelled = false;

    const analyze = async () => {
      const key = cacheKey(game, numbers, bonus, superStar);
      const cached = historyCache.get(key);
      if (cached) {
        setResult(cached);
        setError(null);
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);
      setResult(null);

      type DrawRow = {
        numbers: string;
        bonus: string;
        superstar: number | string | null;
        draw_date: string;
        draw_no: string;
      };

      const { data, error: err } = await safeQuery<DrawRow[]>(
        async () =>
          supabase
            .from('draws')
            .select('numbers, bonus, superstar, draw_date, draw_no')
            .eq('game', game)
            .order('draw_date_parsed', { ascending: false }),
        'Geçmiş veriler yüklenirken bir sorun oluştu.',
      );

      if (cancelled) return;

      if (err || !data) {
        setError(err || 'Veri bulunamadı.');
        setLoading(false);
        return;
      }

      const coupon = { game, numbers, bonus, superStar: superStar ?? null };
      const playedSuperStar = superStar != null;
      const byLabel = new Map<string, Category>();
      let prizeDraws = 0;
      let ssHits = 0;
      let ssDraws = 0;
      const ssByLabel = new Map<string, NonNullable<HistoryResult['superStar']>['categories'][number]>();
      const recent: HistoryResult['recent'] = [];

      for (const draw of data) {
        const m = matchCouponToDraw(coupon, draw);
        const bonusHit = m.matchedBonus.length > 0;
        const input: MatchDisplayInput = {
          game,
          mainMatchCount: m.mainMatchCount,
          matchedJoker: m.matchedJoker,
          matchedSuperStar: m.matchedSuperStar,
          matchedBonusCount: m.matchedBonus.length,
          playedSuperStar,
        };
        const mainOnly: MatchDisplayInput = { ...input, matchedSuperStar: false, playedSuperStar: false };
        const label = categoryLabel(game, m.mainMatchCount, bonusHit, m.matchedJoker);
        const prize = getMatchDisplay(input).hasPrize;

        let cat = byLabel.get(label);
        if (!cat) {
          cat = {
            label,
            rank: computeMatchRank(mainOnly),
            count: 0,
            prize: hasMainPrize(mainOnly),
            jackpot: isJackpotTier(mainOnly),
            lastDate: draw.draw_date,
          };
          byLabel.set(label, cat);
        }
        cat.count += 1;

        if (prize) prizeDraws += 1;
        if (playedSuperStar && parseSuperStar(draw.superstar) !== null) ssDraws += 1;
        if (m.matchedSuperStar) {
          // Resmi tablo: 6, 5+1 (Joker), 5 … 0 + SüperStar — SüperStar tutunca hepsi ikramiyeli.
          ssHits += 1;
          const ssLabel = `${label}+SS`;
          let ssCat = ssByLabel.get(ssLabel);
          if (!ssCat) {
            ssCat = { label: ssLabel, rank: computeMatchRank(mainOnly), count: 0, lastDate: draw.draw_date };
            ssByLabel.set(ssLabel, ssCat);
          }
          ssCat.count += 1;
        }

        if (recent.length < 5) {
          const ssPart = playedSuperStar && m.matchedSuperStar ? ' + SS' : '';
          recent.push({ date: draw.draw_date, draw_no: draw.draw_no, label: `${label}${ssPart}`, prize });
        }
      }

      const next: HistoryResult = {
        totalDraws: data.length,
        prizeDraws,
        categories: [...byLabel.values()].sort((a, b) => b.rank - a.rank),
        superStar: playedSuperStar
          ? {
              draws: ssDraws,
              hits: ssHits,
              categories: [...ssByLabel.values()].sort((a, b) => b.rank - a.rank),
            }
          : null,
        recent,
      };

      historyCache.set(key, next);
      if (historyCache.size > 40) {
        const oldest = historyCache.keys().next().value;
        if (oldest != null) historyCache.delete(oldest);
      }

      setResult(next);
      setLoading(false);
    };

    analyze();
    return () => {
      cancelled = true;
    };
  }, [visible, game, numbers, bonus, superStar]);

  // En iyi sonuç: en yüksek kategori; On Numara'da "0 bilen" gibi ikramiyeli olanlar da sıralamada yer alır.
  // SüperStar oynandıysa "N+SS" kategorileri de yarışır: en düşük olasılıklı (en nadir) sonuç kazanır.
  // Ör. 2+SS (%0,05) 3 bilmekten (%0,31) daha nadirdir ve resmi tabloda daha yüksek ikramiyelidir.
  const best = useMemo(() => {
    if (!result) return null;
    const top = result.categories[0];
    const main = top ? { label: top.label, count: top.count, lastDate: top.lastDate, color: catColor(top) } : null;
    const ss = result.superStar?.categories ?? [];
    if (ss.length === 0 || !top) return main;
    const picked = numbers.length;
    const maxN = gameConfig?.max ?? 90;
    const pMain = (label: string) => {
      const joker = label.startsWith('5+1');
      const k = parseInt(label, 10);
      const p = (comb(picked, k) * comb(maxN - picked, picked - k)) / comb(maxN, picked);
      return joker ? p / (maxN - picked) : p;
    };
    const ssMax = maxN; // SüperStar 1–90 arası ayrı küreden çekilir.
    const bestSs = ss.reduce((a, b) => (pMain(b.label) < pMain(a.label) ? b : a));
    if (pMain(bestSs.label) / ssMax < pMain(top.label)) {
      return { label: bestSs.label, count: bestSs.count, lastDate: bestSs.lastDate, color: starColor };
    }
    return main;
    // catColor/starColor tema ve oyundan türer; result değişince yeniden hesaplanır.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [result, numbers.length, gameConfig?.max]);
  const maxCatCount = result ? Math.max(1, ...result.categories.map((x) => x.count)) : 1;
  const maxSsCount = result?.superStar ? Math.max(1, ...result.superStar.categories.map((x) => x.count)) : 1;

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
      <View style={[s.overlay, { backgroundColor: c.overlay }]}>
        <View style={[s.sheet, { backgroundColor: c.surface, paddingBottom: insets.bottom + 16 }]}>
          <View style={s.grabber} />
          <View style={s.head}>
            <View style={{ flex: 1 }}>
              <Text style={s.title}>Geçmiş performans</Text>
              <Text style={s.subtitle}>{game}</Text>
            </View>
            <Pressable
              onPress={() => {
                softHaptic();
                onClose();
              }}
              style={[s.close, { backgroundColor: c.surfaceAlt }]}
              hitSlop={8}
            >
              <CloseIcon color={c.text2} size={20} />
            </Pressable>
          </View>

          {loading ? (
            <LoadingState label="Geçmiş çekilişler taranıyor…" />
          ) : error ? (
            <Text style={[s.scanned, { color: c.danger }]}>{error}</Text>
          ) : result ? (
            <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: 520 }}>
              <Text style={s.scanned}>
                Bu kolon {result.totalDraws} geçmiş çekilişin{' '}
                <Text style={{ color: result.prizeDraws > 0 ? mainColor : c.text, fontFamily: theme.font.bold }}>
                  {result.prizeDraws}
                </Text>{' '}
                tanesinde ikramiye kazanırdı.
              </Text>

              <View style={s.statsGrid}>
                <Stat
                  value={best ? best.label : '—'}
                  label="En iyi"
                  sub={best ? `${best.count} kez` : ''}
                  color={best ? best.color : c.text3}
                  theme={theme}
                />
                <Stat
                  value={String(result.prizeDraws)}
                  label="İkramiye"
                  sub="çekiliş"
                  color={result.prizeDraws > 0 ? mainColor : c.text2}
                  theme={theme}
                />
              </View>
              {best ? <Text style={s.note}>En iyi sonuç en son {best.lastDate} çekilişinde.</Text> : null}
              <Text style={s.note}>Geçmiş sonuçlar gelecek çekilişi etkilemez.</Text>

              <Text style={s.section}>Kategori dağılımı</Text>
              <View style={s.distCard}>
                {[
                  { title: 'İkramiyeli', cats: result.categories.filter((x) => x.prize) },
                  { title: 'İkramiye yok', cats: result.categories.filter((x) => !x.prize) },
                ]
                  .filter((g) => g.cats.length > 0)
                  .map((group, gi) => (
                    <View key={group.title} style={[s.group, gi > 0 && { borderTopWidth: 1, borderTopColor: c.hairline }]}>
                      <Text style={s.groupTitle}>{group.title}</Text>
                      {group.cats.map((cat) => {
                        const pct = (cat.count / result.totalDraws) * 100;
                        const color = catColor(cat);
                        return (
                          <View key={cat.label} style={s.distRow}>
                            <View style={[s.catPill, { backgroundColor: `${color}1F` }]}>
                              <Text style={[s.catPillText, { color }]}>{cat.label}</Text>
                            </View>
                            <View style={[s.distTrack, { backgroundColor: c.hairline }]}>
                              <View
                                style={[
                                  s.distFill,
                                  { width: `${Math.max((cat.count / maxCatCount) * 100, 2)}%`, backgroundColor: color },
                                ]}
                              />
                            </View>
                            <Text style={s.distCount}>{cat.count}x</Text>
                            <Text style={s.distPct}>%{pct.toFixed(1).replace('.', ',')}</Text>
                          </View>
                        );
                      })}
                    </View>
                  ))}
              </View>

              {result.superStar ? (
                <>
                  <Text style={s.section}>SüperStar kategorileri</Text>
                  <View style={s.distCard}>
                    <Text style={s.groupTitle}>
                      {result.superStar.hits > 0
                        ? `SüperStar ${result.superStar.draws} çekilişin ${result.superStar.hits} tanesinde tuttu.`
                        : `SüperStar ${result.superStar.draws} çekilişte hiç tutmadı.`}
                    </Text>
                    {result.superStar.categories.map((cat) => {
                      const pct = (cat.count / Math.max(1, result.superStar!.draws)) * 100;
                      return (
                        <View key={cat.label} style={s.distRow}>
                          <View style={[s.catPill, s.ssPill, { backgroundColor: `${starColor}26` }]}>
                            <Text style={[s.catPillText, { color: starColor }]}>{cat.label}</Text>
                          </View>
                          <View style={[s.distTrack, { backgroundColor: c.hairline }]}>
                            <View
                              style={[
                                s.distFill,
                                {
                                  width: `${Math.max((cat.count / maxSsCount) * 100, 2)}%`,
                                  backgroundColor: starColor,
                                },
                              ]}
                            />
                          </View>
                          <Text style={s.distCount}>{cat.count}x</Text>
                          <Text style={s.distPct}>%{pct.toFixed(1).replace('.', ',')}</Text>
                        </View>
                      );
                    })}
                  </View>
                </>
              ) : null}

              <Text style={s.section}>Son çekilişler</Text>
              <View style={s.recentCard}>
                {result.recent.map((m, i) => {
                  const color = m.prize ? mainColor : c.text3;
                  return (
                    <View
                      key={`${m.draw_no}-${i}`}
                      style={[
                        s.recentRow,
                        i < result.recent.length - 1 && { borderBottomWidth: 1, borderBottomColor: c.hairline },
                      ]}
                    >
                      <Text style={s.recentDate}>{m.date}</Text>
                      <Text style={s.recentNo}>No: {m.draw_no}</Text>
                      <View style={[s.recentBadge, { backgroundColor: `${color}1A` }]}>
                        <Text style={[s.recentBadgeText, { color }]}>{m.label}</Text>
                      </View>
                    </View>
                  );
                })}
              </View>
            </ScrollView>
          ) : null}
        </View>
      </View>
    </Modal>
  );
}

function Stat({
  value,
  label,
  sub,
  color,
  theme,
}: {
  value: string;
  label: string;
  sub: string;
  color: string;
  theme: AppTheme;
}) {
  const c = theme.colors;
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: c.surfaceAlt,
        borderRadius: theme.radius.md,
        padding: 12,
        alignItems: 'center',
      }}
    >
      <Text
        style={{ fontFamily: theme.font.extrabold, fontSize: 24, color }}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.7}
      >
        {value}
      </Text>
      <Text style={{ ...theme.typography.caption, fontFamily: theme.font.bold, color: c.text, marginTop: 4 }}>
        {label}
      </Text>
      <Text style={{ ...theme.typography.micro, color: c.text3, marginTop: 2, letterSpacing: 0 }} numberOfLines={1}>
        {sub}
      </Text>
    </View>
  );
}

function makeStyles(theme: AppTheme) {
  const c = theme.colors;
  const { spacing, radius, typography: ty } = theme;
  return StyleSheet.create({
    overlay: { flex: 1, justifyContent: 'flex-end' },
    sheet: { borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: spacing.xl },
    grabber: {
      alignSelf: 'center',
      width: 40,
      height: 4,
      borderRadius: 2,
      backgroundColor: c.border,
      marginBottom: spacing.lg,
    },
    head: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.lg },
    title: { ...ty.h2, color: c.text },
    subtitle: { ...ty.caption, color: c.text2, marginTop: 3 },
    close: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
    scanned: { ...ty.bodyMedium, color: c.text2, textAlign: 'center', marginBottom: spacing.lg },
    statsGrid: { flexDirection: 'row', gap: 10, marginBottom: spacing.md },
    note: { ...ty.caption, color: c.text3, marginBottom: 6 },
    section: { ...ty.title, color: c.text, marginBottom: 10, marginTop: spacing.lg },
    distCard: { backgroundColor: c.surfaceAlt, borderRadius: radius.lg, padding: 14, paddingTop: 8, gap: 10 },
    distRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
    catPill: { minWidth: 44, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, alignItems: 'center' },
    catPillText: { ...ty.caption, fontFamily: theme.font.bold, fontVariant: ['tabular-nums'] },
    distTrack: { flex: 1, height: 8, borderRadius: 4, overflow: 'hidden' },
    distFill: { height: '100%', borderRadius: 4 },
    distCount: { ...ty.caption, color: c.text, width: 40, textAlign: 'right', fontFamily: theme.font.bold },
    distPct: { ...ty.caption, color: c.text3, width: 44, textAlign: 'right' },
    group: { gap: 8, paddingTop: 2 },
    ssPill: { minWidth: 56 },
    groupTitle: { ...ty.caption, color: c.text3, fontFamily: theme.font.semibold, marginTop: 6 },
    legendText: { ...ty.caption, color: c.text3 },
    recentCard: {
      backgroundColor: c.surfaceAlt,
      borderRadius: radius.lg,
      paddingHorizontal: 14,
      marginBottom: spacing.lg,
    },
    recentRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 12 },
    recentDate: { ...ty.caption, color: c.text, flex: 1 },
    recentNo: { ...ty.caption, color: c.text3 },
    recentBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
    recentBadgeText: { ...ty.caption, fontFamily: theme.font.bold },
  });
}
