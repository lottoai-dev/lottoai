"""Mağaza slaytlarını üretir (App Store + Google Play).

Kullanım (repo kökünden):
    python -I store-screenshots/design/render.py 1.2.1

Girdi : store-screenshots/raw/NN-ad.png  (iPhone'un ham ekran görüntüleri)
Çıktı : store-screenshots/<sürüm>/ios/NN-ad.png   1206 x 2622 (App Store, 6,3")
        store-screenshots/<sürüm>/play/NN-ad.png  1242 x 2208 (Play, 9:16)

Varsayılan tasarım "light" + B yerleşimi: kırık beyaz zemin, koyu başlık, vurgu
yeşil hap içinde; gerçek çerçeveli telefon (raw/NN-ad-frame.png, şeffaf PNG)
büyük ve alttan taşar. Çerçeveli görsel yoksa telefon CSS ile çizilir ve
raw/NN-ad.png kullanılır. Render: başsız Microsoft Edge.
"""

import html
import pathlib
import shutil
import tempfile
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
SHOTS = ROOT / "store-screenshots"
FONTS = (ROOT / "assets" / "fonts").as_uri()
EDGE = r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"

# (dosya, başlık 1. satır, vurgulu 2. satır, alt metin)
SLIDES = [
    ("01-anasayfa", "Dört oyun,", "tek ekranda",
     "Çılgın Sayısal, Süper Loto, Şans Topu<br>ve On Numara bir arada"),
    ("02-kolon-uret", "Kolonunu", "filtrelerle üret",
     "Toplam aralığı, tek/çift dengesi<br>ve zorunlu sayılar"),
    ("03-istatistik", "Geçmiş çekilişler,", "net istatistik",
     "En çok çıkanlar, sıcak ve soğuk sayılar,<br>Tek/Çift ve Küçük/Büyük"),
    ("04-kolonlarim", "Kolonların", "otomatik kontrol",
     "Sonuç açıklanınca kontrol edilir,<br>ikramiye kategorisi gösterilir"),
    ("05-lota", "Lota ile", "tek dokunuş",
     "Kolonun ve istatistik özeti<br>saniyeler içinde hazır"),
    ("06-pro", "Daha fazlası", "LottoAI Pro’da",
     "Sınırsız filtreli kolon, geçmiş ve Lota;<br>ek istatistikler"),
]

# Tuval ve yerleşim. Telefon 920 x 1957 çizilir, `ps` ile ölçeklenir.
LAYOUTS = {
    "ios": dict(w=1284, h=2778, copy_top=170, h1=112, sub=46, phone_top=720, ps=1.0),
    "play": dict(w=1242, h=2208, copy_top=110, h1=92, sub=38, phone_top=560, ps=0.80),
}

# Gerçek çerçeveli görsel (raw/NN-ad-frame.png, şeffaf PNG) varsa CSS telefonu yerine
# o kullanılır. A: telefon bütün halde; B: daha büyük, alttan slayt dışına taşar.
FRAMED = {
    "A": {"ios": dict(dw=1000, dtop=700), "play": dict(dw=800, dtop=540)},
    # B: kesim alt menünün hemen üstünden geçer (yarım "+" butonu görünmesin).
    "B": {"ios": dict(dw=1240, dtop=770), "play": dict(dw=1000, dtop=585)},
}

# App Store: yalnızca zorunlu bölüm "iPhone with Dynamic Island (medium display)"
# = 6,3" (1206 x 2622). Apple diğer iPhone boyutlarını bundan kendisi oluşturur.
# Tasarım 1284 genişlikte yapıldı; aynı oranda ölçeklenir.
IOS_SIZES = {"ios": (1206, 2622)}


def _scaled(d: dict, k: float, skip=("w", "h", "ps")) -> dict:
    return {key: (v if key in skip else round(v * k)) for key, v in d.items()}


_IOS_BASE = LAYOUTS.pop("ios")
_FRAMED_BASE = {variant: sizes.pop("ios") for variant, sizes in FRAMED.items()}
for _name, (_w, _h) in IOS_SIZES.items():
    _k = _w / 1284
    LAYOUTS[_name] = {**_scaled(_IOS_BASE, _k), "w": _w, "h": _h, "ps": _IOS_BASE["ps"] * _k}
    for _variant, _base in _FRAMED_BASE.items():
        FRAMED[_variant][_name] = _scaled(_base, _k)

