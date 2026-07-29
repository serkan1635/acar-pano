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
echo "Kurulumda: cp api/config.sample.php api/config.php ve sifre hash'ini girin." > "$OUT/OKU-BENI.txt"

rm -f "$ZIP"
( cd "$OUT/.." && zip -qr "$(basename "$ZIP")" "$(basename "$OUT")" )

echo "Hazir: $OUT"
echo "Zip  : $ZIP"
