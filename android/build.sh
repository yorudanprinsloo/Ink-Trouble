#!/bin/bash
# Builds out/ink-trouble.apk from AndroidManifest.xml, res/, src/, assets/
set -e
cd "$(dirname "$0")"
T=~/tools; AAPT2=$T/prebuilt/linux/aapt2; FW=$T/prebuilt/android-framework.jar
AJAR=$T/lib2/android-4.1.1.4.jar; DX=$T/lib2/dalvik-dx-16.0.1.jar
rm -rf build && mkdir -p build/classes build/stub build/res out
javac -q --release 8 -d build/stub stub/android/webkit/JavascriptInterface.java 2>/dev/null || javac --release 8 -d build/stub stub/android/webkit/JavascriptInterface.java
javac --release 8 -nowarn -cp "$AJAR:build/stub" -d build/classes $(find src -name '*.java')
java -cp $DX com.android.dx.command.Main --dex --min-sdk-version=24 --output=build/classes.dex build/classes
$AAPT2 compile --dir res -o build/res.zip
$AAPT2 link -o build/base.apk -I $FW --manifest AndroidManifest.xml -A assets --min-sdk-version 24 --target-sdk-version 34 build/res.zip
cd build && cp base.apk unsigned.apk && zip -q unsigned.apk classes.dex && cd ..
python3 tools/align.py build/unsigned.apk build/aligned.apk
[ -f tools/release.p12 ] || keytool -genkeypair -keystore tools/release.p12 -storetype PKCS12 -storepass inktrouble -keypass inktrouble -alias ink -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Ink Trouble" >/dev/null 2>&1
[ -f build/Sign.class ] || javac -cp $T/lib/apksig-2.3.0.jar -d build tools/Sign.java
java --add-exports java.base/sun.security.x509=ALL-UNNAMED --add-exports java.base/sun.security.pkcs=ALL-UNNAMED --add-exports java.base/sun.security.util=ALL-UNNAMED -cp "build:$T/lib/apksig-2.3.0.jar" Sign build/aligned.apk out/ink-trouble.apk tools/release.p12 inktrouble
ls -la out/ink-trouble.apk
