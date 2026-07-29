#!/usr/bin/env bash
# Paylasimli hosting icin yuklemeye hazir public_html klasoru + zip uretir.
# Kullanim: scripts/build-web.sh
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
OUT="$ROOT/dist/public_html"
ZIP="$ROOT/dist/acar-signage-public_html.zip"

rm -rf "$OUT"
mkdir -p "$OUT"/{api,admin,display,tv,mobile,data,media}

# PHP API + sunucu dosyalari
cp "$ROOT"/server/api/*.php "$OUT/api/"
cp "$ROOT"/server/api/.htaccess "$OUT/api/" 2>/dev/null || true
cp "$ROOT"/server/.htaccess "$OUT/.htaccess"
cp "$ROOT"/server/index.php "$OUT/index.php"
cp "$ROOT"/server/data/.htaccess "$OUT/data/.htaccess"

# Yonetim paneli, ekranlar, TV player, mobil PWA
cp -r "$ROOT"/admin/. "$OUT/admin/"
cp -r "$ROOT"/prototype/. "$OUT/display/"
cp -r "$ROOT"/tv/common/. "$OUT/tv/"
cp -r "$ROOT"/mobile/. "$OUT/mobile/"

# config.php yoktur; kurulumda config.sample.php kopyalanir
cat > "$OUT/OKU-BENI.txt" <<'TXT'
ACAR DIGITAL SIGNAGE - SUNUCU KURULUMU
======================================

1) Bu klasordeki TUM dosyalari sunucudaki public_html klasorune yukleyin
   (FileZilla ile veya zip'i yukleyip cPanel > File Manager > Extract).

2) Yonetim sifresi hash'i uretin (cPanel > Terminal veya yerelde):
      php -r "echo password_hash('SIZIN_SIFRENIZ', PASSWORD_DEFAULT), PHP_EOL;"

3) api/config.sample.php dosyasini api/config.php olarak kopyalayin ve doldurun:
      'admin_password_hash' => '2. adimdaki cikti',
      'api_key'             => 'uzun-rastgele-anahtar',

4) data/ ve media/ klasorleri yazilabilir olmali (755, gerekirse 775).

5) Kontrol:
      https://SUNUCU/api/health                      -> {"ok":true,...}
      https://SUNUCU/admin/                          -> yonetim paneli
      https://SUNUCU/display/doviz-dikey.html        -> doviz ekrani
      https://SUNUCU/display/altin-dikey.html        -> altin ekrani
      https://SUNUCU/tv/                             -> TV player testi

   /api/health 404 verirse mod_rewrite kapalidir; sistem otomatik olarak
   /api/index.php/health yolunu kullanir, ek islem gerekmez.

6) TV / Android uygulamasini acin, ayar ekranindan sunucu adresini girin.
   Cihaz kendini kaydeder ve /admin/ekranlar.html sayfasinda gorunur.

Detayli kilavuz: docs/KURULUM.md (repo icinde)
TXT

rm -f "$ZIP"
( cd "$OUT/.." && zip -qr "$(basename "$ZIP")" "$(basename "$OUT")" )

echo "Hazir: $OUT"
echo "Zip  : $ZIP"
