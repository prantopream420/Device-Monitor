#!/usr/bin/env bash
set -euo pipefail

project_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
sdk_root="${ANDROID_SDK_ROOT:-${ANDROID_HOME:-}}"

if [[ -z "$sdk_root" ]]; then
  echo "Set ANDROID_SDK_ROOT (or ANDROID_HOME) to an Android SDK installation." >&2
  exit 1
fi

android_jar="$sdk_root/platforms/android-36/android.jar"
build_tools="$sdk_root/build-tools/36.0.0"

for required in "$android_jar" "$build_tools/aapt2" "$build_tools/d8" "$build_tools/zipalign" "$build_tools/apksigner"; do
  if [[ ! -e "$required" ]]; then
    echo "Missing required Android build file: $required" >&2
    exit 1
  fi
done

temp_dir="$(mktemp -d "${TMPDIR:-/tmp}/voltmatrix-build.XXXXXX")"
cleanup() {
  rm -rf -- "$temp_dir"
}
trap cleanup EXIT

mkdir -p "$temp_dir/generated" "$temp_dir/classes" "$temp_dir/dex"

echo "[1/7] Compiling Android resources"
"$build_tools/aapt2" compile \
  --dir "$project_root/app/src/main/res" \
  -o "$temp_dir/resources.zip"

echo "[2/7] Linking manifest and resources"
sed '0,/<manifest /s//<manifest package="com.prantopream.devicemonitor" /' \
  "$project_root/app/src/main/AndroidManifest.xml" > "$temp_dir/AndroidManifest.xml"
"$build_tools/aapt2" link \
  -I "$android_jar" \
  --manifest "$temp_dir/AndroidManifest.xml" \
  -A "$project_root/app/src/main/assets" \
  --java "$temp_dir/generated" \
  --min-sdk-version 26 \
  --target-sdk-version 36 \
  --version-code 3 \
  --version-name 3.0.0 \
  --auto-add-overlay \
  -o "$temp_dir/resources-unsigned.apk" \
  "$temp_dir/resources.zip"

echo "[3/7] Compiling Java sources"
mapfile -d '' java_sources < <(
  find "$project_root/app/src/main/java" "$temp_dir/generated" -type f -name '*.java' -print0
)
javac \
  --release 17 \
  -classpath "$android_jar" \
  -d "$temp_dir/classes" \
  "${java_sources[@]}"

echo "[4/7] Converting bytecode to Android DEX"
mapfile -d '' class_files < <(find "$temp_dir/classes" -type f -name '*.class' -print0)
"$build_tools/d8" \
  --lib "$android_jar" \
  --min-api 26 \
  --output "$temp_dir/dex" \
  "${class_files[@]}"

echo "[5/7] Packaging and aligning APK"
cp "$temp_dir/resources-unsigned.apk" "$temp_dir/with-dex.apk"
(cd "$temp_dir/dex" && zip -q -j "$temp_dir/with-dex.apk" classes.dex)
"$build_tools/zipalign" -f -p 4 "$temp_dir/with-dex.apk" "$temp_dir/aligned.apk"

keystore_dir="$project_root/.debug"
keystore="$keystore_dir/device-monitor-debug.keystore"
mkdir -p "$keystore_dir" "$project_root/app/build/outputs/apk/debug"
if [[ ! -f "$keystore" ]]; then
  echo "[6/7] Creating a local debug signing key"
  keytool -genkeypair \
    -keystore "$keystore" \
    -storepass android \
    -alias androiddebugkey \
    -keypass android \
    -dname "CN=VoltMatrix Debug,O=Device Monitor,C=BD" \
    -keyalg RSA \
    -keysize 2048 \
    -validity 10000 \
    -noprompt
else
  echo "[6/7] Reusing the local debug signing key"
fi

apk="$project_root/app/build/outputs/apk/debug/app-debug.apk"
"$build_tools/apksigner" sign \
  --ks "$keystore" \
  --ks-key-alias androiddebugkey \
  --ks-pass pass:android \
  --key-pass pass:android \
  --out "$apk" \
  "$temp_dir/aligned.apk"

echo "[7/7] Verifying APK signature and package"
"$build_tools/apksigner" verify --verbose --print-certs "$apk"
"$build_tools/aapt2" dump badging "$apk" | sed -n '1,8p'
sha256sum "$apk"
echo "Built: $apk"
