package com.prantopream.devicemonitor;

import android.app.ActivityManager;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.FeatureInfo;
import android.content.pm.PackageManager;
import android.hardware.Sensor;
import android.hardware.SensorManager;
import android.net.ConnectivityManager;
import android.net.NetworkCapabilities;
import android.os.BatteryManager;
import android.os.Build;
import android.os.Debug;
import android.os.Environment;
import android.os.PowerManager;
import android.os.StatFs;
import android.os.SystemClock;
import android.util.DisplayMetrics;
import android.view.Display;
import android.view.WindowManager;

import java.io.BufferedReader;
import java.io.File;
import java.io.FileReader;
import java.io.IOException;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/** Collects best-effort device data without privileged or invasive permissions. */
public final class DeviceMonitor {
    private final Context context;
    private final BatteryManager batteryManager;
    private final ActivityManager activityManager;
    private final ConnectivityManager connectivityManager;
    private final SensorManager sensorManager;
    private final PowerManager powerManager;
    private final WindowManager windowManager;

    private long previousCpuTotal = -1L;
    private long previousCpuIdle = -1L;

    public DeviceMonitor(Context context) {
        this.context = context.getApplicationContext();
        batteryManager = (BatteryManager) context.getSystemService(Context.BATTERY_SERVICE);
        activityManager = (ActivityManager) context.getSystemService(Context.ACTIVITY_SERVICE);
        connectivityManager = (ConnectivityManager) context.getSystemService(Context.CONNECTIVITY_SERVICE);
        sensorManager = (SensorManager) context.getSystemService(Context.SENSOR_SERVICE);
        powerManager = (PowerManager) context.getSystemService(Context.POWER_SERVICE);
        windowManager = (WindowManager) context.getSystemService(Context.WINDOW_SERVICE);
    }

    public MonitorSnapshot capture() {
        MonitorSnapshot snapshot = new MonitorSnapshot();
        snapshot.capturedAtMillis = System.currentTimeMillis();
        captureDevice(snapshot);
        captureBattery(snapshot);
        captureMemoryAndStorage(snapshot);
        captureDisplay(snapshot);
        captureNetwork(snapshot);
        captureSensors(snapshot);
        captureThermal(snapshot);
        refineSafety(snapshot);
        return snapshot;
    }

    private static void refineSafety(MonitorSnapshot s) {
        if (!s.charging) return;
        String thermal = s.thermalStatus.toLowerCase(Locale.US);
        if (thermal.contains("severe") || thermal.contains("critical")
                || thermal.contains("emergency") || thermal.contains("shutdown")) {
            s.chargeSafety = "System thermal warning";
            s.chargeSafetyDetail = "Android reports " + s.thermalStatus
                    + ". Disconnect power, stop heavy workloads, and allow the phone to cool.";
            return;
        }
        if (!("Good".equals(s.batteryHealth) || "Unknown".equals(s.batteryHealth))) {
            s.chargeSafety = "Battery health warning";
            s.chargeSafetyDetail = "Android's battery health flag reports “" + s.batteryHealth
                    + "”. Pause charging and have the device or charger inspected if the warning persists.";
        }
    }

    private void captureDevice(MonitorSnapshot s) {
        s.manufacturer = clean(Build.MANUFACTURER);
        s.brand = clean(Build.BRAND);
        s.model = clean(Build.MODEL);
        s.deviceCode = clean(Build.DEVICE);
        s.product = clean(Build.PRODUCT);
        DeviceNameResolver.Result resolvedName = DeviceNameResolver.resolve();
        s.deviceName = resolvedName.name;
        s.deviceNameSource = resolvedName.source;
        s.androidVersion = clean(Build.VERSION.RELEASE);
        s.apiLevel = Build.VERSION.SDK_INT;
        s.buildId = clean(Build.DISPLAY);
        s.buildFingerprint = clean(Build.FINGERPRINT);
        s.securityPatch = clean(Build.VERSION.SECURITY_PATCH);
        s.kernel = clean(System.getProperty("os.version"));
        s.board = clean(Build.BOARD);
        s.hardware = clean(Build.HARDWARE);
        s.bootloader = clean(Build.BOOTLOADER);
        s.uptimeMillis = SystemClock.elapsedRealtime();
        s.architecture = Build.SUPPORTED_ABIS.length == 0
                ? clean(System.getProperty("os.arch"))
                : String.join(", ", Build.SUPPORTED_ABIS);
        s.cpuCores = Runtime.getRuntime().availableProcessors();

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            String socMaker = clean(Build.SOC_MANUFACTURER);
            String socModel = clean(Build.SOC_MODEL);
            s.soc = (socMaker + " " + socModel).trim();
        }
        if ("Unavailable".equals(s.soc) || s.soc.trim().isEmpty()) {
            s.soc = readCpuModel();
        }

