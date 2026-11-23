# 1.2.1 yayın listesi

Sürüm `app.json` → `1.2.1` (commit `829fe1d`). Build numaraları EAS `autoIncrement` ile artar.

## 1. Telefonda son kontrol (dev build + Metro)

- [ ] Ana sayfa: tema, özet kutuları, "Yeni" rozeti, bekleyen büyük ikramiye satırı
- [ ] Kolon Üret ve Lota: kaydet → üstte kısa bildirim, buton "Kaydedildi" olur
- [ ] Kolonlarım: bekleyen kolonda "… çekilişi" satırı, sonuç penceresi (tarih, +1, SüperStar)
- [ ] Geçmiş performans: kategoriler, SüperStar kategorileri, "En iyi"
- [ ] Sonuçlar → İstatistik: Küçük/Büyük, eşit filtre satırları
- [ ] Sonuçlar → Analiz: top ızgarası, "Son çekilişi seç", ortalama karşılaştırması
- [ ] Profil: yeni düzen, "Uygulamayı değerlendir", Pro satırı
- [ ] Hatırlatıcılar ve SSS'den geri dönüş

## 2. Mağaza ekran görüntüleri

Ham görüntüler (iPhone, 1.2.1) → `store-screenshots/raw/`. Şablon:
`store-screenshots/design/slide.html`. 6 slayt: Ana Sayfa, Kolon Üret (filtreler),
Sonuçlar → İstatistik, Kolonlarım, Lota, Pro. App Store 1284×2778; Play için ayrı
boyut (en fazla 2:1).

## 3. Build ve gönderim

> **Durum (16 Kas 2026):** Build'ler commit `8ebd9cd`'den alındı: iOS 1.2.1 (10),
> Android 1.2.1 (sürüm kodu 14). İkisi de `eas submit` ile yüklendi; iOS App Store
> Connect'e, Android production kanalına taslak olarak. Mağaza görselleri:
> `store-screenshots/1.2.1/` (açık tema, gerçek çerçeve). App Store Connect:
> "iPhone with Dynamic Island (medium display)" (zorunlu) → `ios` (1206×2622); diğer
> iPhone boyutlarını Apple bundan otomatik oluşturur.
> Google Play telefon → `play` (1242×2208).
>
> **İncelemeye gönderildi (16 Kas 2026):** App Store (görseller 6,3" bölümüne, App Review
> notları 1.2.1'e göre güncellendi, "Manually release") ve Google Play (sürüm notu,
> telefon görselleri; yönetilen yayınlama). İki mağaza onaylayınca aynı gün yayınla.
>
> **Android yayında (16 Kas 2026):** Play onayı geldi; iPhone'da TestFlight build 10 ile
> kontrol edildikten sonra Android 1.2.1 (14) yayınlandı. iOS 1.2.1 (10) incelemede;
> onaylanınca "Release This Version" ile elle yayınlanacak.
>
> **Tamamlandı:** iOS 1.2.1 (10) de App Store'da yayında (durum 23 Kas 2026'da
> kaydedildi). 1.2.1 iki mağazada da yayında.

```bash
eas build --platform all --profile production
```

```bash
eas submit --platform ios --profile production --latest
```

```bash
eas submit --platform android --profile production --latest
```

Android `production` kanalına taslak olarak gider; Play Console'da yayınla.
iOS: sürüm sayfasında yeni build'i seç, "Manually release" ile gönder.
İki mağazada aynı gün yayınla.

## 4. Yenilikler metni

### App Store (Yenilikler)

```
• Kolonlarım: Her kolon, kaydedildiği andan sonraki ilk çekilişle kontrol edilir. Bekleyen kolonda hangi çekilişi beklediği yazar.
• SüperStar eşleştirmesi düzeltildi; kayıtlı Çılgın Sayısal kolonların yeniden kontrol edilir.
• Geçmiş performans yenilendi: tutuşlar ikramiye kategorilerine göre (ör. 4+1, 5+1), SüperStar kategorileri ve kaç çekilişte ikramiye kazanacağı.
• Sayı analizi: sayıları toplara dokunarak seç; sonuçlar ortalamayla karşılaştırılır.
• Yeni ücretsiz istatistik: Küçük/Büyük dağılımı.
• Kolon kaydederken kısa onay bildirimi; kaydedilen kolon iki kez kaydedilmez.
• Kolon sonucu penceresinde Şans Topu +1 sayısı ve kontrol edilen çekilişin tarihi.
• Daha açık renkli koyu tema, sadeleştirilmiş Profil ve birçok küçük düzeltme.
```

### Google Play (en fazla 500 karakter)

```
• Kolonlar kaydedildikten sonraki ilk çekilişle kontrol edilir; bekleyen kolonda hangi çekiliş beklendiği yazar.
• SüperStar eşleştirmesi düzeltildi.
• Geçmiş performans ikramiye kategorileriyle yenilendi.
• Sayı analizi: toplara dokunarak seç.
• Yeni istatistik: Küçük/Büyük.
• Kaydetme onayı, yeni tema ve küçük düzeltmeler.
```
