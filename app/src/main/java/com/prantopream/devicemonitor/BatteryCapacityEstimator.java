package com.prantopream.devicemonitor;

import android.annotation.SuppressLint;
import android.content.Context;
import android.content.SharedPreferences;

import java.lang.reflect.Constructor;
import java.lang.reflect.Method;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Locale;

/** Combines OEM design capacity with conservative, locally learned full-capacity samples. */
final class BatteryCapacityEstimator {
    private static final String PREFS = "voltmatrix_capacity_v3";
    private static final String KEY_SAMPLES = "full_capacity_samples";
    private static final String KEY_LAST_SAMPLE_TIME = "last_sample_time";
    private static final String KEY_LAST_SAMPLE_LEVEL = "last_sample_level";
    private static final int MAX_SAMPLES = 24;
    private static final long MIN_SAMPLE_GAP = 10L * 60L * 1000L;

    static final class Result {
        double designMah = Double.NaN;
        double fullMah = Double.NaN;
        double healthPercent = Double.NaN;
        String designSource = "Not exposed by this firmware";
        String fullSource = "Waiting for a usable charge-counter sample";
        String summary = "Capacity health cannot be estimated yet";
        int sampleCount;
    }

    private BatteryCapacityEstimator() {}

    static Result estimate(Context context, int batteryLevel, double remainingChargeMah,
                           double sysfsDesignMah, double sysfsFullMah) {
        Result result = new Result();

        if (plausibleCapacity(sysfsDesignMah)) {
            result.designMah = sysfsDesignMah;
            result.designSource = "OEM fuel-gauge design value";
        } else {
            double powerProfile = readPowerProfileCapacity(context);
            if (plausibleCapacity(powerProfile)) {
                result.designMah = powerProfile;
                result.designSource = "Android PowerProfile (OEM design value)";
            } else {
                double resource = readFrameworkCapacityResource(context);
                if (plausibleCapacity(resource)) {
                    result.designMah = resource;
                    result.designSource = "Android framework design-capacity resource";
                }
            }
        }

        List<Double> samples = readSamples(context);
        double instantaneous = estimateFullFromLevel(remainingChargeMah, batteryLevel);
        SharedPreferences capacityPrefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        long now = System.currentTimeMillis();
        long lastSampleTime = capacityPrefs.getLong(KEY_LAST_SAMPLE_TIME, 0L);
        int lastSampleLevel = capacityPrefs.getInt(KEY_LAST_SAMPLE_LEVEL, -1);
        boolean sampleDue = samples.isEmpty() || batteryLevel != lastSampleLevel
                || now - lastSampleTime >= MIN_SAMPLE_GAP;
        if (sampleDue && plausibleFullSample(instantaneous, result.designMah, batteryLevel)) {
            samples.add(instantaneous);
            while (samples.size() > MAX_SAMPLES) samples.remove(0);
            writeSamples(context, samples, now, batteryLevel);
        }

        if (plausibleCapacity(sysfsFullMah)) {
            result.fullMah = sysfsFullMah;
            result.fullSource = "OEM fuel-gauge learned full value";
        } else if (!samples.isEmpty()) {
            result.fullMah = median(samples);
            result.fullSource = String.format(Locale.US,
                    "Charge counter ÷ level • median of %d local sample%s",
                    samples.size(), samples.size() == 1 ? "" : "s");
        } else if (plausibleCapacity(instantaneous)) {
            result.fullMah = instantaneous;
            result.fullSource = "Charge counter ÷ level • early estimate";
        }
        result.sampleCount = samples.size();

        if (plausibleCapacity(result.designMah) && plausibleCapacity(result.fullMah)) {
            double health = result.fullMah * 100.0 / result.designMah;
            if (health >= 40.0 && health <= 120.0) {
                result.healthPercent = health;
                result.summary = result.designSource + " • " + result.fullSource
                        + " • estimate, not a laboratory diagnostic";
            } else {
                result.summary = "Capacity sources disagree; health percentage withheld";
            }
        } else if (plausibleCapacity(result.fullMah)) {
            result.summary = result.fullSource + " • design capacity unavailable";
        }
        return result;
    }

    static double estimateFullFromLevel(double remainingChargeMah, int level) {
        if (!plausibleCapacity(remainingChargeMah) || level < 5 || level > 100) {
            return Double.NaN;
        }
        return remainingChargeMah * 100.0 / level;
    }

    @SuppressLint("PrivateApi")
    private static double readPowerProfileCapacity(Context context) {
        try {
            Class<?> profileClass = Class.forName("com.android.internal.os.PowerProfile");
            Constructor<?> constructor = profileClass.getConstructor(Context.class);
            Object profile = constructor.newInstance(context.getApplicationContext());
            Method averagePower = profileClass.getMethod("getAveragePower", String.class);
            Object value = averagePower.invoke(profile, "battery.capacity");
            return value instanceof Number ? ((Number) value).doubleValue() : Double.NaN;
        } catch (ReflectiveOperationException | RuntimeException ignored) {
            return Double.NaN;
        }
    }

    @SuppressLint("DiscouragedApi")
    private static double readFrameworkCapacityResource(Context context) {
        int resource = context.getResources().getIdentifier(
                "config_batteryCapacity", "integer", "android");
        if (resource == 0) return Double.NaN;
        try {
            return context.getResources().getInteger(resource);
        } catch (RuntimeException ignored) {
            return Double.NaN;
        }
    }

    private static boolean plausibleFullSample(double value, double design, int level) {
        if (!plausibleCapacity(value) || level < 15 || level > 100) return false;
        if (!plausibleCapacity(design)) return true;
        double ratio = value / design;
        return ratio >= 0.45 && ratio <= 1.20;
    }

    private static boolean plausibleCapacity(double value) {
        return Double.isFinite(value) && value >= 300.0 && value <= 30_000.0;
    }

    private static double median(List<Double> values) {
        List<Double> sorted = new ArrayList<>(values);
        Collections.sort(sorted);
        int middle = sorted.size() / 2;
        return sorted.size() % 2 == 1
                ? sorted.get(middle)
                : (sorted.get(middle - 1) + sorted.get(middle)) / 2.0;
    }

    private static List<Double> readSamples(Context context) {
        SharedPreferences prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        String stored = prefs.getString(KEY_SAMPLES, "");
        List<Double> result = new ArrayList<>();
        if (stored == null || stored.isEmpty()) return result;
        for (String raw : stored.split(",")) {
            try {
                double value = Double.parseDouble(raw);
                if (plausibleCapacity(value)) result.add(value);
            } catch (NumberFormatException ignored) {
                // Preserve the remaining valid samples.
            }
        }
        return result;
    }

    private static void writeSamples(Context context, List<Double> samples,
                                     long sampleTime, int batteryLevel) {
        StringBuilder stored = new StringBuilder();
        for (double sample : samples) {
            if (stored.length() > 0) stored.append(',');
            stored.append(String.format(Locale.US, "%.2f", sample));
        }
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
                .edit()
                .putString(KEY_SAMPLES, stored.toString())
                .putLong(KEY_LAST_SAMPLE_TIME, sampleTime)
                .putInt(KEY_LAST_SAMPLE_LEVEL, batteryLevel)
                .apply();
    }
}
