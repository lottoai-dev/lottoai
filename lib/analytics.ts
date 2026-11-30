// lib/analytics.ts — kimliksiz kullanım ölçümü.
//
// Olaylar hesaba, e-postaya ya da cihaz kimliğine bağlanmaz: telefonda bir kez
// rastgele üretilen bir kurulum kimliği (install_id) kullanılır. Olaylar telefonda
// biriktirilir ve toplu gönderilir; internet yoksa kaybolmaz, sonra gönderilir.
// Hiçbir hata uygulamayı etkilemez. Supabase tablosu: public.app_events.
//
// Olay adları ve özellikleri bu dosyadaki `AnalyticsEvent` tipinde tanımlıdır;
// yeni bir olay eklerken önce buraya ekle.

import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { getLocales } from 'expo-localization';
import { AppState, Platform, type AppStateStatus } from 'react-native';

import { STORAGE_KEYS } from '../constants/storage-keys';
import { supabase } from './supabase';

type GameId = string;

/** Bütün olaylar ve izin verilen özellikleri. Kişisel veri koyma. */
export type AnalyticsEvent =
  | { name: 'session_start'; props: { lang: string } }
  | { name: 'onboarding_completed' }
  | { name: 'guest_session_started' }
  | { name: 'login_prompted'; props: { from: 'history' | 'filtered' | 'lota' | 'pro' | 'account_card' } }
  | { name: 'account_card'; props: { action: 'shown' | 'tapped' | 'dismissed' } }
  | { name: 'coupon_generated'; props: { game: GameId; source: 'generate' | 'lota'; filtered: boolean } }
  | { name: 'coupon_saved'; props: { game: GameId } }
  | { name: 'coupons_saved_bulk'; props: { game: GameId; count: number } }
  | { name: 'results_tab'; props: { tab: string; game: GameId } }
  | { name: 'stats_tab'; props: { tab: string; game: GameId } }
  | { name: 'history_opened'; props: { game: GameId } }
  | { name: 'quota_exhausted'; props: { feature: 'filtered_coupon' | 'report' | 'lota' } }
  | { name: 'paywall_viewed'; props: { from: string } }
  | { name: 'purchase_started'; props: { plan: string } }
  | { name: 'purchase_completed'; props: { plan: string } }
  | { name: 'purchase_cancelled'; props: { plan: string } }
  | { name: 'notification_opened'; props: { screen: string } };

type QueuedEvent = {
  name: string;
  props: Record<string, unknown>;
  occurred_at: string;
};

/** Uygulama bu kadar süre arka planda kalırsa öne gelişi yeni oturum sayılır. */
const SESSION_GAP_MS = 30 * 60 * 1000;
/** Bu kadar olay birikince ya da bu süre dolunca gönderilir. */
const FLUSH_COUNT = 20;
const FLUSH_DELAY_MS = 15_000;
/** Tek istekte en fazla, telefonda bekletilecek en fazla olay. */
const BATCH_SIZE = 50;
const MAX_QUEUE = 500;
/** Sunucu 7 günden eski olayı kabul etmez; bekleyen eskileri at. */
const MAX_AGE_MS = 6.5 * 24 * 60 * 60 * 1000;

const APP_VERSION = Constants.expoConfig?.version ?? null;
const PLATFORM = Platform.OS === 'ios' || Platform.OS === 'android' ? Platform.OS : 'web';

/**
 * Rastgele UUID v4. Kimlik yalnızca "aynı kurulum geri geldi mi" için; güvenlik
 * amacı yok. Yerel modül gerektirmesin diye Math.random kullanılır.
 */
