# LottoAI Pro — Uygulama Planı

> Hazırlandı: 8 Kasım 2026
> Durum: Plan aşamasında, kod yazılmadı. Hedef sürüm **1.2.0** (1.1.1 yayında; arada 1.1.2 çıkıyor).

## Kararlar

- **Pro = sınırsız kullanım:** filtreli kolon, kolon geçmişi (rapor) görüntüleme, Lota kolon; ayrıca İstatistik'te **Toplam** ve **Ardışık** sekmeleri.
- **Filtresiz kolon** herkese ücretsiz ve sınırsız kalır.
- **Ücretsiz kullanıcı:** üç özelliğin her biri için günde **5** hak (şu anki geçici 10'un yerine).
- 10 → 5 düşüşü **Pro ile aynı sürümde** yapılır, önce değil.
- Günlük sınır uygulama kodundan çıkar, **Supabase'de** tutulur; yeni sürüm çıkarmadan ayarlanabilir (projede `expo-updates` / OTA yok).
- Pro **"sınırsız kullanım / daha fazla kontrol"** olarak anlatılır; kazanma şansını artırdığı izlenimi verilmez (mağaza incelemesi ve yasal açıdan).

## Mağaza kurulumu — ilerleme

### App Store Connect (tamamlandı — 8 Kas 2026)

- Developer Program License Agreement ve güncel **Paid Apps** sözleşmesi kabul edildi; banka (USD) ve vergi formları (W-8BEN) zaten aktifti.
- Abonelik grubu **LottoAI Pro** (Group ID `22559002`), Türkçe görünen ad "LottoAI Pro", uygulama adı kullanılıyor.
- Ürünler (yalnızca Türkiye'de satışta):

| Seviye | Ürün | Product ID | Apple ID | Süre | Fiyat | Deneme |
|---|---|---|---|---|---|---|
| 1 | Pro Yıllık | `lottoai_pro_yearly` | 6832326156 | 1 yıl (peşin) | ₺599,99 | 7 gün ücretsiz |
| 2 | Pro Aylık | `lottoai_pro_monthly` | 6832323045 | 1 ay | ₺79,99 | — |

- Yıllık 1. seviyede: aylıktan yıllığa geçiş "yükseltme" sayılır, anında başlar.
- Family Sharing kapalı; "Monthly with a 12-Month Commitment" kullanılmıyor.
- **Kalan:** her iki ürüne paywall ekran görüntüsü (Review Information → Screenshot). İlk abonelik grubu **1.2.0 ile birlikte** incelemeye gönderilmeli — o zamana kadar "Add for Review"a basılmaz ve 1.1.2'ye eklenmez.

### RevenueCat (iOS tarafı tamamlandı — 9 Kas 2026)

- Proje **LottoAI**; ücretsiz plan (aylık takip edilen gelir 2.500 $'a kadar), kart eklenmedi.
- Uygulama **LottoAI (App Store)**, bundle `app.getlottoai.ios`: In-App Purchase Key (.p8) yüklendi, "Valid credentials"; Small Business Program başlangıcı 2026-08-15; App-Specific Shared Secret girildi (iOS 15 için).
- App Store Server Notifications (Production + Sandbox, Version 2) RevenueCat adresine yönlendirildi.
- App Store Connect API anahtarı **eklenmedi** (ürün içe aktarma gerekmiyor; ürünler elle eklendi, durum "Could not check" normal).
- Entitlement: **`lottoai_pro`** (görünen ad "LottoAI Pro").
- Ürünler: `lottoai_pro_monthly` (Pro Aylık), `lottoai_pro_yearly` (Pro Yıllık) — ikisi de `lottoai_pro`'ya bağlı.
- Offering **`default`** (geçerli): `$rc_monthly` → Pro Aylık, `$rc_annual` → Pro Yıllık (+ RevenueCat Test Store ürünleri).
- iOS public SDK anahtarı (uygulamaya gömülür, gizli değil): `appl_jlMxnyyCtCtKhtMpfvbjhTtPeCk`
- Google Play uygulaması 10 Kas 2026'da eklendi (aşağıda).

### Google Play Console — 1.2.0'ın ilk test build'inden sonra

- Abonelik oluşturmak için Play'e **Play Billing Library (≥ 8.0.0) içeren** bir paket yüklenmiş olmalı. Yalnızca `com.android.vending.BILLING` izni yetmez: Play bunu eski AIDL faturalandırma sayıp paketi yayından engelliyor (1.1.2'de denendi, geri alındı). Sıra: 1.2.0'ın RevenueCat'li ilk build'i dahili teste → Play'de ürünleri oluştur → test.
- Yapı: tek abonelik (`lottoai_pro`), içinde iki temel plan (aylık ₺79,99, yıllık ₺599,99); yıllık plana 7 günlük ücretsiz deneme teklifi. Ödeme profili gerekiyorsa o adımda bağlanır.

> **Tamamlandı — 10 Kas 2026:**
> - Abonelik `lottoai_pro` ("LottoAI Pro"). Temel planlar: **`monthly`** (Aylık, eski sürümlerle uyumlu) ve **`annual`** (Yıllık). İkisi de: otomatik yenileme, 7 gün ödemesiz dönem, hesap askıya alma otomatik, plan değişikliği bir sonraki fatura tarihinde, yeniden abone olma izinli.
> - **Play Türkiye fiyatını KDV hariç ister, %20 ekler:** aylık **66,66** girildi → TRY 79,99; yıllık **499,99** → TRY 599,99. Diğer 174 ülke Google'ın otomatik çevirdiği fiyatlarla açık (uygulama oralarda yoksa görünmez).
> - ⚠️ `yearly` temel planı yanlışlıkla **Aylık** dönemle oluşturuldu → **devre dışı**; kimliği tekrar kullanılamaz. Yıllık plan `annual`.
> - Teklif **`free-trial-7d`** (annual): yeni müşteri, "bu aboneliği hiç edinmemiş", 7 gün ücretsiz deneme.
> - Lisans testi: yalnızca **"LottoAI lisans testi"** listesi (kullanıcının Gmail'i) işaretli; 23 kişilik "LottoAI Test Kullanıcıları" listesi bilerek lisans testine **eklenmedi** (lisans test kullanıcıları ücretsiz test satın alması yapabilir).
>
> **RevenueCat Play uygulaması — 10 Kas 2026:**
> - App "LottoAI (Play Store)", paket `app.getlottoai.android`, public SDK anahtarı `goog_GyngMFLvrSSrFRvrCQShaOSKoYt` (`lib/purchases.ts`'e eklendi).
> - Hizmet hesabı `revenuecat@lottoai-f66aa.iam.gserviceaccount.com` (Google Cloud projesi `lottoai-f66aa` = Firebase projesi; roller Pub/Sub Admin + Monitoring Viewer; Play Console hesap izinleri: uygulama bilgilerini görüntüleme, finansal verileri görüntüleme, siparişleri ve abonelikleri yönetme). JSON anahtarı yalnızca kullanıcıda, repoda yok. Kimlik bilgileri **Valid** (ilk "need attention" uyarısı abonelik avantaj metni düzenlenip kaydedilince düzeldi).
> - Google developer notifications (RTDN) bağlandı: topic `projects/lottoai-f66aa/topics/Play-Store-Not…`.
> - Ürünler `lottoai_pro:monthly`, `lottoai_pro:annual` içe aktarıldı → `lottoai_pro` entitlement'ı; `default` offering: `$rc_monthly` ← `lottoai_pro:monthly`, `$rc_annual` ← `lottoai_pro:annual` (fallback yok; SDK v10).
> - ⚠️ RevenueCat'teki "Connect to Google" topic'i oluşturdu ama Play'e yazmadı: Play Console → **Para kazanma kurulumu** → "Anlık bildirimleri etkinleştir" + Konu adı elle girildi. Bundan önce deneme sonrası yenileme sunucuya geç ulaştı.
>
> **Android test satın alması — 10 Kas 2026 (dev build, lisans test hesabı): uçtan uca doğrulandı.**
> - Paywall → Play sayfası: LottoAI Pro yıllık ₺599,99, deneme (test hesabında 7 gün = 3 dk, 1 yıl = 30 dk), "Test kartı". Satın alma sonrası "Hoş geldin, Pro aktif!" kartı, donma yok. Google Play test makbuzu ₺0,00.
> - Webhook: `INITIAL_PURCHASE` (10:43 UTC) → `user_entitlements`: is_pro=true, store=play_store, product_id=lottoai_pro, period_type=trial. RTDN açıldıktan sonra `RENEWAL` (11:16) → period_type=normal, expires_at 11:46.
> - Önceki gece iOS sandbox aboneliği `CANCELLATION` (03:45) + `EXPIRATION` (04:46 UTC) ile sona erdi; webhook ikisini de işledi.
> - Play test aboneliği 30 dk aralıklarla yenilendi (son `RENEWAL` 13:46), 14:16 UTC'de `CANCELLATION` + `EXPIRATION` → `user_entitlements`: is_pro=false, will_renew=false, expires_at 14:16. **Sona erme yolu sunucuda doğrulandı.**
> - Uygulamada ücretsiz görünüm doğrulandı (10 Kas 2026): Profil'de Pro yok, kota kartları günde 5 + "Pro ile sınırsız kullan", Toplam/Ardışık kilitli. Not: dev build'de kota varsayılan kapalı; görmek için `$env:EXPO_PUBLIC_ENFORCE_QUOTA_IN_DEV="1"; npx expo start --dev-client --clear`. Production build'de (`__DEV__` false) kota her zaman açık.

## Mevcut durum (plan yazılırken)

- Üç özellik de giriş yapmış kullanıcıya açık; kota `feature_usage_daily` tablosunda sayılıyor.
- Sınır (`FREE_DAILY_LIMIT`) yalnızca istemcide, `lib/featureQuota.ts` içinde. Sunucu sayıyor ama sınırı bilmiyor; `lota-generate` de kota kontrolü yapmıyor.
- Abonelik / Pro durumu tutan bir tablo yok.
- AdMob iptal; `ADS_REWARDS_ENABLED = false`, reklam kodu ve `admob-ssv` hâlâ kodda.
- `feature_usage_daily` tablosunun şeması migration'larda yok (muhtemelen panelden oluşturuldu).

## Adımlar

### 0. Hesap ve mağaza hazırlığı (kullanıcı)

1. **App Store Connect:** Paid Apps sözleşmesi, banka ve vergi bilgileri. Bir abonelik grubu altında iki ürün: `lottoai_pro_monthly`, `lottoai_pro_yearly`.
2. **Google Play Console:** Ödeme profili ve aynı iki abonelik ürünü.
3. **RevenueCat:** Hesap; iOS için App Store Connect API anahtarı, Android için Google service account. Tek bir `pro` entitlement ve iki ürünü içeren bir offering.

### 1. Veritabanı (Supabase migration)

> **Durum: CANLIDA (9 Kas 2026).** Baseline `migration repair` ile "uygulandı" işaretlendi, iki yeni migration `db push` ile uygulandı; canlı ve yerel geçmiş eşit. Kontrol: `app_config` anonim okunuyor (5/5/5), `user_entitlements` anonim için boş, `revenuecat_events` anonim için erişim reddi.
> - `20260831190000_feature_usage_daily_baseline.sql` — paneldeki tablonun canlı tanımı (kayıt amaçlı). Canlıya göndermeden önce `npx supabase migration repair --status applied 20260831190000` ile "uygulandı" işaretlenir.
> - `20261109120000_app_config.sql` — `feature_daily_limits` = 5/5/5.
> - `20261109120100_user_entitlements.sql` — `user_entitlements`, `is_pro()`, `revenuecat_events` (+180 gün temizlik).

- **`app_config`:** Özellik başına günlük sınır (`filtered_coupon`, `report`, `lota` = 5). Herkes okuyabilir, yalnızca service_role yazar.
- **`user_entitlements`:** `user_id` (PK), `is_pro`, `expires_at`, `product_id`, `store`, `updated_at`. RLS: kullanıcı yalnızca kendi satırını okur; yazma yalnızca service_role.
- `feature_usage_daily` şemasını da bir migration'a almak.

### 2. Sunucu: `revenuecat-webhook` Edge Function

> **Durum: CANLIDA (9 Kas 2026).** Fonksiyon `supabase/functions/revenuecat-webhook/index.ts` (`config.toml`'da `verify_jwt = false`) yayında; RevenueCat → Integrations → Webhooks "Supabase" (All apps, All events, Production + Sandbox) kuruldu, panel test olayı **200** döndü. Secret'lar Supabase'de: `REVENUECAT_SECRET_API_KEY` (RevenueCat V1 secret key "supabase-webhook"), `REVENUECAT_WEBHOOK_AUTH`. Authorization karşılaştırması iki tarafı kırpar (panelden yapıştırırken eklenen satır sonu ilk testte 401'e yol açmıştı).
> - Olayın içeriğine güvenmez: olaydaki kullanıcı(lar)ın **güncel** durumunu RevenueCat REST API'den (`GET /v1/subscribers/{id}`) okuyup `user_entitlements`'a yazar → sırasız/tekrar gelen olaylarda da doğru. Ödeme sorununda ek süre (grace period) boyunca Pro kalır. TRANSFER'de iki taraf da güncellenir.
> - `Authorization` başlığı sabit süreli karşılaştırmayla doğrulanır; `TEST` olayı 200 döner; işlenen olay kimliği `revenuecat_events`'e yazılır; silinmiş kullanıcı (FK hatası) atlanır; RevenueCat'e ulaşılamazsa 502 → RevenueCat tekrar dener.
> - **Canlıya alma sırası:** (1) RevenueCat'te salt-okuma **secret API key** (`sk_…`) oluştur; (2) rastgele bir webhook parolası üret; (3) Supabase secret'ları: `REVENUECAT_SECRET_API_KEY`, `REVENUECAT_WEBHOOK_AUTH`; (4) migration'ları uygula (önce baseline için `migration repair`); (5) `npx supabase functions deploy revenuecat-webhook`; (6) RevenueCat → Integrations → Webhooks: URL `https://tsxzukctomvnyzalgxap.supabase.co/functions/v1/revenuecat-webhook`, Authorization = aynı parola; (7) panelden "Send test event" → 200.

- RevenueCat olaylarını (satın alma, yenileme, iptal, süre bitimi, ödeme sorunu, ürün değişikliği, transfer) işleyip `user_entitlements`'ı günceller.
- İstek gizli anahtarla (Authorization başlığı) doğrulanır.
- Olay kimliğiyle idempotent: aynı olay iki kez işlenmez (`admob_ssv_rewards` deseni).
- RevenueCat `app_user_id` = Supabase `user.id`.

### 3. Uygulama: SDK ve Pro durumu

> **Durum (9 Kas 2026, `pro` dalı):** kod yazıldı, henüz build alınmadı.
> - `react-native-purchases` eklendi; **10.16.0'a sabit** (11.x, iOS'ta CocoaPods'ta olmayan `PurchasesHybridCommon` 20.x istiyor — ilk iOS build bu yüzden düştü; 10.16.0 → PHC 19.17.0, Android çekirdeği 10.30.0 / Play Billing 8). İlk eklenen sürüm 11.0.1 idi (`npm install --legacy-peer-deps`: projede önceden var olan `react-native@^0.81.5` ↔ `react@19.1.0` peer çakışması yüzünden; React/RN/Expo sürümleri değişmedi). Config plugin gerekmiyor.
> - `lib/purchases.ts`: SDK kurulumu (yalnızca anahtarı olan platformda — şimdilik iOS), `identifyPurchasesUser` (giriş → `logIn(user.id)`, çıkış → `logOut`), `hasProEntitlement` (`lottoai_pro`).
> - `contexts/ProContext.tsx` + `usePro()`: `isPro` = giriş var **ve** (SDK'da `lottoai_pro` aktif **veya** sunucuda `is_pro()`); SDK dinleyicisi, uygulama öne gelince sunucu tazeleme, `refresh()`. `app/_layout.tsx`'te `AuthProvider` içine sarıldı. `AuthContext` değişmedi.
> - **Native modül:** yerelde denemek için yeni bir **development build** gerekir (`eas build --profile development`); eski dev build bu sürümle açılmaz.
> - Android anahtarı (`goog_…`) Play abonelikleri + RevenueCat Play uygulaması kurulunca eklenecek.

- `react-native-purchases` eklenir → **native modül, yeni build gerekir.**
- `app/_layout.tsx` içinde SDK yapılandırması (platform anahtarları `app.config.js` / env üzerinden).
- Giriş/çıkışta `Purchases.logIn(user.id)` / `Purchases.logOut()` (`contexts/AuthContext.tsx`'teki push token mantığının yanında).
- Yeni **`ProContext`**: `isPro` RevenueCat `customerInfo`'dan; yedek kaynak `user_entitlements`. Abonelik değişince dinleyiciyle güncellenir.

### 4. Kota: `lib/featureQuota.ts`

> **Durum (9 Kas 2026, `pro` dalı):** kod yazıldı, build alınmadı.
> - Sınır artık sunucudan: `app_config.feature_daily_limits` (canlıda 5/5/5). Bellekte 10 dk tutulur; sunucu okunamazsa son bilinen değer (AsyncStorage `featureDailyLimitsCache`), o da yoksa 5. Bozuk/eksik alan 5'e düşer.
> - `getFeatureQuotaStatus(feature, { isPro })`: Pro'da `exhausted` hep false (`unlimited: true`); kullanım yine sayılır. Durum nesnesine `limit` ve `unlimited` eklendi. Metinler `featureDailyLimit(feature)` ile güncel sınırı gösterir; `FEATURE_FREE_DAILY_LIMIT` kaldırıldı.
> - Kolon Üret, Kaydedilenler (Geçmiş), Lota: `usePro()` ile `isPro` geçiliyor.
> - **Dev'de kotayı denemek:** proje kökünde `.env` (gitignored) içine `EXPO_PUBLIC_ENFORCE_QUOTA_IN_DEV=1` yazıp Metro'yu `npx expo start -c` ile yeniden başlat. Yoksa dev'de kota eskisi gibi kapalı.
> - Ödüllü reklam kodu (`ADS_REWARDS_ENABLED`, `FEATURE_REWARD_AMOUNT`, `waitForRewardGrant`) henüz duruyor; 5. adımda temizlenecek.

- Sınır `app_config`'ten okunur; son değer AsyncStorage'da cache'lenir; o da yoksa varsayılan 5.
- Pro kullanıcıda `exhausted` her zaman false. Kullanım yine kaydedilir (analiz için).
- Reklam kodu temizliği: `ADS_REWARDS_ENABLED`, `waitForRewardGrant`, `REWARD_AMOUNT`, `lib/adMob.ts`, `react-native-google-mobile-ads`, `admob-ssv` fonksiyonu.

### 5. Ekranlar

> **Durum (9 Kas 2026, `pro` dalı):** kod yazıldı, build alınmadı.
> - **Paywall `app/pro.tsx`** (modal): faydalar (ücretsiz sınır `featureDailyLimit` ile), Yıllık (varsayılan, indirim % ve aylık karşılığı mağaza fiyatından) / Aylık kartları, deneme yalnızca hak varsa (iOS: `checkTrialOrIntroductoryPriceEligibility`, Android: `defaultOption.freePhase`), buton "N gün ücretsiz dene" / "Abone ol" / girişsizse "Giriş yap ve devam et". Satın alımları geri yükle, Kullanım Şartları, Gizlilik, otomatik yenileme açıklaması, "tahmin etmez" notu. Pro kullanıcıda "Pro aktif" + bitiş/yenileme tarihi + "Aboneliği yönet". Teklif yüklenemezse "Tekrar dene".
> - `lib/purchases.ts`: `getProOffer`, `purchaseProPlan` (vazgeçme ayrı), `restoreProPurchases`, `getProSubscriptionInfo`, `openSubscriptionManagement`.
> - **Kota kartları** (Kolon Üret, Kaydedilenler/Geçmiş, Lota): reklam bloğu yerine "Pro ile sınırsız kullan" → `/pro`; "Filtresiz üret" / "Tamam" kaldı. Kaydedilenler'deki `pendingHistoryId` (reklam sonrası otomatik açma) kaldırıldı.
> - **Profil:** "ABONELİK" kartı — "LottoAI Pro'ya geç" / "LottoAI Pro aktif".
> - **İstatistik:** Toplam ve Ardışık sekmeleri her zaman görünür; Pro değilse 🔒 ve sekme içeriği yerine açıklama + "Pro ile aç". `PRO_STATS_ENABLED` kaldırıldı (1.1.2'deki gizleme bu dalda yok).
> - **AdMob tamamen kaldırıldı:** `lib/adMob.ts`, `ADS_REWARDS_ENABLED`, `waitForRewardGrant`, `FEATURE_REWARD_AMOUNT`, `react-native-google-mobile-ads` paketi ve `app.json` eklentisi. Sunucudaki `admob-ssv` fonksiyonu ve `admob_ssv_rewards` tablosu 15 Kas 2026'da kaldırıldı (migration `20261115140000_remove_admob_rewards`).
> - ⚠️ **Mağaza beyanları (adım 7):** reklam SDK'sı çıktığı için Play **Veri güvenliği** formundan reklam/advertising ID beyanları ve Apple **App Privacy** etiketlerindeki reklam amaçlı veri beyanları 1.2.0 ile güncellenmeli; abonelik eklendiği için "Satın alımlar" beyanı eklenmeli. Ayrıntılı liste: adım 9.

- **Paywall (`app/pro.tsx`):** Aylık/yıllık (fiyatlar mağazadan, yerel para birimiyle), "Satın alımları geri yükle" (Apple zorunlu), otomatik yenileme açıklaması, Kullanım Şartları ve Gizlilik bağlantıları.
- **Giriş noktaları:** `generate.tsx`, `saved.tsx`, `ai-studio.tsx` içindeki "hakkın bitti" kartlarında reklam butonu yerine "Pro'ya geç". Profil ekranında Pro satırı/rozeti; Pro kullanıcıya "Aboneliği yönet" bağlantısı.
- Pro kullanıcıda kota kartları hiç görünmez.
- **İstatistik:** Toplam ve Ardışık sekmeleri (`components/results/StatisticsTab.tsx`) Pro'ya ait. 1.1.2'de `PRO_STATS_ENABLED = false` ile gizli; 1.2.0'da bayrak yerine `isPro` kontrolü: ücretsiz kullanıcıya kilitli sekme + "Pro ile aç". Tek/Çift ücretsiz kalır.

### 6. Hesap silme

> **Durum (9 Kas 2026, `pro` dalı):** tamam, build alınmadı.
> - Sunucu: `user_entitlements.user_id` → `auth.users` **ON DELETE CASCADE**; hesap silinince Pro kaydı da silinir, `delete-account` fonksiyonunda ek kod gerekmedi. `revenuecat_events` kullanıcıya bağlı değil, 180 günde temizlenir.
> - Uygulama: silme sonrası oturum kapanır → `ProContext` RevenueCat'te `logOut` yapar.
> - Profil > Hesabımı sil: Pro kullanıcıda onay metnine "hesabı silmek aboneliği iptal etmez, önce App Store / Google Play'den iptal et" uyarısı ve **Aboneliği yönet** düğmesi eklendi (Apple'ın beklediği bilgilendirme).

- `delete-account` fonksiyonu `user_entitlements` satırını da siler.
- Silme ekranında uyarı: hesap silmek mağaza aboneliğini iptal etmez; App Store / Google Play'den iptal edilmeli.

### 7. Metinler ve yasal

> **Durum (9 Kas 2026):**
> - **Uygulama SSS** (`app/(tabs)/legal.tsx`, `pro` dalı): "abonelik yok / reklam izle" kaldırıldı; ücretsiz-sınırlı-Pro ayrımı, "reklam yoktur", Pro içeriği, "Pro kazanma şansını artırır mı? Hayır", deneme, iptal (iOS/Android adımları, hesap silmek iptal etmez), cihaz değiştirme soruları eklendi. Fiyat bilinçli olarak yazılmadı (Pro ekranı mağazadan gösterir).
> - **Web sitesi** (`C:\Dev\lottoai-legal`, `lottoai-dev/lottoai-legal`, yerelde commit'li, **push edilmedi**): Gizlilik — kullanım sayıları + abonelik durumu verisi, RevenueCat ve App Store/Google Play üçüncü tarafları, DeepSeek'e yalnızca kolon istatistiği gittiği, reklam/reklam kimliği yok, hesap silmek aboneliği iptal etmez, bildirim kayıtları 180 gün; eski "AI Asistan sohbet geçmişi" ifadeleri kaldırıldı. Şartlar — Lota AI bölümü, yeni "LottoAI Pro Abonelikleri" bölümü (yenileme 24 saat kuralı, deneme, iptal, iade mağaza üzerinden + 6502 sayılı kanun hakları saklı, Apple standart EULA), numaralar kaydırıldı.
> - **Yayın:** siteyi 1.2.0 incelemeye gönderilmeden hemen önce push et. Hukuki metin; bir hukukçunun özellikle iade/tüketici kısmına bakması önerildi.
> - **Kalan (mağaza):** Play Veri güvenliği + Apple App Privacy güncellemesi (reklam/advertising ID beyanlarını kaldır, satın alma/abonelik ekle) — 1.2.0 gönderiminde.

- `app/(tabs)/legal.tsx` SSS: "abonelik yoktur" maddesi güncellenir, Pro soruları eklenir.
- Kullanım şartları, gizlilik politikası (RevenueCat veri işleyen olarak), KVKK metni.
- Mağaza açıklamaları ve review notları.

### 8. Test

> **iOS sandbox testi — 9 Kas 2026 (dev build 1.2.0, `react-native-purchases` 10.16.0):**
> - Sandbox test hesabı: App Store Connect > Users and Access > Sandbox (Türkiye); iPhone'da Ayarlar > Geliştirici > Sandbox Apple Hesabı. Doğrulama e-postasındaki bağlantı sandbox hesapta "Invalid account" der — gerek yok, yok sayılır.
> - Paywall fiyatları App Store'dan geldi (₺599,99/yıl, ~₺49,99/ay, %37, 7 gün deneme; ₺79,99/ay). Ürünler "Missing Metadata" iken sandbox'ta yükleniyor.
> - Yıllık + deneme satın alındı → RevenueCat $0 işlem → webhook `INITIAL_PURCHASE` (20:43) ve 3 dk sonra `RENEWAL` (deneme bitti), ikisi de 200 → `user_entitlements`: is_pro=true, lottoai_pro_yearly, app_store, period_type=normal, will_renew=true, expires_at = yenileme + 1 saat. Uygulamada "LottoAI Pro aktif". **Uçtan uca doğrulandı.**
> - **Bulunan hata:** satın alma sonrası uygulama dondu. Sebep: mağaza ödeme penceresi kapanırken açılan başarı uyarısı (RN `Modal`) iOS'ta görünmeyip dokunuşları kilitliyordu. Düzeltme: başarı paywall içinde kart olarak gösteriliyor; hata uyarıları 700 ms gecikmeyle. "Geri yükle" ile yeniden denenecek.
> - Profil altbilgisindeki sabit "v1.0.0" de uygulama sürümüne bağlandı.
> - **Geri yükleme:** donmadan "Aboneliğin geri yüklendi" kartı ✓ (donma düzeltmesi doğrulandı).
> - **Platformlar arası:** iPhone'da alınan Pro, Android dev build'de aynı hesapla (Google girişi) "LottoAI Pro aktif" ve kilitsiz istatistik sekmeleri ✓ — Android'de SDK yokken sunucudaki `is_pro()` ile.
> - Kalan: sandbox süresinin dolması → `EXPIRATION` → is_pro=false, ücretsiz kullanıcıda kota 5 ve kilitli sekmeler, Android satın alma.
> - **Android satın alma yolu:** `eas.json`'a `submit.internal` (track internal, completed) eklendi; `pro` dalından production AAB → dahili test → Play abonelikleri → RevenueCat Play uygulaması → `goog_` anahtarı → test.

- **Dev'de kota kapalı (`__DEV__`).** Sınır ve Pro'yu dev build'de test edebilmek için bu atlamayı geçici açıp kapatan bir ayar eklenir.
- iOS sandbox test hesabı; Android lisans test kullanıcısı + internal/alpha kanal.
- Senaryolar: satın alma, geri yükleme, iptal, süre bitimi, ödeme sorunu, aynı hesap farklı cihaz, Pro iken çıkış ve başka hesapla giriş, çevrimdışı.

### 9. Yayın (1.2.0)

- iOS ve Android production build, aynı commit'ten.
- Apple'da abonelik ürünleri ilk kez **build ile birlikte** incelemeye gönderilir.
- Eski sürümler sınırı koddan okuduğu için güncelleyene kadar 10 hak kullanır; kabul edilebilir. İleride sınır sunucuda da zorlanabilir (`increment_feature_usage` / `lota-generate`).
- App Store abonelik ürünleri (10 Kas 2026): iki üründe Review Information ekran görüntüsü + not girildi → durum "Prepare for Submission". 1.2.0 sürüm sayfasında "In-App Purchases and Subscriptions" bölümünden **iki abonelik de seçilecek**.

**Gönderim günü gizlilik beyanları** (yayındaki 1.1.2 hâlâ AdMob SDK'sını içerdiği için 1.2.0 gönderilirken yapılır; Apple App Privacy değişiklikleri anında yayına girer):
- **Apple App Privacy:** Device ID (Third-Party Advertising) ve Advertising Data (Third-Party Advertising) **kaldır**. **Purchases → Purchase History** ekle: App Functionality, kimliğe bağlı, izleme yok. Diğerleri kalır: Name, Email, User ID, Product Interaction (kota sayaçları), Other User Content, Other Diagnostic Data (`app_logs`, kimliğe bağlı değil).
- **Play Veri güvenliği:** reklam amaçlı cihaz/reklam kimliği beyanını kaldır, "Satın alma geçmişi" (uygulama işlevi) ekle. **Uygulama içeriği → Reklamlar:** "reklam içermiyor". **Reklam kimliği** beyanı: 1.2.0 paketinde `com.google.android.gms.permission.AD_ID` yoksa "Hayır" (paket yüklendikten sonra Play'in manifest uyarısına bakılarak).

> **Durum: YAYINDA (11 Kas 2026).** İki mağaza aynı gün onayladı; Apple "Release This Version" ve Play "4 değişikliği yayınla" ile aynı gün elle yayınlandı.
> - Build'ler: iOS 1.2.0 (9), Android 1.2.0 (sürüm kodu 13), commit `245c4ad`. `eas submit` ile yüklendi (Android production kanalına taslak).
> - `lottoai-legal` Pro metinleri (`b218208`) push edildi.
> - **Apple:** 1.2.0 sürümü oluşturuldu. What's New ve açıklama Pro, ücretsiz kullanım, abonelik koşulları ve Şartlar/Gizlilik bağlantılarıyla güncellendi. İnceleme notları 1.2.0'a göre yeniden yazıldı (AdMob cümlesi çıktı, RevenueCat ve Pro test adımları eklendi). "Manually release this version" seçili. Yeni ASC'de sürüm sayfasında IAP bölümü yok: grup, iki abonelik ve sürüm aynı **Draft Submission**'a ayrı ayrı "Add for Review" ile eklendi (ilk grup, içindeki abonelikler olmadan gönderilemiyor), sonra Submit for Review. App Privacy planlandığı gibi değiştirildi ve yayınlandı.
> - **Play:** Reklamlar "Hayır", Reklam kimliği "Hayır". 1.2.0 AAB manifestinde AD_ID yok (indirip doğrulandı). Veri güvenliği: Satın alma (İşlem) geçmişi eklendi (toplandı, zorunlu, uygulama işlevi). Cihaz kimlikleri **kaldırılmadı**, çünkü push bildirimi için gerekiyor; "paylaşıldı" ve reklam amacı çıkarıldı, sadece toplandı / isteğe bağlı / uygulama işlevi. Önizleme: "Üçüncü taraflarla veri paylaşımı yok".
> - **Play takıldı:** hızlı kontrol "Reklam kimliği beyanı eksik" dedi. Neden: **Kapalı test - Alpha** kanalında AdMob'lu eski sürümler (1.1.0 kod 7, öncesinde v3) hâlâ etkindi. 1.1.0'ı durdurmak yetmedi, kanal v3'e döndü; **kanal duraklatıldı**, sonra 4 değişiklik (üretim 1.2.0, Alpha duraklatma, reklam beyanı, veri güvenliği) incelemeye gönderildi. Yönetilen yayınlama açık: onay sonrası Yayın özeti → "Değişiklikleri yayınla".

## Fiyat ve altyapı kararları (8 Kas 2026)

- **Altyapı:** RevenueCat.
- **Planlar:** aylık **₺79,99**, yıllık **₺599,99** (≈ 7,5 ay; yıllıkta ~%37 indirim). Mağazaların hazır fiyat listesinden en yakın değer seçilir.
- **Ücretsiz deneme:** 7 gün, yalnızca yıllık planda.
- Gerekçe: Türkiye mağazasında bu kategoride abonelik az; görülen örnekler ₺99,99–₺199,99/ay ve $1,99/ay. Tahmin iddiası olmadığı için alt-orta segment. Fiyat düşürmek kolay, mevcut abonelerde artırmak mağaza kurallarına tabi — ilk haftaların dönüşüm verisine göre gözden geçirilir.

## İş bölümü

- **Kod (Claude):** adımlar 1–5 ve 8.
- **Kullanıcı:** adım 0, mağaza metinleri ve inceleme gönderimi; 7. adımın yasal metinlerinin son onayı.
