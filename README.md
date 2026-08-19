# VoltMatrix Device Monitor

VoltMatrix is a native, offline Android device-intelligence and utility app that turns this repository's visual prototype into a real, installable application. Version 3 adds OEM marketing-name resolution, validated battery-capacity sources, a locally learned capacity-health estimate, corrected unplug-session boundaries, deeper CPU/GPU diagnostics, a modern adaptive icon, Camera2 inspection, detailed sensors, utilities, and a home-screen widget. The app labels every computed estimate and never substitutes simulated device specifications.

## Major features

- Battery level, charge state, plug source, temperature, voltage, current, charge counter, and firmware health flag
- Calculated charging/discharging wattage with a conservative multi-signal safety assessment
- OEM design capacity through Android PowerProfile plus charge-counter/full-capacity learning with source disclosure
- Separate Android health flag and calculated capacity-health percentage
- Local battery history with active/last-completed unplug sessions, full-charge observations, and 24-hour trends
- Trend-based remaining-life estimate and corrected screen-on boundary calculations
- Optional Usage Access for screen time and foreground-app activity summaries
- Scientific offline calculator, developer radix converter, and 100+ unit conversions
- OEM marketing name with a verified model fallback, plus model/product/codename identifiers
- Android version, API level, build, security patch, kernel, SoC, ABI, and CPU core count
- Per-core frequency, CPU temperature, Vulkan/OpenGL ES, system RAM, app memory, and internal storage
- Physical display resolution, density, and active refresh rate
- Network transport, validation, metering, and Android's link-bandwidth estimate
- Camera2 hardware/capability inspection and a detailed inventory of every reported sensor
- Live accelerometer, gyroscope, ambient-light, and proximity readings when the hardware is present
- 60-sample live charts and a shareable plain-text device report
- Resizable home-screen widget for battery, temperature, power, and remaining time

The app is offline-first and contains no ads, analytics, account system, or cloud service. OEM device-name resolution happens locally and does not upload model identifiers. Camera permission reveals protected static Camera2 characteristics; Usage Access enables screen-time/activity summaries. No image, audio, location, contact, or file content is captured.

## Measurement honesty

Standard Android apps cannot obtain an authoritative laboratory battery-health percentage, historical unplug time from before installation, per-app battery drain, USB-PD/PPS protocol, cable certification, or charger voltage ripple across all manufacturers. VoltMatrix marks unsupported fields as unavailable. Its capacity health is explicitly calculated from the OEM design value and locally sampled fuel-gauge data; power and remaining-life estimates disclose their inputs and limitations.

## Project layout

- `app/` — native Android application (the production app)
- `src/`, `index.html`, and `package.json` — preserved React/Vite concept prototype

## Build

Requirements: JDK 17 or newer, Android SDK Platform 36, Android Build Tools 36.0.0, and Gradle 9.4.1.

```bash
./gradlew clean test lintDebug assembleDebug
```

For a dependency-free local build using only Android SDK Build Tools:

```bash
ANDROID_SDK_ROOT=/path/to/android-sdk ./scripts/build-local-apk.sh
```

The debug APK is generated at:

```text
app/build/outputs/apk/debug/app-debug.apk
```

## Install and verify with ADB

Enable Developer options and USB debugging on the phone, connect it, accept the computer's RSA prompt, then run:

```bash
adb devices -l
adb install -r app/build/outputs/apk/debug/app-debug.apk
adb shell am start -n com.prantopream.devicemonitor/.MainActivity
adb shell pidof com.prantopream.devicemonitor
```

Or run the checked install and launch workflow:

```bash
ADB=/path/to/adb ./scripts/install-and-smoke-test.sh
```

## Supported Android versions

- Minimum: Android 8.0 (API 26)
- Target: Android 16 (API 36)
- Forward compatibility: public APIs, runtime version guards, adaptive edge-to-edge layout, and graceful fallback for future Android releases. Android 20 cannot be certified before its SDK and behavior changes exist.