function randomUuid(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (ch) => {
    const r = (Math.random() * 16) | 0;
    return (ch === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
}

let installId: string | null = null;
let queue: QueuedEvent[] = [];
let ready: Promise<void> | null = null;
let flushing = false;
/** Saklanan kuyruk okunmadan yazılırsa load() aynı olayları iki kez ekler. */
let loaded = false;
let flushTimer: ReturnType<typeof setTimeout> | null = null;
let backgroundedAt: number | null = null;

async function load(): Promise<void> {
  try {
    installId = await AsyncStorage.getItem(STORAGE_KEYS.ANALYTICS_INSTALL_ID);
    if (!installId) {
      installId = randomUuid();
      await AsyncStorage.setItem(STORAGE_KEYS.ANALYTICS_INSTALL_ID, installId);
    }
    const raw = await AsyncStorage.getItem(STORAGE_KEYS.ANALYTICS_QUEUE);
    const stored: QueuedEvent[] = raw ? JSON.parse(raw) : [];
    // load() sırasında eklenen olaylar kaybolmasın: önce saklananlar, sonra yeniler.
    queue = [...(Array.isArray(stored) ? stored : []), ...queue];
  } catch {
    // Saklama alanı okunamazsa yalnızca bellekte çalışılır.
    installId = installId ?? randomUuid();
  } finally {
    loaded = true;
    persist();
  }
}

function persist() {
  if (!loaded) return;
  AsyncStorage.setItem(STORAGE_KEYS.ANALYTICS_QUEUE, JSON.stringify(queue)).catch(() => {});
}

function scheduleFlush() {
  if (queue.length >= FLUSH_COUNT) {
    void flush();
    return;
  }
  if (flushTimer) return;
  flushTimer = setTimeout(() => {
    flushTimer = null;
    void flush();
  }, FLUSH_DELAY_MS);
}

/** Olay kaydeder. Asla hata fırlatmaz, beklemez. */
export function track(event: AnalyticsEvent): void {
  try {
    queue.push({
      name: event.name,
      props: 'props' in event ? (event.props as Record<string, unknown>) : {},
      occurred_at: new Date().toISOString(),
    });
    if (queue.length > MAX_QUEUE) queue = queue.slice(-MAX_QUEUE);
    persist();
    scheduleFlush();
  } catch {
    // Ölçüm hiçbir zaman uygulamayı bozmamalı.
  }
}

/** Bekleyen olayları gönderir. Başarısız olursa olaylar telefonda kalır. */
export async function flush(): Promise<void> {
  if (flushing) return;
  flushing = true;
  try {
    await (ready ?? Promise.resolve());
    const cutoff = Date.now() - MAX_AGE_MS;
    queue = queue.filter((e) => Date.parse(e.occurred_at) > cutoff);
    while (queue.length > 0 && installId) {
      const batch = queue.slice(0, BATCH_SIZE);
      const { error } = await supabase.from('app_events').insert(
        batch.map((e) => ({
          install_id: installId,
          name: e.name,
          props: e.props,
          occurred_at: e.occurred_at,
          app_version: APP_VERSION,
          platform: PLATFORM,
          is_dev: __DEV__,
        })),
      );
      if (error) break;
      queue = queue.slice(batch.length);
      persist();
    }
  } catch {
    // Ağ yok: sonra tekrar denenir.
  } finally {
    flushing = false;
  }
}

/** Telefon dili etiketi (ör. "tr-TR", "en-TR"); kişisel veri değil. */
function deviceLanguage(): string {
  try {
    return getLocales()[0]?.languageTag ?? 'unknown';
  } catch {
    return 'unknown';
  }
}

function onAppStateChange(state: AppStateStatus) {
  if (state === 'active') {
    if (backgroundedAt !== null && Date.now() - backgroundedAt > SESSION_GAP_MS) {
      track({ name: 'session_start', props: { lang: deviceLanguage() } });
    }
    backgroundedAt = null;
  } else if (state === 'background') {
    backgroundedAt = Date.now();
    void flush();
  }
}

let initialized = false;

/**
 * Uygulama açılışında çağrılır (app/_layout.tsx). Geliştirme modunda efektler iki
 * kez çalışabildiği için yalnızca ilk çağrı oturum başlatır ve dinleyici kurar.
 */
export function initAnalytics(): () => void {
  if (initialized) return () => {};
  initialized = true;
  ready = load();
  track({ name: 'session_start', props: { lang: deviceLanguage() } });
  AppState.addEventListener('change', onAppStateChange);
  // Dinleyici uygulama ömrü boyunca kalır; kök bileşen yeniden bağlansa da kaldırılmaz.
  return () => {};
}
