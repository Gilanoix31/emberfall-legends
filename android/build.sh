#!/data/user/0/ai.antigem/files/usr/bin/bash
# Build Emberfall Legends into a signed APK on-device: aapt + javac + d8 + apksigner.
set -e
cd "$(dirname "$0")"

SDK="${ANDROID_JAR:-$HOME/projects/bymr-android/tools/android-35/android.jar}"
OUT="emberfall-legends-1.0.apk"
ROOT=".."

if [ ! -f "$SDK" ]; then
  echo "missing android.jar: set ANDROID_JAR to an android-35 android.jar"
  exit 1
fi

for f in "$ROOT/index.html" "$ROOT/css/style.css" "$ROOT/js/main.js"; do
  [ -f "$f" ] || { echo "missing $f"; exit 1; }
done

echo "== syntax check"
if command -v node >/dev/null 2>&1; then
  find "$ROOT/js" -name '*.js' -print0 | while IFS= read -r -d '' f; do node --check "$f"; done
fi

echo "== assets"
rm -rf assets build
mkdir -p assets/www build/gen build/classes build/dex
cp "$ROOT/index.html" assets/www/
cp -r "$ROOT/css" "$ROOT/js" assets/www/

echo "== icon"
[ -f res/mipmap-xxhdpi/ic_launcher.png ] || python3 tools/make_icon.py

echo "== resources"
aapt package -f -m -J build/gen -M AndroidManifest.xml -S res -I "$SDK" -A assets

echo "== javac"
find src build/gen -name '*.java' > build/sources.txt
javac --release 8 -nowarn -encoding UTF-8 -d build/classes -cp "$SDK" @build/sources.txt

echo "== dex"
find build/classes -name '*.class' > build/classes.txt
d8 --min-api 24 --lib "$SDK" --output build/dex @build/classes.txt

echo "== package"
aapt package -f -M AndroidManifest.xml -S res -I "$SDK" -A assets -F build/app.unsigned.apk
( cd build/dex && aapt add ../app.unsigned.apk classes.dex >/dev/null )

echo "== align + sign"
zipalign -f 4 build/app.unsigned.apk build/app.aligned.apk
if [ ! -f emberfall.keystore ]; then
  keytool -genkeypair -keystore emberfall.keystore -alias emberfall -keyalg RSA -keysize 2048 \
    -validity 10000 -storepass android -keypass android \
    -dname "CN=Emberfall Legends, OU=Games, O=AntiGem, C=US" >/dev/null 2>&1
fi
apksigner sign --ks emberfall.keystore --ks-pass pass:android --key-pass pass:android \
  --out "$OUT" build/app.aligned.apk

apksigner verify --print-certs "$OUT" | head -4
ls -lh "$OUT"
echo "done: $(pwd)/$OUT"
