#!/usr/bin/env bash
set -euo pipefail

project_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
adb_bin="${ADB:-adb}"
apk="${1:-$project_root/app/build/outputs/apk/debug/app-debug.apk}"
screenshot="${2:-$project_root/voltmatrix-device-screenshot.png}"
package_name="com.prantopream.devicemonitor"
activity_name="$package_name/.MainActivity"

if [[ ! -f "$apk" ]]; then
  echo "APK not found: $apk" >&2
  exit 1
fi

echo "Starting ADB and checking connected devices…"
"$adb_bin" start-server
"$adb_bin" devices -l

mapfile -t devices < <("$adb_bin" devices | awk 'NR > 1 && $2 == "device" { print $1 }')
if [[ -n "${ANDROID_SERIAL:-}" ]]; then
  devices=("$ANDROID_SERIAL")
fi
if [[ "${#devices[@]}" -eq 0 ]]; then
  echo
  echo "No authorized Android device is available."
  echo "Connect the phone, enable USB debugging, and accept the RSA prompt, then run this script again."
  exit 2
fi
if [[ "${#devices[@]}" -gt 1 ]]; then
  echo "More than one device is connected. Set ANDROID_SERIAL to the intended serial or disconnect the extra device." >&2
  exit 2
fi

serial="${devices[0]}"
echo "Installing VoltMatrix on $serial…"
"$adb_bin" -s "$serial" install -r -t "$apk"

echo "Launching the main activity…"
"$adb_bin" -s "$serial" shell am force-stop "$package_name"
"$adb_bin" -s "$serial" shell am start -W -n "$activity_name"
sleep 3

pid="$("$adb_bin" -s "$serial" shell pidof "$package_name" | tr -d '\r')"
if [[ -z "$pid" ]]; then
  echo "The app process did not remain alive after launch." >&2
  exit 3
fi

echo "App process is alive with PID $pid."
"$adb_bin" -s "$serial" shell dumpsys package "$package_name" \
  | awk '/versionCode=|versionName=|firstInstallTime=|lastUpdateTime=/{print}' \
  | sed -n '1,8p'

if [[ "${SKIP_SCREENSHOT:-0}" != "1" ]]; then
  echo "Capturing a device screenshot…"
  "$adb_bin" -s "$serial" exec-out screencap -p > "$screenshot"
  echo "Screenshot: $screenshot"
fi

echo "Recent app errors, if any:"
"$adb_bin" -s "$serial" logcat -d --pid="$pid" -t 120 '*:E' || true
echo "ADB smoke test completed successfully."
