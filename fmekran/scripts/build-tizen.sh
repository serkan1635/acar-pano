#!/usr/bin/env bash
# Samsung Tizen TV paketi (.wgt) uretir.
#
# Tizen Studio CLI kuruluysa imzali paket uretilir:
#   scripts/build-tizen.sh <sertifika-profili>
# CLI yoksa imzasiz .wgt (zip) uretilir; kurmadan once imzalanmasi gerekir.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
BUILD="$ROOT/dist/tizen"
DIST="$ROOT/dist"
PROFILE="${1:-}"

rm -rf "$BUILD"
mkdir -p "$BUILD" "$DIST"

cp -r "$ROOT"/tv/common/. "$BUILD/"
cp "$ROOT"/tv/tizen/config.xml "$BUILD/"
cp "$ROOT"/tv/tizen/icon.png "$BUILD/"

if command -v tizen >/dev/null 2>&1; then
    tizen build-web -- "$BUILD"
    if [ -n "$PROFILE" ]; then
        tizen package -t wgt -s "$PROFILE" -- "$BUILD/.buildResult"
    else
        echo "UYARI: sertifika profili verilmedi, imzasiz paketleniyor."
        tizen package -t wgt -- "$BUILD/.buildResult"
    fi
    find "$BUILD" -name '*.wgt' -exec cp {} "$DIST/FMEkranPlayer.wgt" \;
else
    echo "Tizen CLI bulunamadi -> imzasiz .wgt (zip) uretiliyor."
    ( cd "$BUILD" && zip -qr "$DIST/FMEkranPlayer.wgt" . -x '.*' )
fi

echo "Hazir: $DIST/FMEkranPlayer.wgt"
