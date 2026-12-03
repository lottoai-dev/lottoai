# 1.2.3 yayın listesi

Sürüm `app.json` → `1.2.3`. İçerik:

- Telefon dili Türkçe değilse oyunlar görünmüyordu; ülke artık her zaman TR (`3449d6b`).
- Ölçüm olaylarının ~%12'si çift yazılıyordu; düzeltildi. `session_start` telefon dilini taşır.
- Misafir kolon kaydı ve Kolonlarım; ilk kayıtta Supabase anonim oturumu açılır, push
  token'ı bağlanır ve sonuç bildirimi gider (`6e58ff0`). Lota, filtreli kolon, geçmiş ve
  Pro hesap ister; `lota-generate` (v26) anonimi sunucuda reddeder.
- Kolonlarım'da kapatılabilir "Ücretsiz hesap oluştur" kartı.

> **Durum (3 Ara 2026):** Build'ler `c18ddc6`'dan: iOS 1.2.3 (12), Android 1.2.3 (16). Migration
> uygulandı, gizlilik politikası yayında. iOS 1.2.3 API ile hazırlandı (What's New, App Review
> notu 1. madde, build 12, Manual release) ve incelemeye gönderildi (WAITING_FOR_REVIEW).
> Android 16 sürüm notuyla Play Console'dan elle incelemeye gönderildi (3 Ara 2026; hizmet
> hesabının yayın izni yok). Yönetilen yayınlama açık: onaydan sonra "Değişiklikleri yayınla".
> Android 1.2.3 (16) onaylandı ve yayınlandı (3 Ara 2026). iOS incelemede.

## 1. Sunucu (build'den önce)

- [x] Supabase → Authentication → Allow anonymous sign-ins açık (30 Kas 2026).
- [x] `lota-generate` v26 yayında (30 Kas 2026).
- [x] Migration `20261203120000_purge_stale_guests.sql`: 180 gün açılmayan misafir hesaplarını
      günlük temizlik işinde siler.
- [x] Gizlilik politikası (getlottoai.app/legal): misafir kaydı, 180 gün silme, koşullar Madde 4.

## 2. Mağaza beyanları

Değişiklik gerekmiyor. Misafir kaydı rastgele bir kullanıcı kimliği ve push token'ı içerir;
App Store'da **User ID** (App Functionality, kimliğe bağlı) ve Play'de **Cihaz kimlikleri**
(push, uygulama işlevi) zaten beyan edilmiş. E-posta veya ad toplanmaz.

## 3. Build ve gönderim

```bash
eas build --platform all --profile production --non-interactive --no-wait
```

```bash
eas submit --platform ios --profile production --latest
```

```bash
eas submit --platform android --profile production --latest
```

## 4. Metinler

### What's New (App Store)

```
• Kolonlarını artık hesap açmadan kaydedebilir, sonuçlar açıklanınca bildirim alabilirsin.
• Telefon dili Türkçe olmayan cihazlarda oyunların görünmemesi düzeltildi.
• Performans ve kararlılık iyileştirmeleri.
```

### Sürüm notu (Google Play)

```
<tr-TR>
• Kolonlarını hesap açmadan kaydet, sonuçlar açıklanınca bildirim al.
• Telefon dili Türkçe olmayan cihazlarda oyunların görünmemesi düzeltildi.
• Performans ve kararlılık iyileştirmeleri.
</tr-TR>
```

### App Review notu — 1. madde (gerisi 1.2.2 ile aynı)

```
1. Update summary (v1.2.3): Saving columns and receiving result notifications no longer require an account. When a guest saves a column, the app creates an anonymous Supabase session (random ID, no e-mail or name) only to store the push token; App Privacy already covers this (User ID, App Functionality). Lota AI, filtered columns, column history and LottoAI Pro still require sign-in, so the existing test account steps are unchanged. Also fixes games not appearing on devices whose language is not Turkish. The privacy policy at https://getlottoai.app/legal was updated.
```
