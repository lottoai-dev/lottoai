// components/results/AnalyzeTab.tsx
// Sayı analizi: kullanıcı toplara dokunarak sayı seçer; her sayının geçmişteki
// sıklığı, gecikmesi ve birlikte çıktığı sayılar ortalamayla karşılaştırılarak
// gösterilir. Yalnızca geçmişi özetler, gelecek çekiliş hakkında bir şey söylemez.
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { Text } from '../ui/text';

import { AppTheme } from '../../constants/theme';
import { getGameAccentColor, type Game } from '../../lib/games';
import { softHaptic } from '../../lib/haptics';
import { SearchIcon } from '../../lib/icons';
import { safeQuery, supabase } from '../../lib/supabase';
import { useTheme } from '../../lib/theme';
import { NumberBall } from '../ui/number-ball';
import { EmptyState, ErrorState, LoadingState } from '../ui/states';
import { Surface } from '../ui/surface';

type DrawRow = { numbers: string; draw_date: string; draw_date_parsed: string | null };

function parseNumbers(str: string): number[] {
  return str.split(' - ').map((n) => parseInt(n.trim(), 10)).filter((n) => !isNaN(n));
}

const GRID_COLUMNS = 8;
const GRID_GAP = 6;
const MAX_SELECTED = 10;
const DAY_MS = 86_400_000;

type Stat = {
  number: number;
  count: number;
  /** count'un tüm sayıların ortalamasına göre farkı (%), yuvarlanmış. */
  diffPct: number;
  lastSeen: string | null;
  daysAgo: number | null;
  missingSince: number;
  /** Ortalama kaç çekilişte bir çıktığı; hiç çıkmadıysa null. */
  typicalGap: number | null;
  topPairs: number[];
};

/** 'YYYY-MM-DD' çekilişinden bugüne (Türkiye takvimiyle) kaç gün geçti. */
function daysSince(dateParsed: string | null, nowMs: number): number | null {
  const m = dateParsed ? /^(\d{4})-(\d{2})-(\d{2})/.exec(dateParsed) : null;
  if (!m) return null;
  const drawDay = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const tr = new Date(nowMs + 3 * 3600_000);
  const today = Date.UTC(tr.getUTCFullYear(), tr.getUTCMonth(), tr.getUTCDate());
  return Math.max(0, Math.round((today - drawDay) / DAY_MS));
}

function daysAgoLabel(days: number): string {
  if (days === 0) return 'bugün';
  if (days === 1) return 'dün';
  return `${days} gün önce`;
}

function diffLabel(pct: number): string {
  if (Math.abs(pct) < 5) return 'ortalama civarında';
  return pct > 0 ? `%${pct} daha sık` : `%${-pct} daha seyrek`;
}

