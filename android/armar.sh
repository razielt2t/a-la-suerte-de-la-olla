#!/bin/bash
# Arma y firma el APK sin Gradle. La llave queda fuera del repositorio: sin ella no se puede actualizar la app instalada.
set -e; cd "$(dirname "$0")"
export JAVA_HOME="${JAVA_HOME:-$(cygpath -u "$USERPROFILE")/.jdks/jbr-21.0.11}"; export PATH="$JAVA_HOME/bin:$PATH"
SDK="$(cygpath -u "$LOCALAPPDATA")/Android/Sdk"; BT="$SDK/build-tools/36.0.0"; AJ="$(cygpath -m "$SDK/platforms/android-36/android.jar")"
LLAVE="$(cygpath -u "$USERPROFILE")/.olla-llave"
if [ ! -f "$LLAVE/olla.keystore" ]; then mkdir -p "$LLAVE"; python -c "import secrets;print(secrets.token_hex(16),end='')" > "$LLAVE/clave.txt"
  keytool -genkeypair -keystore "$(cygpath -m "$LLAVE/olla.keystore")" -storepass:file "$(cygpath -m "$LLAVE/clave.txt")" -alias olla -keyalg RSA -keysize 3072 -validity 20000 -dname "CN=PaganoVFX"; fi
rm -rf build; mkdir -p build/c
"$BT/aapt2" compile --dir res -o build/res.zip
"$BT/aapt2" link -o build/a.apk -I "$AJ" --manifest AndroidManifest.xml build/res.zip
javac -nowarn --release 11 -cp "$AJ" -d build/c src/cl/paganovfx/olla/*.java
"$BT/d8.bat" --release --min-api 26 --lib "$AJ" --output build $(find build/c -name '*.class')
(cd build && jar uf a.apk classes.dex)
"$BT/zipalign" -f -p 4 build/a.apk build/b.apk
"$BT/apksigner.bat" sign --ks "$(cygpath -m "$LLAVE/olla.keystore")" --ks-pass "file:$(cygpath -m "$LLAVE/clave.txt")" --out build/A-la-olla.apk build/b.apk
"$BT/apksigner.bat" verify --print-certs build/A-la-olla.apk | head -2; ls -l build/A-la-olla.apk
