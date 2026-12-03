# Sonraki sürüm (1.2.2 / 1.3) — yapılacaklar

1.2.1 iki mağazada yayında (Kasım 2026). Sonraki sürüm hazırlanırken bu liste
kontrol edilir; biten madde silinir ya da işaretlenir.

## 1.2.3 içeriği (30 Kas 2026, commit'lendi, yayınlanmadı)

- Telefon dili Türkçe değilse oyun görünmüyordu → ülke her zaman TR (`3449d6b`).
- Ölçüm olaylarının ~%12'si çift yazılıyordu → düzeltildi; `session_start` telefon dilini taşır.
- Misafir kolon kaydı + Kolonlarım; ilk kayıtta Supabase anonim oturumu → sonuç bildirimi
  (`6e58ff0`). Lota/filtre/geçmiş/Pro hesap ister; `lota-generate` (v26) anonimi reddeder.
  Supabase'de "Allow anonymous sign-ins" açık.
- [ ] Gizlilik: misafir bildirim kaydı anonim bir hesap kimliğine bağlı. App Store App Privacy,
      Play Veri güvenliği ve getlottoai.app/legal metnini buna göre kontrol et.
- [ ] Eski anonim hesaplar birikir; gerekirse ileride temizlik işi (ör. 90 gün kolon kaydı yoksa).

## Gönderim öncesi zorunlu (App Store Connect)

- [ ] **Yaş derecelendirmesi** (App Information → Age Ratings). Yalnızca
      düzenlenebilir bir iOS sürümü varken değişir; son tarih **15 Ocak 2027**.
  - [ ] **Shared Location** → **NO** (yeni soru, cevapsız; uygulama konum izni istemiyor).
  - [ ] **Advertising** → **NO** (AdMob döneminden **YES** kalmış; reklamlar 1.2.0'da kaldırıldı).
  - [ ] Flört / tanışma (Dating) sorusu → **NO** (sihirbazın sonraki adımlarında).
  - [ ] Diğer cevaplar değişmesin; kumar ile ilgili cevap aynı kalsın.
- [ ] **Kimliksiz kullanım ölçümü (app_events) için gizlilik beyanları:**
  - [ ] App Store → App Privacy: "Usage Data → Product Interaction" ekle; *Not linked to the user*, *Not used for tracking*, amaç **Analytics**.
  - [ ] Play → Veri güvenliği: "Uygulama etkinliği → Uygulama etkileşimleri" ekle; toplanır, paylaşılmaz, amaç **Analiz**, kullanıcıyla ilişkilendirilmez.
  - [ ] Gizlilik politikası (getlottoai.app): kimliksiz kurulum kimliği, olay türleri, 180 gün saklama, üçüncü taraf yok.
- [ ] App Review notları: yeni sürümün değişiklikleriyle güncelle (1.2.1 notu şablon olarak kullanılabilir).
- [ ] Mağaza görselleri gerekiyorsa: `store-screenshots/design/render.py` (bkz. 1.2.1 süreci).

## iOS SDK (Apple uyarısı ITMS-90725, 1.2.3 build 12'de geldi) — son tarih Nisan 2027

- [ ] Nisan 2027'den itibaren App Store'a yalnızca iOS 27 SDK (Xcode 27) ile derlenmiş build
      yüklenebilir. Şu an EAS, Expo SDK 54'ün varsayılan imajıyla (Xcode 26, iOS 26 SDK) derliyor;
      `eas.json`'da `image` belirtilmemiş. Çözüm: Expo SDK'yı Xcode 27'yi varsayılan kullanan
      sürüme yükselt ya da `build.*.ios.image` ile Xcode 27 imajı seç; ardından iOS ve Android'i
      tam test et. Bu uyarı 1.2.3 incelemesini etkilemez.

## Android manifest (Play uyarısı, 1.2.2 gönderiminde görüldü)

- [ ] `android.hardware.screen.portrait` ve `android.hardware.wifi` manifest'te zorunlu
      (`required="true"`) görünüyor; Play bazı tablet, Chromebook ve Android XR cihazlarda
      yüklemeyi engelliyor. Kaynaklar: `app.json` → `"orientation": "portrait"` ve
      `@react-native-community/netinfo`. Bir config plugin ile ikisini
      `<uses-feature android:required="false" />` yap; uygulama dikey kalmaya devam eder.
      Build sonrası AAB manifest'inde kontrol et.

## Uygulama iyileştirmeleri (önerilen)

- [ ] **Ekran boyutu taraması (1.2.3 yayınından sonra):** emülatörde `wm size`/`wm density` ile
      dikey boyutlar: küçük Android 360×640 dp, iPhone SE 375×667, iPhone 15 393×852,
      Pro Max 430×932, Pixel 7 411×914, Android tablet 800×1280. Ana sayfa, Kolon Üret,
      Lota, Kolonlarım (misafir kartı dahil), Sonuçlar sekmeleri, Pro, giriş, alt sayfalar;
      taşan yazı, ekran dışına çıkan düğme, kesilen top dizileri. Ayrıca büyük yazı tipi
      ayarı. Sorunlar önce listelenir, birlikte önceliklendirilir.

- [ ] Kolonlarım'a oyun filtresi (Tümü · Çılgın · Süper · Şans · On Numara) ve "Kazananlar" filtresi
- [ ] Ana sayfada "bu çekilişte N kolonun var" bilgisi
- [ ] Sayı analizinde dönem seçimi (Son 10 / 50 / 100 / Tümü)
- [ ] Yeni istatistikler: Birlikte çıkanlar (Pro adayı), Onluk grupları, Tekrar edenler
- [ ] Kolonlarım'da toplu temizlik (ikramiyesiz eski kolonlar)
- [ ] 1.3: kolonların buluta yedeklenmesi

## Kod taramasından kalanlar (15 Kas 2026)

- [ ] Saat hesapları telefonun saat dilimine bağlı (geri sayım, "bugün kaç çekiliş", hatırlatıcılar); Türkiye saatine sabitlenmeli
- [ ] `notify_draw_insert` fonksiyonunda service_role anahtarı düz metin; vault'a taşı ve anahtarı yenile (diğer fonksiyonlara etkisi ayrıca planlanmalı)
- [ ] `purge_old_records` herkes tarafından çağrılabiliyor; yalnız service_role'e aç
- [ ] Kullanılmayan `fetch-draws` Edge Function'ı panelden sil