export function AnalyzeTab({ game, refreshKey = 0 }: { game: Game; refreshKey?: number }) {
  const theme = useTheme();
  const c = theme.colors;
  const s = useMemo(() => makeStyles(theme), [theme]);
  const mainColor = getGameAccentColor(game.id);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [draws, setDraws] = useState<DrawRow[]>([]);
  const [selected, setSelected] = useState<number[]>([]);
  const [gridWidth, setGridWidth] = useState(0);

  const loadDraws = useCallback(
    () =>
      safeQuery(
        () =>
          supabase
            .from('draws')
            .select('numbers, draw_date, draw_date_parsed')
            .eq('game', game.name)
            .order('draw_date_parsed', { ascending: false }),
        'Veriler yüklenirken bir sorun oluştu.',
      ),
    [game.name],
  );

  const fetchDraws = useCallback(async () => {
    setError(null);
    setLoading(true);
    setSelected([]);
    setDraws([]);
    const { data, error: err } = await loadDraws();
    if (err) setError(err);
    else if (data) setDraws(data);
    setLoading(false);
  }, [loadDraws]);

  useEffect(() => {
    void fetchDraws();
  }, [fetchDraws]);

  useEffect(() => {
    if (refreshKey === 0) return;
    (async () => {
      const { data, error: err } = await loadDraws();
      if (err) setError(err);
      else if (data) setDraws(data);
    })();
    // Yalnızca yenile tetiklenince; oyun değişimi fetchDraws ile yükleniyor.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshKey]);

  /** Tüm çekilişler bir kez işlenir; seçim değişince yalnızca okunur. */
  const index = useMemo(() => {
    const parsed = draws.map((d) => parseNumbers(d.numbers).filter((n) => n >= 1 && n <= game.max));
    const counts = new Array<number>(game.max + 1).fill(0);
    const firstIdx = new Array<number>(game.max + 1).fill(-1);
    parsed.forEach((nums, i) => {
      for (const n of nums) {
        counts[n] += 1;
        if (firstIdx[n] === -1) firstIdx[n] = i;
      }
    });
    let sum = 0;
    for (let n = 1; n <= game.max; n++) sum += counts[n];
    return { parsed, counts, firstIdx, avgCount: game.max > 0 ? sum / game.max : 0 };
  }, [draws, game.max]);

  const stats = useMemo<Stat[]>(() => {
    const now = Date.now();
    const total = index.parsed.length;
    return selected.map((num) => {
      const count = index.counts[num] ?? 0;
      const first = index.firstIdx[num] ?? -1;
      const pairFreq = new Map<number, number>();
      if (count > 0) {
        for (const nums of index.parsed) {
          if (!nums.includes(num)) continue;
          for (const p of nums) if (p !== num) pairFreq.set(p, (pairFreq.get(p) ?? 0) + 1);
        }
      }
      const topPairs = [...pairFreq.entries()]
        .sort((a, b) => b[1] - a[1] || a[0] - b[0])
        .slice(0, 3)
        .map(([n]) => n);
      return {
        number: num,
        count,
        diffPct: index.avgCount > 0 ? Math.round((count / index.avgCount - 1) * 100) : 0,
        lastSeen: first >= 0 ? draws[first].draw_date : null,
        daysAgo: first >= 0 ? daysSince(draws[first].draw_date_parsed, now) : null,
        missingSince: first >= 0 ? first : total,
        typicalGap: count > 0 ? Math.round(total / count) : null,
        topPairs,
      };
    });
  }, [selected, index, draws]);

  const lastDraw = index.parsed[0] ?? [];
  const maxSelected = Math.max(MAX_SELECTED, lastDraw.length);
  const selectedSet = useMemo(() => new Set(selected), [selected]);

  const toggle = (n: number) => {
    softHaptic();
    setSelected((prev) => {
      if (prev.includes(n)) return prev.filter((x) => x !== n);
      if (prev.length >= maxSelected) return prev;
      return [...prev, n];
    });
  };

  const pickLastDraw = () => {
    if (lastDraw.length === 0) return;
    softHaptic();
    setSelected([...lastDraw].sort((a, b) => a - b));
  };

  const clear = () => {
    softHaptic();
    setSelected([]);
  };

  const onGridLayout = (e: LayoutChangeEvent) => {
    const w = Math.floor(e.nativeEvent.layout.width);
    if (w !== gridWidth) setGridWidth(w);
  };
  const ballSize = gridWidth > 0 ? Math.floor((gridWidth - GRID_GAP * (GRID_COLUMNS - 1)) / GRID_COLUMNS) : 0;

  if (error) return <ErrorState message={error} onRetry={fetchDraws} />;
  if (loading) return <LoadingState label="Veriler yükleniyor…" />;

  return (
    <View>
      <Surface style={s.inputCard}>
        <Text style={s.inputTitle}>Sayı analizi</Text>
        <Text style={s.inputLabel}>
          Analiz etmek istediğin sayılara dokun ({selected.length}/{maxSelected})
        </Text>
        <View style={s.actions}>
          <Pressable onPress={pickLastDraw} hitSlop={8} style={[s.chip, { backgroundColor: `${mainColor}1A` }]}>
            <Text style={[s.chipText, { color: mainColor }]}>Son çekilişi seç</Text>
          </Pressable>
          {selected.length > 0 ? (
            <Pressable onPress={clear} hitSlop={8} style={[s.chip, { backgroundColor: c.surfaceAlt }]}>
              <Text style={[s.chipText, { color: c.text2 }]}>Temizle</Text>
            </Pressable>
          ) : null}
        </View>
        <View style={s.grid} onLayout={onGridLayout}>
          {ballSize > 0
            ? Array.from({ length: game.max }, (_, i) => i + 1).map((n) => {
                const on = selectedSet.has(n);
                return (
                  <Pressable
                    key={n}
                    onPress={() => toggle(n)}
                    accessibilityRole="button"
                    accessibilityState={{ selected: on }}
                    accessibilityLabel={`${n}`}
                  >
                    <NumberBall
                      value={n}
                      color={on ? mainColor : undefined}
                      variant={on ? 'matched' : 'muted'}
                      size={ballSize}
                    />
                  </Pressable>
                );
              })
            : null}
        </View>
      </Surface>

      {stats.length > 0 ? (
        <>
          <View style={s.infoLine}>
            <Text style={s.infoLineText}>
              {draws.length} çekiliş · {game.name} · Geçmişi özetler, gelecek çekilişi tahmin etmez.
            </Text>
          </View>
          {stats.map((stat) => (
            <Surface key={stat.number} style={s.statCard}>
              <NumberBall value={stat.number} color={mainColor} variant="matched" size={46} />
              <View style={s.statInfo}>
                <Row label="Toplam çıkış" accent={mainColor} value={`${stat.count} kez`} theme={theme} />
                <Text style={s.subLine}>
                  Ortalama {Math.round(index.avgCount)} · {diffLabel(stat.diffPct)}
                </Text>
                <Row
                  label="Son çıkış"
                  value={
                    stat.lastSeen
                      ? stat.daysAgo !== null
                        ? `${stat.lastSeen} · ${daysAgoLabel(stat.daysAgo)}`
                        : stat.lastSeen
                      : 'Hiç çıkmadı'
                  }
                  theme={theme}
                />
                {stat.missingSince > 0 ? (
                  <Row label="Gecikme" value={`${stat.missingSince} çekiliş`} theme={theme} />
                ) : null}
                {stat.typicalGap !== null ? (
                  <Text style={s.subLine}>
                    {stat.typicalGap <= 1
                      ? 'Neredeyse her çekilişte çıkıyor'
                      : `Genelde ${stat.typicalGap} çekilişte bir çıkıyor`}
                  </Text>
                ) : null}
                {stat.topPairs.length > 0 ? (
                  <View style={s.pairsBlock}>
                    <Text style={s.statLabel}>En çok birlikte çıktığı</Text>
                    <View style={s.pairsRow}>
                      {stat.topPairs.map((p) => (
                        <NumberBall key={p} value={p} color={mainColor} variant="matched" size={30} />
                      ))}
                    </View>
                  </View>
                ) : null}
              </View>
            </Surface>
          ))}
        </>
      ) : (
        <EmptyState
          icon={<SearchIcon color={c.brand} size={28} />}
          title="Sayı seç"
          desc="Yukarıdan bir ya da birkaç sayıya dokun; her birinin geçmiş sıklığını, gecikmesini ve birlikte çıktığı sayıları ortalamayla karşılaştırarak gör."
        />
      )}
    </View>
  );
}

function Row({
  label,
  value,
  accent,
  theme,
}: {
  label: string;
  value: string;
  accent?: string;
  theme: AppTheme;
}) {
  const c = theme.colors;
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 7, gap: 8 }}>
      <Text style={{ ...theme.typography.caption, color: c.text3 }}>{label}</Text>
      <Text
        style={{
          ...theme.typography.bodySemibold,
          color: accent ?? c.text,
          fontVariant: ['tabular-nums'],
          flexShrink: 1,
          textAlign: 'right',
        }}
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.85}
      >
        {value}
      </Text>
    </View>
  );
}

