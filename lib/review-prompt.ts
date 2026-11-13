// lib/review-prompt.ts
// Uygulama içi mağaza değerlendirme istemi.
//
// Apple ve Google bu istemi yılda üç gösterimle sınırlar ve isteği sessizce
// yutabilir — yani "istedik" demek "gösterildi" demek değil. Bu yüzden ne
// zaman istediğimiz kritik: hakkı, kullanıcının uygulamadan fayda gördüğü
// bir ana saklıyoruz. İlk açılışta, hata sonrasında veya kota dolduğunda
// asla sorulmaz.

import AsyncStorage from '@react-native-async-storage/async-storage';
import * as StoreReview from 'expo-store-review';
import { Linking, Platform } from 'react-native';

import { logError } from './logger';

/** App Store Connect uygulama kimliği (eas.json → submit.ascAppId). */
const APP_STORE_ID = '6798183647';
const ANDROID_PACKAGE = 'app.getlottoai.android';

/**
 * Profil > "Uygulamayı değerlendir": mağaza sayfasını açar. Kullanıcı bir
 * düğmeye bastığı için kotalı uygulama içi istem yerine her zaman çalışan
 * bağlantı kullanılır (iOS'ta doğrudan yorum yazma ekranı).
 */
export async function openStoreReviewPage(): Promise<void> {
  const primary =
    Platform.OS === 'ios'
      ? `itms-apps://apps.apple.com/app/id${APP_STORE_ID}?action=write-review`
      : `market://details?id=${ANDROID_PACKAGE}`;
  const fallback =
    Platform.OS === 'ios'
      ? `https://apps.apple.com/app/id${APP_STORE_ID}?action=write-review`
      : `https://play.google.com/store/apps/details?id=${ANDROID_PACKAGE}`;
  try {
    await Linking.openURL(primary);
  } catch {
    try {
      await Linking.openURL(fallback);
    } catch (err) {
      logError('openStoreReviewPage', err);
    }
  }
}

const FIRST_SEEN_KEY = 'review:firstSeenAt';
const GOOD_MOMENT_KEY = 'review:goodMoments';
const LAST_ASKED_KEY = 'review:lastAskedAt';

/** Kurulumdan sonra bu kadar beklenir — yeni kullanıcıya sorulmaz. */
const MIN_DAYS_SINCE_FIRST_USE = 3;
/** Bu kadar olumlu an biriktikten sonra sorulur. */
const MIN_GOOD_MOMENTS = 5;
/** İki istem arasındaki en kısa süre. */
const MIN_DAYS_BETWEEN_ASKS = 120;

const DAY_MS = 24 * 60 * 60 * 1000;

async function readTime(key: string): Promise<number | null> {
  const raw = await AsyncStorage.getItem(key);
  if (!raw) return null;
  const value = Number(raw);
  return Number.isFinite(value) ? value : null;
}

/**
 * Kullanıcının uygulamadan fayda gördüğü bir anı sayar ve koşullar
 * uyuyorsa değerlendirme istemini açar. Çağıran taraf beklemez.
 */
export async function recordGoodMoment(): Promise<void> {
  try {
    const now = Date.now();

    const firstSeen = await readTime(FIRST_SEEN_KEY);
    if (firstSeen === null) {
      await AsyncStorage.setItem(FIRST_SEEN_KEY, String(now));
      return;
    }
    if (now - firstSeen < MIN_DAYS_SINCE_FIRST_USE * DAY_MS) return;

    const lastAsked = await readTime(LAST_ASKED_KEY);
    if (lastAsked !== null && now - lastAsked < MIN_DAYS_BETWEEN_ASKS * DAY_MS) return;

    const moments = Number(await AsyncStorage.getItem(GOOD_MOMENT_KEY)) || 0;
    const next = moments + 1;
    if (next < MIN_GOOD_MOMENTS) {
      await AsyncStorage.setItem(GOOD_MOMENT_KEY, String(next));
      return;
    }

    await requestNow(now);
  } catch (err) {
    logError('recordGoodMoment', err);
  }
}

/**
 * İstemi açar. Sayaç ve tarih istemden önce yazılır: istem gösterilemese
 * bile aynı anda tekrar tekrar denenmesin.
 */
async function requestNow(now: number): Promise<void> {
  if (!(await StoreReview.hasAction())) return;
  await AsyncStorage.multiSet([
    [GOOD_MOMENT_KEY, '0'],
    [LAST_ASKED_KEY, String(now)],
  ]);
  await StoreReview.requestReview();
}

const WIN_PENDING_KEY = 'review:winPending';

/**
 * Kayıtlı bir kolon ikramiye kategorisine girdi. Kontrol arka planda da
 * çalışabildiği için burada istem açılmaz; işaret bırakılır ve kullanıcı
 * sonucu Kolonlarım'da görürken `promptIfWinPending` açar.
 */
export async function recordWinMoment(): Promise<void> {
  try {
    await AsyncStorage.setItem(WIN_PENDING_KEY, '1');
  } catch (err) {
    logError('recordWinMoment', err);
  }
}

/**
 * Bekleyen bir ikramiye anı varsa istemi açar. En güçlü olumlu an olduğu
 * için olumlu an sayacını beklemez; yeni kullanıcı (3 gün) ve iki istem
 * arası (120 gün) kuralları yine geçerlidir. İşaret her durumda tüketilir.
 */
export async function promptIfWinPending(): Promise<void> {
  try {
    if ((await AsyncStorage.getItem(WIN_PENDING_KEY)) !== '1') return;
    await AsyncStorage.removeItem(WIN_PENDING_KEY);

    const now = Date.now();
    const firstSeen = await readTime(FIRST_SEEN_KEY);
    if (firstSeen === null || now - firstSeen < MIN_DAYS_SINCE_FIRST_USE * DAY_MS) return;

    const lastAsked = await readTime(LAST_ASKED_KEY);
    if (lastAsked !== null && now - lastAsked < MIN_DAYS_BETWEEN_ASKS * DAY_MS) return;

    await requestNow(now);
  } catch (err) {
    logError('promptIfWinPending', err);
  }
}
