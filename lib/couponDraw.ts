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
