#!/usr/bin/env bash
# LG webOS TV paketi (.ipk) uretir.
#
# ares-package (webOS CLI) kuruluysa onu kullanir; yoksa ipk'yi ar/tar ile elle olusturur.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
BUILD="$ROOT/dist/webos"
DIST="$ROOT/dist"
APP_ID="com.fmekran.player"
VERSION="$(sed -n 's/.*"version"[^"]*"\([^"]*\)".*/\1/p' "$ROOT/tv/webos/appinfo.json" | head -1)"

rm -rf "$BUILD"
mkdir -p "$BUILD/app" "$DIST"

cp -r "$ROOT"/tv/common/. "$BUILD/app/"
cp "$ROOT"/tv/webos/appinfo.json "$BUILD/app/"
cp "$ROOT"/tv/webos/icon.png "$ROOT"/tv/webos/largeIcon.png "$BUILD/app/"

if command -v ares-package >/dev/null 2>&1; then
    ares-package -o "$DIST" "$BUILD/app"
    IPK="$(ls -t "$DIST"/${APP_ID}_*.ipk | head -1)"
    cp "$IPK" "$DIST/FMEkranPlayer.ipk"
else
    echo "ares-package bulunamadi -> ipk elle olusturuluyor."
    STAGE="$BUILD/stage"
    mkdir -p "$STAGE/data/usr/palm/applications/$APP_ID" \
             "$STAGE/data/usr/palm/packages/$APP_ID" \
             "$STAGE/control"

    cp -r "$BUILD/app/." "$STAGE/data/usr/palm/applications/$APP_ID/"

    cat > "$STAGE/data/usr/palm/packages/$APP_ID/packageinfo.json" <<JSON
{
  "id": "$APP_ID",
  "version": "$VERSION",
  "app": "$APP_ID",
  "vendor": "FMEkran",
  "loc_name": "FMEkran Player"
}
JSON

    INSTALLED_SIZE="$(du -sk "$STAGE/data" | cut -f1)"
    cat > "$STAGE/control/control" <<CONTROL
Package: $APP_ID
Version: $VERSION
Section: misc
Priority: optional
Architecture: all
Installed-Size: $INSTALLED_SIZE
Maintainer: FMEkran <destek@fmekran.local>
Description: FMEkran dijital tabela oynaticisi
webOS-Package-Format-Version: 2
webOS-Packager-Version: fmekran-build-1.0
CONTROL

    ( cd "$STAGE/data" && tar --numeric-owner --owner=0 --group=0 -czf ../data.tar.gz . )
    ( cd "$STAGE/control" && tar --numeric-owner --owner=0 --group=0 -czf ../control.tar.gz . )
    echo "2.0" > "$STAGE/../debian-binary"

    rm -f "$DIST/FMEkranPlayer.ipk"
    ( cd "$BUILD" && ar -q "$DIST/FMEkranPlayer.ipk" debian-binary stage/control.tar.gz stage/data.tar.gz >/dev/null )
fi

echo "Hazir: $DIST/FMEkranPlayer.ipk"
