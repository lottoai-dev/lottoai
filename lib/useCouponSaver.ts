// lib/useCouponSaver.ts — Kolon Üret ve Lota'nın ortak "Kolonu kaydet" akışı.
import { useRouter } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

import { useAlert } from '../contexts/AlertContext';
import { useAuth } from '../contexts/AuthContext';
import { track } from './analytics';
import { getGameByName } from './games';
import {
  couponEntryKey,
  isDuplicateCoupon,
  loadSavedCoupons,
  persistSavedCoupon,
  type CouponEntry,
} from './saveCoupon';

export function useCouponSaver() {
  const router = useRouter();
  const { user } = useAuth();
  const { showAlert, showToast } = useAlert();
  const busyRef = useRef(false);
  const [saving, setSaving] = useState(false);
  const [savedKey, setSavedKey] = useState<string | null>(null);

  const goToSaved = useCallback(() => router.push('/(tabs)/saved'), [router]);

  /** Bu kolon bu ekranda az önce kaydedildi mi? (Buton "Kaydedildi" olur.) */
  const isSaved = useCallback(
    (entry: CouponEntry | null) => !!entry && savedKey === couponEntryKey(entry),
    [savedKey],
  );

  const persist = useCallback(
    async (entry: CouponEntry) => {
      if (busyRef.current) return;
      busyRef.current = true;
      setSaving(true);
      try {
        await persistSavedCoupon(entry);
        track({ name: 'coupon_saved', props: { game: getGameByName(entry.game)?.id ?? entry.game } });
        setSavedKey(couponEntryKey(entry));
        showToast("Kolonun Kolonlarım'a eklendi.", { label: 'Git', onPress: goToSaved });
      } catch {
        showAlert('Hata', 'Kolon kaydedilemedi.');
      } finally {
        busyRef.current = false;
        setSaving(false);
      }
    },
    [goToSaved, showAlert, showToast],
  );

  const saveOne = useCallback(
    async (entry: CouponEntry) => {
      if (busyRef.current) return;
      if (!user) {
        router.push('/login' as any);
        return;
      }
      try {
        const coupons = await loadSavedCoupons();
        if (isDuplicateCoupon(coupons, entry)) {
          showAlert(
            'Aynı kolon zaten kayıtlı',
            'Bu kombinasyon daha önce kaydedilmiş. Yine de kaydetmek ister misin?',
            [
              { text: 'Vazgeç', style: 'cancel' },
              { text: 'Yine de kaydet', onPress: () => void persist(entry) },
            ],
          );
          return;
        }
      } catch {
        showAlert('Hata', 'Kolon kaydedilemedi.');
        return;
      }
      await persist(entry);
    },
    [persist, router, showAlert, user],
  );

  /** Geçmişten toplu kayıt sonrası kısa bildirim. */
  const notifyBulkSaved = useCallback(
    (savedCount: number, game?: string) => {
      if (savedCount > 0) {
        track({
          name: 'coupons_saved_bulk',
          props: { game: (game && getGameByName(game)?.id) || game || 'unknown', count: savedCount },
        });
        showToast(`${savedCount} kolon Kolonlarım'a eklendi.`, { label: 'Git', onPress: goToSaved });
      } else {
        showToast('Geçmişteki kolonlar zaten kayıtlıydı. Liste temizlendi.');
      }
    },
    [goToSaved, showToast],
  );

  return { saving, saveOne, isSaved, notifyBulkSaved };
}
