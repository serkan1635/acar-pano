#!/usr/bin/env bash
# Android kiosk APK uretir (debug varsayilan, release icin imza gerekir).
#
#   scripts/build-android.sh            -> debug APK
#   scripts/build-android.sh release    -> unsigned release APK
#
# Gereksinim: ANDROID_HOME (veya ANDROID_SDK_ROOT) + JDK 17.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
APP="$ROOT/tv/android"
DIST="$ROOT/dist"
VARIANT="${1:-debug}"

SDK="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-$HOME/Android/Sdk}}"
if [ ! -d "$SDK" ]; then
    echo "Android SDK bulunamadi ($SDK). ANDROID_HOME degiskenini ayarlayin." >&2
    exit 1
fi

mkdir -p "$DIST"
echo "sdk.dir=$SDK" > "$APP/local.properties"

if [ "$VARIANT" = "release" ]; then
    ( cd "$APP" && ./gradlew --no-daemon assembleRelease )
    cp "$APP/app/build/outputs/apk/release/app-release-unsigned.apk" "$DIST/FMEkranPlayer-release-unsigned.apk"
    echo "Hazir: $DIST/FMEkranPlayer-release-unsigned.apk (imzalanmasi gerekir)"
else
    ( cd "$APP" && ./gradlew --no-daemon assembleDebug )
    cp "$APP/app/build/outputs/apk/debug/app-debug.apk" "$DIST/FMEkranPlayer-debug.apk"
    echo "Hazir: $DIST/FMEkranPlayer-debug.apk"
fi