function makeStyles(theme: AppTheme) {
  const c = theme.colors;
  const { spacing, radius, typography: ty } = theme;
  return StyleSheet.create({
    inputCard: {
      marginHorizontal: 20,
      padding: spacing.lg,
      marginBottom: spacing.lg,
      overflow: 'hidden',
    },
    inputTitle: { ...ty.h3, color: c.text, marginBottom: 3 },
    inputLabel: { ...ty.caption, color: c.text2, marginBottom: 12 },
    actions: { flexDirection: 'row', gap: 8, marginBottom: 14 },
    chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: radius.pill },
    chipText: { ...ty.caption, fontFamily: theme.font.semibold },
    grid: { flexDirection: 'row', flexWrap: 'wrap', gap: GRID_GAP },
    infoLine: { marginHorizontal: 20, marginBottom: 12 },
    infoLineText: { ...ty.caption, color: c.text3 },
    statCard: {
      marginHorizontal: 20,
      marginBottom: 10,
      padding: spacing.lg,
      flexDirection: 'row',
      gap: 14,
      alignItems: 'flex-start',
      overflow: 'hidden',
    },
    statInfo: { flex: 1 },
    statLabel: { ...ty.caption, color: c.text3 },
    subLine: { ...ty.caption, color: c.text3, marginTop: -3, marginBottom: 8 },
    pairsBlock: { marginTop: 4, paddingTop: 10, borderTopWidth: 1, borderTopColor: c.hairline },
    pairsRow: { flexDirection: 'row', gap: 6, marginTop: 7 },
  });
}
