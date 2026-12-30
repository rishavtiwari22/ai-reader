#!/usr/bin/env bash
# Builds a signed release APK on this Mac: dist/lumen-<version>.apk
#
#   npm run build:apk
#
# The signing key is created on first use in ~/.lumen-signing, outside the repo. Back that folder
# up: phones only accept an update that is signed with the same key.
set -euo pipefail
cd "$(dirname "$0")/.."

export ANDROID_HOME="${ANDROID_HOME:-$HOME/Library/Android/sdk}"
export JAVA_HOME="${JAVA_HOME:-/Applications/Android Studio.app/Contents/jbr/Contents/Home}"
export CI=1

KEYS="${LUMEN_SIGNING_DIR:-$HOME/.lumen-signing}"
if [ ! -f "$KEYS/release.jks" ]; then
  mkdir -p "$KEYS"
  chmod 700 "$KEYS"
  (umask 077; openssl rand -hex 24 > "$KEYS/password.txt")
  "$JAVA_HOME/bin/keytool" -genkeypair -keystore "$KEYS/release.jks" -alias lumen -keyalg RSA -keysize 2048 \
    -validity 10000 -dname "CN=Lumen" -storepass:file "$KEYS/password.txt"
  echo "Created a new signing key in $KEYS. Back it up."
fi

npx expo prebuild --platform android --no-install
(cd android && ./gradlew app:assembleRelease -PreactNativeArchitectures=arm64-v8a,armeabi-v7a --console=plain -q)

version=$(node -p "require('./app.json').expo.version")
tools=$(ls -d "$ANDROID_HOME"/build-tools/* | sort -V | tail -1)
mkdir -p dist
out="dist/lumen-$version.apk"
"$tools/apksigner" sign --ks "$KEYS/release.jks" --ks-key-alias lumen --ks-pass "file:$KEYS/password.txt" \
  --out "$out" android/app/build/outputs/apk/release/app-release.apk
rm -f "$out.idsig"
"$tools/apksigner" verify "$out"
echo "Built $out ($(du -h "$out" | cut -f1 | tr -d ' '))"
