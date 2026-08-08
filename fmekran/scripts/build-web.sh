#!/usr/bin/env bash
# public_html'e yuklenecek paketi hazirlar: dist/public_html + dist/fmekran-public_html.zip
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DIST="$ROOT/dist"
OUT="$DIST/public_html"

rm -rf "$OUT" "$DIST/fmekran-public_html.zip"
mkdir -p "$OUT"

cp -r "$ROOT"/web/. "$OUT/"
mkdir -p "$OUT/data" "$OUT/media" "$OUT/tv"
cp -r "$ROOT"/tv/common/. "$OUT/tv/"
find "$OUT" -name '.gitkeep' -delete

# Android APK varsa indirme sayfasinin yanina kopyalanir -> https://ADRES/apk/
if [ -f "$DIST/FMEkranPlayer-debug.apk" ]; then
  cp "$DIST/FMEkranPlayer-debug.apk" "$OUT/apk/FMEkranPlayer.apk"
fi

cat > "$OUT/OKU-BENI.txt" <<'TXT'
FMEKRAN SIGNAGE - PAYLASIMLI HOSTING KURULUMU
=============================================

1) Bu klasorun ICINDEKILERI FileZilla ile public_html klasorune yukleyin.
   (index.html, player.html, sync.php, upload.php, delete.php, rss.php,
    .htaccess, data/, media/)

2) Klasor izinleri:
      data   -> 755 (mumkunse 775), yazilabilir olmali
      media  -> 755 (mumkunse 775), yazilabilir olmali

3) Kontrol:
      https://SUNUCU-ADRESINIZ/sync.php?time=1   -> {"now":...} donmeli
      https://SUNUCU-ADRESINIZ/                  -> yonetim paneli
      https://SUNUCU-ADRESINIZ/player.html       -> TV oynatici (eslestirme kodu)

4) Ilk giris: superadmin / fmekran123  (hemen degistirin)

4b) Tarayici tabanli TV launcher: https://SUNUCU-ADRESINIZ/tv/
    (sunucu adresi girilir, ayni origin oldugu icin ek ayar gerekmez)

4c) Android uygulamasi indirme sayfasi: https://SUNUCU-ADRESINIZ/apk/
    APK'de sunucu adresi gomulu geldigi icin TV'de adres yazmak gerekmez;
    uygulama acilinca dogrudan eslestirme kodu cikar.

5) TV'ler: player.html adresini TV tarayicisinda veya FMEkran TV
   uygulamasinda (Tizen/webOS/Android) acin, ekranda cikan 6 haneli kodu
   panelde Ekranlar -> + Ekran Ekle bolumune girin.

6) GERCEK ZAMANLI GUNCELLEME (istege bagli, VPS gerekir)
   Panelde yapilan degisikligin ekranda ANINDA gorunmesi ve panelden
   "ekrani yenile" komutu icin realtime sunucusunu kurun:
      fmekran/realtime/deploy/kur.sh   +  nginx /rt/ proxy blogu
   Ayrinti: fmekran/docs/GERCEK-ZAMANLI-KURULUM.md
   Kurulmazsa sistem eskisi gibi yoklama ile calisir (10 sn gecikme).

NOT: data/ klasoru .htaccess ile web erisimine kapatilmistir. Hosting
Apache degilse (nginx vb.) data/ klasorunun disaridan okunmadigini
mutlaka kontrol edin (nginx icin: location ^~ /data/ { deny all; }).
TXT

( cd "$DIST" && zip -qr fmekran-public_html.zip public_html )

echo "Hazir: $DIST/public_html"
echo "Hazir: $DIST/fmekran-public_html.zip"