TEMPLATE = """<!doctype html>
<html lang="tr"><head><meta charset="utf-8"><title>Store slide</title>
<style>
  @font-face {{ font-family: Jakarta; font-weight: 500; src: url("{fonts}/PlusJakartaSans-Medium.ttf"); }}
  @font-face {{ font-family: Jakarta; font-weight: 800; src: url("{fonts}/PlusJakartaSans-ExtraBold.ttf"); }}
  :root {{ --c1: #5BE3A2; --c2: #1FB57A; --c3: #0B5A41; --ink: #0E7A55; }}
  html, body {{ margin: 0; padding: 0; }}
  body {{
    width: {w}px; height: {h}px; overflow: hidden; position: relative;
    font-family: Jakarta, sans-serif; color: #fff;
    background:
      radial-gradient(1100px 900px at 15% 8%, rgba(255,255,255,0.28), transparent 60%),
      radial-gradient(900px 900px at 100% 70%, rgba(0,0,0,0.22), transparent 60%),
      linear-gradient(165deg, var(--c1) 0%, var(--c2) 42%, var(--c3) 100%);
  }}
  .ball {{ position: absolute; border-radius: 50%; background: rgba(255,255,255,0.10); }}
  .b1 {{ width: 420px; height: 420px; left: -140px; top: {b1}px; }}
  .b2 {{ width: 260px; height: 260px; right: -70px; top: {b2}px; background: rgba(255,255,255,0.08); }}
  .b3 {{ width: 120px; height: 120px; left: 70px; top: {b3}px; background: rgba(255,255,255,0.14); }}
  .copy {{ position: absolute; top: {copy_top}px; left: 0; right: 0; text-align: center; padding: 0 70px; }}
  h1 {{ margin: 0; font-weight: 800; font-size: {h1}px; line-height: 1.12; letter-spacing: -2.5px;
        text-shadow: 0 6px 30px rgba(0,0,0,0.12); }}
  h1 .hl {{ display: inline-block; margin-top: 14px; padding: 4px 34px 12px; background: #fff;
            color: var(--ink); border-radius: 30px; text-shadow: none; box-shadow: 0 18px 40px rgba(0,0,0,0.18); }}
  .sub {{ margin-top: 36px; font-weight: 500; font-size: {sub}px; line-height: 1.35; opacity: 0.9; }}
  .phone {{
    position: absolute; left: 50%; top: {phone_top}px;
    width: 920px; height: 1957px; border-radius: 124px;
    transform: translateX(-50%) scale({ps}); transform-origin: top center;
    background: #07090c; padding: 22px; box-sizing: border-box;
    box-shadow: 0 0 0 3px rgba(255,255,255,0.22), 0 70px 140px rgba(0,0,0,0.38), 0 20px 50px rgba(0,0,0,0.25);
  }}
  .screen {{
    width: 100%; height: 100%; border-radius: 104px; overflow: hidden; position: relative;
    background: #0A0C10 url("{shot}") center top / cover no-repeat;
  }}
  .island {{ position: absolute; top: 22px; left: 50%; transform: translateX(-50%);
             width: 370px; height: 88px; border-radius: 44px; background: #000; }}
  .device {{ position: absolute; left: 50%; transform: translateX(-50%); display: block;
             filter: drop-shadow(0 60px 70px rgba(0,0,0,0.35)) drop-shadow(0 16px 30px rgba(0,0,0,0.22)); }}
{theme_css}
</style></head>
<body>
  <div class="ball b1"></div><div class="ball b2"></div><div class="ball b3"></div>
  <div class="copy">
    <h1>{line1}<br><span class="hl">{line2}</span></h1>
    <div class="sub">{sub_text}</div>
  </div>
  {device}
</body></html>
"""


