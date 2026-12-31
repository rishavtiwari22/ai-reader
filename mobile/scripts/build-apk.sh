#!/usr/bin/env bash
# Builds a signed release APK on this Mac: dist/lumen-<version>.apk
#
#   npm run build:apk
#
# Phones only install an update over the old app when both are signed with the same key. That key is
# in ~/.lumen-signing, outside the repo. Keep a private backup of that folder.
set -euo pipefail
cd "$(dirname "$0")/.."

export ANDROID_HOME="${ANDROID_HOME:-$HOME/Library/Android/sdk}"
export JAVA_HOME="${JAVA_HOME:-/Applications/Android Studio.app/Contents/jbr/Contents/Home}"
export CI=1

KEYS="${LUMEN_SIGNING_DIR:-$HOME/.lumen-signing}"
# The public fingerprint of the key that signed the released app (not a secret).
EXPECTED="7D:F3:72:1D:84:32:AB:34:93:7B:1D:90:E6:C6:72:67:CC:FE:3B:F9:7D:94:91:64:F9:82:AC:55:EB:A8:30:C1"
if [ ! -f "$KEYS/release.jks" ] || [ ! -f "$KEYS/password.txt" ]; then
  echo "The signing key is missing from $KEYS. Restore that folder from your backup." >&2
  echo "An app signed with a new key can't update the one people already have." >&2
  exit 1
fi
actual=$(LC_ALL=C "$JAVA_HOME/bin/keytool" -list -v -keystore "$KEYS/release.jks" -alias lumen \
  -storepass:file "$KEYS/password.txt" | sed -n 's/.*SHA256: //p' | head -1)
if [ "$actual" != "$EXPECTED" ]; then
  echo "The key in $KEYS is not the one the released app was signed with. Restore the right one." >&2
  exit 1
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