        s.cpuCurrentMhz = readCpuFrequencyMhz("scaling_cur_freq", s.cpuCores);
        s.cpuMaxMhz = readCpuFrequencyMhz("cpuinfo_max_freq", s.cpuCores);
        s.perCoreFrequencySummary = readPerCoreFrequencies(s.cpuCores);
        s.cpuLoadPercent = readCpuLoad();
        if (activityManager != null && activityManager.getDeviceConfigurationInfo() != null) {
            s.openGlEsVersion = clean(activityManager.getDeviceConfigurationInfo().getGlEsVersion());
        }
        if (context.getPackageManager().getSystemAvailableFeatures() != null) {
            s.systemFeatureCount = context.getPackageManager().getSystemAvailableFeatures().length;
        }
        s.vulkanVersion = readVulkanVersion(context.getPackageManager());
        TemperatureReading cpuTemperature = readCpuTemperature();
        s.cpuTemperatureC = cpuTemperature.celsius;
        s.thermalSensorSource = cpuTemperature.source;
    }

    private void captureBattery(MonitorSnapshot s) {
        Intent battery = context.registerReceiver(null, new IntentFilter(Intent.ACTION_BATTERY_CHANGED));
        if (battery == null) {
            return;
        }

        int level = battery.getIntExtra(BatteryManager.EXTRA_LEVEL, -1);
        int scale = battery.getIntExtra(BatteryManager.EXTRA_SCALE, 100);
        s.batteryLevel = level >= 0 && scale > 0 ? Math.round(level * 100f / scale) : -1;

        int status = battery.getIntExtra(BatteryManager.EXTRA_STATUS, BatteryManager.BATTERY_STATUS_UNKNOWN);
        s.charging = status == BatteryManager.BATTERY_STATUS_CHARGING
                || status == BatteryManager.BATTERY_STATUS_FULL;
        s.batteryStatus = batteryStatus(status);
        s.batteryHealth = batteryHealth(battery.getIntExtra(
                BatteryManager.EXTRA_HEALTH, BatteryManager.BATTERY_HEALTH_UNKNOWN));
        s.chargeSource = chargeSource(battery.getIntExtra(BatteryManager.EXTRA_PLUGGED, 0));
        s.batteryTechnology = clean(battery.getStringExtra(BatteryManager.EXTRA_TECHNOLOGY));

        int temperatureTenths = battery.getIntExtra(BatteryManager.EXTRA_TEMPERATURE, Integer.MIN_VALUE);
        if (temperatureTenths != Integer.MIN_VALUE) {
            s.batteryTemperatureC = temperatureTenths / 10.0;
        }
        int voltageMv = battery.getIntExtra(BatteryManager.EXTRA_VOLTAGE, Integer.MIN_VALUE);
        if (voltageMv != Integer.MIN_VALUE) {
            s.batteryVoltageV = voltageMv / 1000.0;
        }

        int currentUa = getBatteryProperty(BatteryManager.BATTERY_PROPERTY_CURRENT_NOW);
        int averageUa = getBatteryProperty(BatteryManager.BATTERY_PROPERTY_CURRENT_AVERAGE);
        int counterUah = getBatteryProperty(BatteryManager.BATTERY_PROPERTY_CHARGE_COUNTER);
        s.batteryCurrentMa = normalizeCurrentMa(currentUa, s.charging);
        s.batteryAverageCurrentMa = normalizeCurrentMa(averageUa, s.charging);
        if (counterUah != Integer.MIN_VALUE) {
            s.chargeCounterMah = counterUah / 1000.0;
        }
        s.chargingPowerW = calculatePowerWatts(s.batteryVoltageV, s.batteryCurrentMa, s.charging);
        if (!s.charging && !Double.isNaN(s.batteryVoltageV) && !Double.isNaN(s.batteryCurrentMa)) {
            s.dischargingPowerW = s.batteryVoltageV * Math.abs(s.batteryCurrentMa) / 1000.0;
        }

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P && s.charging) {
            long remaining = batteryManager.computeChargeTimeRemaining();
            s.chargeTimeRemainingMillis = sanitizeChargeTimeRemaining(remaining);
        }
        if (Build.VERSION.SDK_INT >= 34) {
            s.cycleCount = battery.getIntExtra(BatteryManager.EXTRA_CYCLE_COUNT, -1);
            s.chargingStatus = battery.getIntExtra(BatteryManager.EXTRA_CHARGING_STATUS, -1);
        }
        if (Build.VERSION.SDK_INT >= 36) {
            s.capacityLevel = battery.getIntExtra(BatteryManager.EXTRA_CAPACITY_LEVEL,
                    BatteryManager.BATTERY_CAPACITY_LEVEL_UNKNOWN);
        }

        captureBatteryCapacity(s);

        ChargeAssessment assessment = assessCharge(
                s.charging,
                s.batteryTemperatureC,
                s.batteryVoltageV,
                s.chargingPowerW);
        s.chargeSafety = assessment.title;
        s.chargeSafetyDetail = assessment.detail;
    }

    private void captureBatteryCapacity(MonitorSnapshot s) {
        double full = readCapacityMah(
                "/sys/class/power_supply/battery/charge_full",
                "/sys/class/power_supply/battery/charge_full_uah");
        double design = readCapacityMah(
                "/sys/class/power_supply/battery/charge_full_design",
                "/sys/class/power_supply/battery/charge_full_design_uah");
        BatteryCapacityEstimator.Result capacity = BatteryCapacityEstimator.estimate(
                context, s.batteryLevel, s.chargeCounterMah, design, full);
        s.designCapacityMah = capacity.designMah;
        s.estimatedFullCapacityMah = capacity.fullMah;
        s.healthPercentage = capacity.healthPercent;
        s.healthEstimateSource = capacity.summary;
        s.designCapacitySource = capacity.designSource;
        s.fullCapacitySource = capacity.fullSource;
        s.capacitySampleCount = capacity.sampleCount;
    }

    private static double readCapacityMah(String... paths) {
        for (String path : paths) {
            try (BufferedReader reader = new BufferedReader(new FileReader(path))) {
                String raw = reader.readLine();
                if (raw == null) continue;
                double value = Double.parseDouble(raw.trim());
                if (value <= 0) continue;
                // Linux power_supply usually exposes microampere-hours; tolerate mAh nodes.
                return value > 100000 ? value / 1000.0 : value;
            } catch (IOException | NumberFormatException | SecurityException ignored) {
                // Continue through known OEM paths.
            }
        }
        return Double.NaN;
    }

    private int getBatteryProperty(int id) {
        if (batteryManager == null) {
            return Integer.MIN_VALUE;
        }
        int value = batteryManager.getIntProperty(id);
        return value == Integer.MIN_VALUE ? Integer.MIN_VALUE : value;
    }

    private void captureMemoryAndStorage(MonitorSnapshot s) {
        if (activityManager != null) {
            ActivityManager.MemoryInfo memoryInfo = new ActivityManager.MemoryInfo();
            activityManager.getMemoryInfo(memoryInfo);
            s.totalRamBytes = memoryInfo.totalMem;
            s.availableRamBytes = memoryInfo.availMem;

            Debug.MemoryInfo[] appMemory = activityManager.getProcessMemoryInfo(
                    new int[]{android.os.Process.myPid()});
            if (appMemory.length > 0) {
                s.appPssBytes = appMemory[0].getTotalPss() * 1024L;
            }
        }

        try {
            StatFs stat = new StatFs(Environment.getDataDirectory().getAbsolutePath());
            s.totalStorageBytes = stat.getTotalBytes();
            s.freeStorageBytes = stat.getAvailableBytes();
        } catch (RuntimeException ignored) {
            // Some managed profiles restrict storage inspection.
        }
    }

    @SuppressWarnings("deprecation")
    private void captureDisplay(MonitorSnapshot s) {
        if (windowManager == null) {
            return;
        }
        Display display = windowManager.getDefaultDisplay();
        DisplayMetrics metrics = new DisplayMetrics();
        display.getRealMetrics(metrics);
        s.displayWidthPx = metrics.widthPixels;
        s.displayHeightPx = metrics.heightPixels;
        s.densityDpi = metrics.densityDpi;
        s.refreshRateHz = display.getRefreshRate();
        s.wideColorGamut = display.isWideColorGamut();
        s.hdrTypeCount = display.getHdrCapabilities().getSupportedHdrTypes().length;
    }

    private void captureNetwork(MonitorSnapshot s) {
        if (connectivityManager == null) {
            return;
        }
        android.net.Network active = connectivityManager.getActiveNetwork();
        NetworkCapabilities caps = active == null
                ? null
                : connectivityManager.getNetworkCapabilities(active);
        if (caps == null) {
            return;
        }

        s.networkConnected = caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET);
        s.networkValidated = caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_VALIDATED);
        s.networkMetered = !caps.hasCapability(NetworkCapabilities.NET_CAPABILITY_NOT_METERED);
        s.downstreamKbps = caps.getLinkDownstreamBandwidthKbps();
        s.upstreamKbps = caps.getLinkUpstreamBandwidthKbps();

        List<String> transports = new ArrayList<>();
        if (caps.hasTransport(NetworkCapabilities.TRANSPORT_WIFI)) transports.add("Wi-Fi");
        if (caps.hasTransport(NetworkCapabilities.TRANSPORT_CELLULAR)) transports.add("Cellular");
        if (caps.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET)) transports.add("Ethernet");
        if (caps.hasTransport(NetworkCapabilities.TRANSPORT_VPN)) transports.add("VPN");
        if (caps.hasTransport(NetworkCapabilities.TRANSPORT_BLUETOOTH)) transports.add("Bluetooth");
        s.networkType = transports.isEmpty() ? "Connected" : String.join(" + ", transports);
    }

    private void captureSensors(MonitorSnapshot s) {
        if (sensorManager == null) {
            return;
        }
        List<Sensor> sensors = sensorManager.getSensorList(Sensor.TYPE_ALL);
        s.sensorCount = sensors.size();
        s.hasAccelerometer = sensorManager.getDefaultSensor(Sensor.TYPE_ACCELEROMETER) != null;
        s.hasGyroscope = sensorManager.getDefaultSensor(Sensor.TYPE_GYROSCOPE) != null;
        s.hasLightSensor = sensorManager.getDefaultSensor(Sensor.TYPE_LIGHT) != null;
        s.hasProximitySensor = sensorManager.getDefaultSensor(Sensor.TYPE_PROXIMITY) != null;

        int motion = 0;
        int environment = 0;
        int position = 0;
        for (Sensor sensor : sensors) {
            switch (sensor.getType()) {
                case Sensor.TYPE_ACCELEROMETER:
                case Sensor.TYPE_GYROSCOPE:
                case Sensor.TYPE_GRAVITY:
                case Sensor.TYPE_LINEAR_ACCELERATION:
                case Sensor.TYPE_ROTATION_VECTOR:
                    motion++;
                    break;
                case Sensor.TYPE_LIGHT:
                case Sensor.TYPE_PRESSURE:
                case Sensor.TYPE_RELATIVE_HUMIDITY:
                case Sensor.TYPE_AMBIENT_TEMPERATURE:
                    environment++;
                    break;
                case Sensor.TYPE_PROXIMITY:
                case Sensor.TYPE_MAGNETIC_FIELD:
                    position++;
                    break;
                default:
                    break;
            }
        }
        s.sensorSummary = motion + " motion • " + environment + " environment • "
                + position + " position";
    }

    private void captureThermal(MonitorSnapshot s) {
        if (powerManager == null || Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) {
            s.thermalStatus = "Not exposed by this Android version";
            return;
        }
        switch (powerManager.getCurrentThermalStatus()) {
            case PowerManager.THERMAL_STATUS_NONE:
                s.thermalStatus = "Nominal";
                break;
            case PowerManager.THERMAL_STATUS_LIGHT:
                s.thermalStatus = "Light throttling";
                break;
            case PowerManager.THERMAL_STATUS_MODERATE:
                s.thermalStatus = "Moderate throttling";
                break;
            case PowerManager.THERMAL_STATUS_SEVERE:
                s.thermalStatus = "Severe throttling";
                break;
            case PowerManager.THERMAL_STATUS_CRITICAL:
                s.thermalStatus = "Critical";
                break;
            case PowerManager.THERMAL_STATUS_EMERGENCY:
                s.thermalStatus = "Emergency";
                break;
            case PowerManager.THERMAL_STATUS_SHUTDOWN:
                s.thermalStatus = "Shutdown imminent";
                break;
            default:
                s.thermalStatus = "Unknown";
        }
    }

    private double readCpuLoad() {
        try (BufferedReader reader = new BufferedReader(new FileReader("/proc/stat"))) {
            String first = reader.readLine();
            if (first == null || !first.startsWith("cpu ")) return Double.NaN;
            String[] values = first.trim().split("\\s+");
            long total = 0L;
            for (int i = 1; i < values.length; i++) total += Long.parseLong(values[i]);
            long idle = Long.parseLong(values[4]);
            if (values.length > 5) idle += Long.parseLong(values[5]);

            double result = Double.NaN;
            if (previousCpuTotal >= 0L && total > previousCpuTotal) {
                long deltaTotal = total - previousCpuTotal;
                long deltaIdle = idle - previousCpuIdle;
                result = Math.max(0.0, Math.min(100.0,
                        (deltaTotal - deltaIdle) * 100.0 / deltaTotal));
            }
            previousCpuTotal = total;
            previousCpuIdle = idle;
            return result;
        } catch (IOException | NumberFormatException ignored) {
            return Double.NaN;
        }
    }

    private static double readCpuFrequencyMhz(String filename, int cores) {
        long totalKhz = 0L;
        int available = 0;
        for (int i = 0; i < Math.max(cores, 1); i++) {
            File file = new File("/sys/devices/system/cpu/cpu" + i + "/cpufreq/" + filename);
            try (BufferedReader reader = new BufferedReader(new FileReader(file))) {
                String value = reader.readLine();
                if (value != null) {
                    totalKhz += Long.parseLong(value.trim());
                    available++;
                }
            } catch (IOException | NumberFormatException ignored) {
                // OEM kernels may hide individual frequency nodes.
            }
        }
        return available == 0 ? Double.NaN : totalKhz / available / 1000.0;
    }

    private static String readPerCoreFrequencies(int cores) {
        StringBuilder summary = new StringBuilder();
        for (int i = 0; i < Math.max(cores, 1); i++) {
            double current = readSingleCpuFrequencyMhz(i, "scaling_cur_freq");
            double maximum = readSingleCpuFrequencyMhz(i, "cpuinfo_max_freq");
            if (Double.isNaN(current) && Double.isNaN(maximum)) continue;
            if (summary.length() > 0) summary.append('\n');
            summary.append('C').append(i).append("  ");
            summary.append(Double.isNaN(current) ? "—" : String.format(Locale.US, "%.0f", current));
            summary.append(" / ");
            summary.append(Double.isNaN(maximum) ? "—" : String.format(Locale.US, "%.0f", maximum));
            summary.append(" MHz");
        }
        return summary.length() == 0 ? "Not exposed by the OEM kernel" : summary.toString();
    }

    private static double readSingleCpuFrequencyMhz(int core, String filename) {
        File file = new File("/sys/devices/system/cpu/cpu" + core + "/cpufreq/" + filename);
        try (BufferedReader reader = new BufferedReader(new FileReader(file))) {
            String value = reader.readLine();
            return value == null ? Double.NaN : Long.parseLong(value.trim()) / 1000.0;
        } catch (IOException | NumberFormatException | SecurityException ignored) {
            return Double.NaN;
        }
    }

    private static String readVulkanVersion(PackageManager packages) {
        FeatureInfo[] features = packages.getSystemAvailableFeatures();
        if (features == null) return "Not reported";
        for (FeatureInfo feature : features) {
            if (!PackageManager.FEATURE_VULKAN_HARDWARE_VERSION.equals(feature.name)
                    || feature.version == 0) continue;
            int version = feature.version;
            int major = version >>> 22;
            int minor = (version >>> 12) & 0x3ff;
            int patch = version & 0xfff;
            return major + "." + minor + "." + patch;
        }
        return "Not reported";
    }

    private static TemperatureReading readCpuTemperature() {
        String[] paths = {
                "/sys/devices/system/cpu/cpu0/cpufreq/cpu_temp",
                "/sys/class/thermal/thermal_zone0/temp",
                "/sys/devices/virtual/thermal/thermal_zone0/temp",
                "/sys/class/thermal/thermal_zone1/temp",
                "/sys/devices/virtual/thermal/thermal_zone1/temp",
                "/sys/class/thermal/thermal_zone2/temp",
                "/sys/class/thermal/thermal_zone3/temp",
                "/sys/class/thermal/thermal_zone4/temp",
                "/sys/class/hwmon/hwmon0/temp1_input"
        };
        for (String path : paths) {
            try (BufferedReader reader = new BufferedReader(new FileReader(path))) {
                String raw = reader.readLine();
                if (raw == null) continue;
                double value = Double.parseDouble(raw.trim());
                if (Math.abs(value) > 250.0) value /= 1000.0;
                if (value >= -50.0 && value <= 250.0) {
                    return new TemperatureReading(value, new File(path).getName());
                }
            } catch (IOException | NumberFormatException | SecurityException ignored) {
                // Continue through common OEM thermal paths.
            }
        }
        return new TemperatureReading(Double.NaN, "Not exposed by the OEM kernel");
    }

    private static String readCpuModel() {
        try (BufferedReader reader = new BufferedReader(new FileReader("/proc/cpuinfo"))) {
            String line;
            while ((line = reader.readLine()) != null) {
                String lower = line.toLowerCase(Locale.US);
                if (lower.startsWith("hardware") || lower.startsWith("model name")) {
                    int separator = line.indexOf(':');
                    if (separator >= 0) return clean(line.substring(separator + 1));
                }
            }
        } catch (IOException ignored) {
            // Fall through to platform identifier.
        }
        return clean(Build.HARDWARE);
    }

    static double normalizeCurrentMa(int microAmps, boolean charging) {
        if (microAmps == Integer.MIN_VALUE) return Double.NaN;
        double magnitude = Math.abs(microAmps / 1000.0);
        return charging ? magnitude : -magnitude;
    }

    static double calculatePowerWatts(double voltage, double currentMa, boolean charging) {
        if (!charging || Double.isNaN(voltage) || Double.isNaN(currentMa)) return Double.NaN;
        return voltage * Math.abs(currentMa) / 1000.0;
    }

    static long sanitizeChargeTimeRemaining(long millis) {
        long oneDayMillis = 24L * 60L * 60L * 1000L;
        return millis > 0L && millis <= oneDayMillis ? millis : -1L;
    }

    static ChargeAssessment assessCharge(
            boolean charging, double temperatureC, double voltageV, double powerW) {
        if (!charging) {
            return new ChargeAssessment("On battery power",
                    "No external power source is currently reported by Android.");
        }
        if ((!Double.isNaN(temperatureC) && (temperatureC >= 45.0 || temperatureC <= 0.0))
                || (!Double.isNaN(voltageV) && voltageV >= 4.55)) {
            return new ChargeAssessment("High thermal risk",
                    "Battery temperature or pack voltage is outside the conservative safe band. Pause charging and let the device normalize.");
        }
        if ((!Double.isNaN(temperatureC) && temperatureC >= 40.0)
                || (!Double.isNaN(powerW) && powerW >= 80.0)) {
            return new ChargeAssessment("Warm — monitor closely",
                    "Charging is active with elevated heat or power. Keep the phone ventilated.");
        }
        return new ChargeAssessment("Device signals look normal",
                "Temperature, voltage, Android health flag, and current trend show no obvious warning. This is not electrical certification: cable quality, USB-PD negotiation, and voltage ripple are not exposed to normal apps.");
    }

    static String formatBytes(long bytes) {
        if (bytes <= 0L) return "Unavailable";
        String[] units = {"B", "KB", "MB", "GB", "TB"};
        double value = bytes;
        int unit = 0;
        while (value >= 1024.0 && unit < units.length - 1) {
            value /= 1024.0;
            unit++;
        }
        String pattern = value >= 100 || unit == 0 ? "%.0f %s" : "%.1f %s";
        return String.format(Locale.US, pattern, value, units[unit]);
    }

    static String formatNumber(double value, String pattern) {
        return Double.isNaN(value) || Double.isInfinite(value)
                ? "Unavailable"
                : String.format(Locale.US, pattern, value);
    }

    static String formatSignedNumber(double value, String pattern) {
        if (Double.isNaN(value) || Double.isInfinite(value)) return "Unavailable";
        String formatted = String.format(Locale.US, pattern, Math.abs(value));
        return value > 0 ? "+" + formatted : value < 0 ? "−" + formatted : formatted;
    }

    private static String clean(String value) {
        if (value == null || value.trim().isEmpty() || "unknown".equalsIgnoreCase(value.trim())) {
            return "Unavailable";
        }
        return value.trim();
    }

    private static String titleCase(String value) {
        if (value == null || value.isEmpty() || "Unavailable".equals(value)) return "";
        if (value.length() == 1) return value.toUpperCase(Locale.US);
        return value.substring(0, 1).toUpperCase(Locale.US) + value.substring(1);
    }

    private static String batteryStatus(int status) {
        switch (status) {
            case BatteryManager.BATTERY_STATUS_CHARGING: return "Charging";
            case BatteryManager.BATTERY_STATUS_DISCHARGING: return "Discharging";
            case BatteryManager.BATTERY_STATUS_FULL: return "Full";
            case BatteryManager.BATTERY_STATUS_NOT_CHARGING: return "Plugged in, not charging";
            default: return "Unknown";
        }
    }

    private static String batteryHealth(int health) {
        switch (health) {
            case BatteryManager.BATTERY_HEALTH_GOOD: return "Good";
            case BatteryManager.BATTERY_HEALTH_OVERHEAT: return "Overheating";
            case BatteryManager.BATTERY_HEALTH_DEAD: return "Dead";
            case BatteryManager.BATTERY_HEALTH_OVER_VOLTAGE: return "Over voltage";
            case BatteryManager.BATTERY_HEALTH_UNSPECIFIED_FAILURE: return "Failure reported";
            case BatteryManager.BATTERY_HEALTH_COLD: return "Too cold";
            default: return "Unknown";
        }
    }

    private static String chargeSource(int plugged) {
        switch (plugged) {
            case BatteryManager.BATTERY_PLUGGED_AC: return "AC adapter";
            case BatteryManager.BATTERY_PLUGGED_USB: return "USB";
            case BatteryManager.BATTERY_PLUGGED_WIRELESS: return "Wireless";
            default:
                if (Build.VERSION.SDK_INT >= 33 && plugged == BatteryManager.BATTERY_PLUGGED_DOCK) {
                    return "Dock";
                }
                return plugged == 0 ? "Not connected" : "External power";
        }
    }

    static final class ChargeAssessment {
        final String title;
        final String detail;

        ChargeAssessment(String title, String detail) {
            this.title = title;
            this.detail = detail;
        }
    }

    private static final class TemperatureReading {
        final double celsius;
        final String source;

        TemperatureReading(double celsius, String source) {
            this.celsius = celsius;
            this.source = source;
        }
    }
}
