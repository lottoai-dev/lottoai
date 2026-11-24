# 1.2.2 yayın listesi

Sürüm `app.json` → `1.2.2`. İçerik: kimliksiz kullanım ölçümü (`lib/analytics.ts`,
`app_events`); kullanıcıya görünen değişiklik yok. Gizlilik politikası
(getlottoai.app/legal) 23 Kas 2026'da güncellendi ve yayında.

## 1. Build ve gönderim

> **Durum (23 Kas 2026):** Build'ler `eae2d09`'dan: iOS 1.2.2 (11), Android 1.2.2 (15); ikisi de
> yüklendi. App Privacy (Product Interaction → Analytics eklendi) ve Play Veri güvenliği
> (Uygulama etkileşimleri → Analiz) güncellendi. App Store 1.2.2 sürümü API ile hazırlandı:
> What's New, yaş derecelendirmesi (Advertising/Shared Location/Dating = No), App Review
> notu 1. madde, build 11 bağlandı, Manual release.
> iOS 1.2.2 API ile incelemeye gönderildi (23 Kas 2026, WAITING_FOR_REVIEW).
> Android 1.2.2 (15) onaylandı ve yayınlandı (23 Kas 2026); Play'in zorunlu donanım özelliği
> uyarısı bu gönderim için yok sayıldı (düzeltme: NEXT_RELEASE.md).
>
> **Tamamlandı:** iOS 1.2.2 (11) onaylandı ve yayınlandı (24 Kas 2026). 1.2.2 iki mağazada da yayında.

```bash
eas build --platform all --profile production --non-interactive --no-wait
```

```bash
eas submit --platform ios --profile production --latest
```

```bash
eas submit --platform android --profile production --latest
```

## 2. App Store Connect (gönderimden önce)

- [ ] **App Privacy** → Data Types → **Usage Data → Product Interaction** ekle:
      *Analytics*; *Not linked to the user*; *Not used to track*. Sonra **Publish**.
- [ ] **Yaş derecelendirmesi** (App Information → Age Ratings), sürüm sayfası açıkken:
  - Shared Location → **NO**
  - Advertising → **NO** (AdMob döneminden YES kalmış)
  - Dating (sonraki adımlarda) → **NO**; diğer cevaplar aynı kalsın.
- [ ] What's New metni (aşağıda), build seçimi, App Review notları (aşağıda), "Manually release".
- Ekran görüntüleri 1.2.1 ile aynı kalabilir.

## 3. Google Play Console (gönderimden önce)

- [ ] **Uygulama içeriği → Veri güvenliği**: "Uygulama etkinliği → **Uygulama etkileşimleri**" ekle:
      toplanır; paylaşılmaz; işlenmesi isteğe bağlı değil (otomatik); amaç **Analiz**;
      kullanıcıyla ilişkilendirilmez (kimliksiz). Gönder.
- [ ] Sürüm notu (aşağıda), incelemeye gönder; yönetilen yayınlama açık.

## 4. Metinler

### What's New (App Store)

```
• Performans ve kararlılık iyileştirmeleri.
• Uygulamayı geliştirmemize yardımcı olan kimliksiz kullanım ölçümü eklendi; hesabınızla ilişkilendirilmez. Ayrıntılar gizlilik politikasında.
```

### Sürüm notu (Google Play)

```
<tr-TR>
• Performans ve kararlılık iyileştirmeleri.
• Kimliksiz kullanım ölçümü eklendi; hesabınızla ilişkilendirilmez.
</tr-TR>
```

### App Review notu — 1. madde (gerisi 1.2.1 ile aynı)

```
1. Update summary (v1.2.2): Adds first-party, anonymous usage analytics stored on our own server (Supabase): a random installation ID generated on the device, not linked to the user's account, e-mail, device ID or advertising ID, not used for tracking and kept for 180 days. App Privacy was updated (Usage Data > Product Interaction, Analytics, not linked to the user). No user-facing changes; LottoAI Pro is unchanged. The privacy policy at https://getlottoai.app/legal was updated accordingly.
```
