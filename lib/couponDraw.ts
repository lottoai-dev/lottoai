// lib/couponDraw.ts — bir kolonun hangi çekilişle kontrol edileceğini seçer.
//
// Kolon, kaydedildiği andan SONRAKİ ilk çekilişe aittir. Çekilişler tabloda
// yalnızca gün olarak tutulur (draw_date_parsed = 'YYYY-MM-DD'); saat oyunun
// sabit çekiliş saatinden gelir. Türkiye 2016'dan beri yıl boyu UTC+3.

const TURKEY_UTC_OFFSET_HOURS = 3;

export type DrawTime = { drawHour: number; drawMinute: number };

/** 'YYYY-MM-DD' tarihli çekilişin gerçek anı (ms), Türkiye saatiyle. */
export function drawInstantMs(drawDateParsed: string, time: DrawTime): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(drawDateParsed);
  if (!m) return null;
  return Date.UTC(
    Number(m[1]),
    Number(m[2]) - 1,
    Number(m[3]),
    time.drawHour - TURKEY_UTC_OFFSET_HOURS,
    time.drawMinute,
  );
}

/**
 * Kolonun kaydedildiği an (ms). Yeni kolonlarda ISO `timestamp` var; çok eski
 * kolonlarda yalnızca 'GG.AA.YYYY' `date` olabilir — o günün başı (Türkiye) alınır.
 */
export function couponSavedAtMs(coupon: { timestamp?: string; date?: string }): number | null {
  if (coupon.timestamp) {
    const t = Date.parse(coupon.timestamp);
    if (Number.isFinite(t)) return t;
  }
  const m = coupon.date ? /^(\d{1,2})\.(\d{1,2})\.(\d{4})$/.exec(coupon.date) : null;
  if (!m) return null;
  return Date.UTC(Number(m[3]), Number(m[2]) - 1, Number(m[1]), -TURKEY_UTC_OFFSET_HOURS, 0);
}

/**
 * `draws` tarihe göre artan sıralı olmalı. Kolon kaydından sonra yapılan ilk
 * çekilişi döndürür; henüz yoksa null (kolon "Bekliyor" kalır).
 */
export function findDrawForCoupon<D extends { draw_date_parsed?: string | null }>(
  savedAtMs: number,
  draws: D[],
  time: DrawTime,
): D | null {
  for (const draw of draws) {
    if (!draw.draw_date_parsed) continue;
    const at = drawInstantMs(draw.draw_date_parsed, time);
    if (at !== null && at > savedAtMs) return draw;
  }
  return null;
}

export type DrawSchedule = DrawTime & { drawDays: number[] };

/**
 * Takvime göre kayıttan sonraki ilk çekilişin anı (ms). Tabloya henüz
 * düşmemiş çekilişler için kullanılır; özel/ertelenmiş çekilişleri bilmez.
 */
export function nextScheduledDrawMs(savedAtMs: number, schedule: DrawSchedule): number | null {
  if (!schedule.drawDays.length) return null;
  // Türkiye takvim gününü bulmak için anı UTC+3'e kaydırıp UTC alanlarını okuyoruz.
  const tr = new Date(savedAtMs + TURKEY_UTC_OFFSET_HOURS * 3600_000);
  const y = tr.getUTCFullYear();
  const m = tr.getUTCMonth();
  const d = tr.getUTCDate();
  for (let k = 0; k <= 7; k++) {
    const weekday = new Date(Date.UTC(y, m, d + k)).getUTCDay();
    if (!schedule.drawDays.includes(weekday)) continue;
    const at = Date.UTC(y, m, d + k, schedule.drawHour - TURKEY_UTC_OFFSET_HOURS, schedule.drawMinute);
    if (at > savedAtMs) return at;
  }
  return null;
}

const MONTHS_TR = ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'];
const DAYS_TR = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];

/** Örn. "14 Kas Cmt 21:30" (Türkiye saati). */
export function formatDrawMoment(ms: number, withTime = true): string {
  const tr = new Date(ms + TURKEY_UTC_OFFSET_HOURS * 3600_000);
  const base = `${tr.getUTCDate()} ${MONTHS_TR[tr.getUTCMonth()]} ${DAYS_TR[tr.getUTCDay()]}`;
  if (!withTime) return base;
  const hh = String(tr.getUTCHours()).padStart(2, '0');
  const mm = String(tr.getUTCMinutes()).padStart(2, '0');
  return `${base} ${hh}:${mm}`;
}

/** Bekleyen kolon için kısa açıklama; hesaplanamazsa null. */
export function pendingDrawLabel(
  coupon: { timestamp?: string; date?: string },
  schedule: DrawSchedule | undefined,
  nowMs: number,
): string | null {
  if (!schedule) return null;
  const savedAt = couponSavedAtMs(coupon);
  if (savedAt === null) return null;
  const at = nextScheduledDrawMs(savedAt, schedule);
  if (at === null) return null;
  return at > nowMs
    ? `${formatDrawMoment(at)} çekilişi`
    : `${formatDrawMoment(at, false)} çekilişi · sonuç bekleniyor`;
}

/**
 * 'YYYY-MM-DD' çekiliş gününden bugüne kaç Türkiye takvim günü geçti
 * (0 = bugün, 1 = dün). Tarih okunamazsa null.
 */
export function turkeyDaysSince(drawDateParsed: string | null | undefined, nowMs: number = Date.now()): number | null {
  const m = drawDateParsed ? /^(\d{4})-(\d{2})-(\d{2})/.exec(drawDateParsed) : null;
  if (!m) return null;
  const drawDay = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const tr = new Date(nowMs + TURKEY_UTC_OFFSET_HOURS * 3600_000);
  const today = Date.UTC(tr.getUTCFullYear(), tr.getUTCMonth(), tr.getUTCDate());
  return Math.round((today - drawDay) / 86_400_000);
}

/** Sonuç "yeni" rozeti: çekiliş bugün ya da dün (Türkiye) yapıldıysa. */
export function isRecentDraw(drawDateParsed: string | null | undefined, nowMs: number = Date.now()): boolean {
  const days = turkeyDaysSince(drawDateParsed, nowMs);
  return days !== null && days >= 0 && days <= 1;
}

/**
 * Çekilişin gününü 'YYYY-MM-DD' olarak verir: önce draw_date_parsed, yoksa
 * (eski önbellek) metin tarih — "14.11.2026" ya da "14/11/2026".
 */
export function drawDayIso(draw: { draw_date?: string | null; draw_date_parsed?: string | null }): string | null {
  if (draw.draw_date_parsed && /^\d{4}-\d{2}-\d{2}/.test(draw.draw_date_parsed)) {
    return draw.draw_date_parsed.slice(0, 10);
  }
  const m = draw.draw_date ? /^(\d{1,2})[./](\d{1,2})[./](\d{4})$/.exec(draw.draw_date.trim()) : null;
  if (!m) return null;
  return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
}