# Tasarım yönleri: temel stilin üstüne eklenen CSS. 1.2.1 için seçilen: "light" (varsayılan).
THEMES = {
    "green": "",
    "dark": """
  body { background:
      radial-gradient(1200px 900px at 50% 0%, rgba(61,214,140,0.28), transparent 65%),
      radial-gradient(900px 700px at 100% 75%, rgba(61,214,140,0.10), transparent 60%),
      linear-gradient(180deg, #0F1A1D 0%, #0A1114 55%, #070C0E 100%); }
  .ball { background: rgba(61,214,140,0.07) !important; }
  h1 .hl { background: none; color: #3DD68C; box-shadow: none; padding: 0; margin-top: 6px; }
  .sub { color: #A9B8BE; opacity: 1; }
""",
    "light": """
  body { color: #0F1A17; background:
      radial-gradient(1000px 800px at 85% 10%, rgba(31,181,122,0.16), transparent 60%),
      radial-gradient(900px 900px at 0% 80%, rgba(31,181,122,0.10), transparent 60%),
      linear-gradient(180deg, #F5F9F7 0%, #EAF3EF 100%); }
  .ball { background: rgba(31,181,122,0.08) !important; }
  h1 { text-shadow: none; }
  h1 .hl { background: #1FB57A; color: #fff; box-shadow: 0 18px 40px rgba(31,181,122,0.30); }
  .sub { color: #4A5B56; opacity: 1; }
  .device { filter: drop-shadow(0 60px 70px rgba(10,40,30,0.28)) drop-shadow(0 16px 30px rgba(10,40,30,0.18)) !important; }
""",
    "aurora": """
  body { background:
      radial-gradient(700px 600px at 0% 18%, rgba(234,0,40,0.38), transparent 70%),
      radial-gradient(700px 600px at 100% 12%, rgba(255,90,0,0.36), transparent 70%),
      radial-gradient(800px 700px at 0% 78%, rgba(225,0,154,0.30), transparent 70%),
      radial-gradient(800px 700px at 100% 70%, rgba(139,92,246,0.32), transparent 70%),
      linear-gradient(180deg, #0D1216 0%, #090D10 100%); }
  .ball { display: none; }
  h1 .hl { color: #0A0E12; }
  .sub { color: #C3CDD2; opacity: 1; }
""",
}

CSS_PHONE = '<div class="phone"><div class="screen"><div class="island"></div></div></div>'


def device_html(name: str, store: str, variant: str) -> tuple[str, str]:
    """(telefon HTML'i, ekran görüntüsü URI'si). Çerçeveli görsel varsa onu kullanır."""
    framed = SHOTS / "raw" / f"{name}-frame.png"
    shot = SHOTS / "raw" / f"{name}.png"
    if framed.exists():
        f = FRAMED[variant][store]
        tag = f'<img class="device" src="{framed.as_uri()}" style="width:{f["dw"]}px; top:{f["dtop"]}px">'
        return tag, ""
    if not shot.exists():
        sys.exit(f"Eksik ham görüntü: {shot}")
    return CSS_PHONE, shot.as_uri()


def render(version: str, variant: str = "B", only: str | None = None, theme: str = "light") -> None:
    work = pathlib.Path(tempfile.mkdtemp(prefix="lottoai-slides-"))  # geçici HTML; sonda silinir
    try:
        _render_all(version, variant, only, theme, work)
    finally:
        shutil.rmtree(work, ignore_errors=True)


def _render_all(version: str, variant: str, only: str | None, theme: str, work: pathlib.Path) -> None:
    for store, lay in LAYOUTS.items():
        out_dir = SHOTS / version / store
        out_dir.mkdir(parents=True, exist_ok=True)
        for name, line1, line2, sub_text in SLIDES:
            if only and not name.startswith(only):
                continue
            device, shot = device_html(name, store, variant)
            page = TEMPLATE.format(
                fonts=FONTS, shot=shot, device=device, theme_css=THEMES[theme],
                line1=html.escape(line1), line2=html.escape(line2), sub_text=sub_text,
                b1=int(lay["h"] * 0.42), b2=int(lay["h"] * 0.27), b3=lay["h"] - 220,
                **lay,
            )
            page_path = work / f"{store}-{name}.html"
            page_path.write_text(page, encoding="utf-8")
            out = out_dir / f"{name}.png"
            subprocess.run(
                [EDGE, "--headless=new", "--disable-gpu", "--hide-scrollbars",
                 "--force-device-scale-factor=1", f"--window-size={lay['w']},{lay['h']}",
                 f"--screenshot={out}", page_path.as_uri()],
                check=True, capture_output=True, timeout=60,
            )
            print(out.relative_to(ROOT))


if __name__ == "__main__":
    # python render.py <sürüm> [A|B] [slayt-öneki|all] [green|dark|light|aurora]
    args = sys.argv[1:]
    only = args[2] if len(args) > 2 and args[2] != "all" else None
    render(args[0] if args else "1.2.1", args[1] if len(args) > 1 else "B", only,
           args[3] if len(args) > 3 else "light")
