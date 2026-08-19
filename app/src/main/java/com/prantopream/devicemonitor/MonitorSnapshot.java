package com.prantopream.devicemonitor;

import java.util.Locale;

/** A point-in-time view of telemetry exposed by public Android APIs. */
public final class MonitorSnapshot {
    public long capturedAtMillis;

    public String deviceName = "Unavailable";
    public String deviceNameSource = "Unavailable";
    public String manufacturer = "Unavailable";
    public String brand = "Unavailable";
    public String model = "Unavailable";
    public String deviceCode = "Unavailable";
    public String product = "Unavailable";
    public String androidVersion = "Unavailable";
    public int apiLevel;
    public String buildId = "Unavailable";
    public String buildFingerprint = "Unavailable";
    public String securityPatch = "Unavailable";
    public String kernel = "Unavailable";
    public String board = "Unavailable";
    public String hardware = "Unavailable";
    public String bootloader = "Unavailable";
    public String soc = "Unavailable";
    public String architecture = "Unavailable";
    public int cpuCores;
    public double cpuCurrentMhz = Double.NaN;
    public double cpuMaxMhz = Double.NaN;
    public double cpuLoadPercent = Double.NaN;
    public long uptimeMillis;
    public String openGlEsVersion = "Unavailable";
    public String vulkanVersion = "Unavailable";
    public String perCoreFrequencySummary = "Unavailable";
    public double cpuTemperatureC = Double.NaN;
    public String thermalSensorSource = "Not exposed by the OEM kernel";
    public int systemFeatureCount;

    public long totalRamBytes;
    public long availableRamBytes;
    public long appPssBytes;
    public long totalStorageBytes;
    public long freeStorageBytes;

    public int displayWidthPx;
    public int displayHeightPx;
    public int densityDpi;
    public float refreshRateHz;
    public boolean wideColorGamut;
    public int hdrTypeCount;

    public int batteryLevel = -1;
    public boolean charging;
    public String batteryStatus = "Unavailable";
    public String batteryHealth = "Unavailable";
    public String chargeSource = "Unavailable";
    public String batteryTechnology = "Unavailable";
    public double batteryTemperatureC = Double.NaN;
    public double batteryVoltageV = Double.NaN;
    public double batteryCurrentMa = Double.NaN;
    public double batteryAverageCurrentMa = Double.NaN;
    public double chargingPowerW = Double.NaN;
    public double dischargingPowerW = Double.NaN;
    public double chargeCounterMah = Double.NaN;
    public double designCapacityMah = Double.NaN;
    public double estimatedFullCapacityMah = Double.NaN;
    public double healthPercentage = Double.NaN;
    public String healthEstimateSource = "Not exposed by this device";
    public String designCapacitySource = "Not exposed by this device";
    public String fullCapacitySource = "Not exposed by this device";
    public int capacitySampleCount;
    public long chargeTimeRemainingMillis = -1L;
    public int cycleCount = -1;
    public int chargingStatus = -1;
    public int capacityLevel = -1;
    public String chargeSafety = "Unavailable";
    public String chargeSafetyDetail = "Waiting for battery telemetry.";

    public String thermalStatus = "Unavailable";
    public String networkType = "Offline";
    public boolean networkConnected;
    public boolean networkValidated;
    public boolean networkMetered;
    public int downstreamKbps;
    public int upstreamKbps;

    public int sensorCount;
    public boolean hasAccelerometer;
    public boolean hasGyroscope;
    public boolean hasLightSensor;
    public boolean hasProximitySensor;
    public String sensorSummary = "No sensors reported";

    public String toReport() {
        return String.format(Locale.US,
                "VoltMatrix Device Report\n" +
                        "Captured: %1$tF %1$tT\n\n" +
                        "DEVICE\n%2$s\nAndroid %3$s (API %4$d)\nBuild %5$s\nPatch %6$s\nSoC %7$s\nABI %8$s\n\n" +
                        "BATTERY\nLevel %9$d%%\nStatus %10$s\nSource %11$s\nHealth %12$s\nTemperature %13$s\n" +
                        "Voltage %14$s\nCurrent %15$s\nPower %16$s\nSafety %17$s\n\n" +
                        "SYSTEM\nCPU %18$d cores, %19$s load\nRAM %20$s free of %21$s\nStorage %22$s free of %23$s\n" +
                        "Display %24$d × %25$d px @ %26$.1f Hz\nThermal %27$s\nNetwork %28$s\nSensors %29$d",
                capturedAtMillis,
                deviceName,
                androidVersion,
                apiLevel,
                buildId,
                securityPatch,
                soc,
                architecture,
                batteryLevel,
                batteryStatus,
                chargeSource,
                batteryHealth,
                DeviceMonitor.formatNumber(batteryTemperatureC, "%.1f °C"),
                DeviceMonitor.formatNumber(batteryVoltageV, "%.3f V"),
                DeviceMonitor.formatSignedNumber(batteryCurrentMa, "%.0f mA"),
                DeviceMonitor.formatNumber(chargingPowerW, "%.2f W"),
                chargeSafety,
                cpuCores,
                DeviceMonitor.formatNumber(cpuLoadPercent, "%.0f%%"),
                DeviceMonitor.formatBytes(availableRamBytes),
                DeviceMonitor.formatBytes(totalRamBytes),
                DeviceMonitor.formatBytes(freeStorageBytes),
                DeviceMonitor.formatBytes(totalStorageBytes),
                displayWidthPx,
                displayHeightPx,
                refreshRateHz,
                thermalStatus,
                networkType,
                sensorCount);
    }
}
