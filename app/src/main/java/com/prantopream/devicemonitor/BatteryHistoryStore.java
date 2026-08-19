package com.prantopream.devicemonitor;

import android.content.Context;
import android.content.SharedPreferences;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Locale;

/** Persists compact, private battery samples and derives trend-based usage estimates. */
public final class BatteryHistoryStore {
    private static final String PREFS = "voltmatrix_battery_history_v2";
    private static final String KEY_SAMPLES = "samples";
    private static final String KEY_LAST_CHARGING = "last_charging";
    private static final String KEY_HAS_STATE = "has_state";
    private static final String KEY_UNPLUG_TIME = "unplug_time";
    private static final String KEY_UNPLUG_LEVEL = "unplug_level";
    private static final String KEY_UNPLUG_END_TIME = "unplug_end_time";
    private static final String KEY_UNPLUG_END_LEVEL = "unplug_end_level";
    private static final String KEY_SESSION_ACTIVE = "unplug_session_active";
    private static final String KEY_SESSION_OBSERVED = "unplug_session_observed";
    private static final String KEY_SESSION_SCHEMA = "unplug_session_schema";
    private static final String KEY_FULL_TIME = "full_time";
    private static final String KEY_LAST_FULL_STATE = "last_full_state";
    private static final int SESSION_SCHEMA = 3;
    private static final long MIN_SAMPLE_GAP = 60_000L;
    private static final long KEEP_DURATION = 7L * 24L * 60L * 60L * 1000L;
    private static final int MAX_SAMPLES = 720;

    public static final class Sample {
        public final long time;
        public final int level;
        public final boolean charging;
        public final double currentMa;
        public final double temperatureC;

        Sample(long time, int level, boolean charging, double currentMa, double temperatureC) {
            this.time = time;
            this.level = level;
            this.charging = charging;
            this.currentMa = currentMa;
            this.temperatureC = temperatureC;
        }
    }

    public static final class Insights {
        public long lastUnplugTime;
        public long unplugEndTime;
        public long lastFullTime;
        public boolean unplugSessionActive;
        public boolean unplugSessionObserved;
        public int unplugStartLevel = -1;
        public int unplugEndLevel = -1;
        public int drainSinceUnplug = -1;
        public int drainSinceFull = -1;
        public int drain24Hours = -1;
        public double dischargeRatePercentPerHour = Double.NaN;
        public long remainingMillis = -1L;
        public String remainingConfidence = "Waiting for enough discharge history";
        public int sampleCount;

        public long unplugWindowEnd(long now) {
            return unplugSessionActive || unplugEndTime <= 0L ? now : unplugEndTime;
        }
    }

    private BatteryHistoryStore() {}

    public static synchronized void record(Context context, MonitorSnapshot snapshot, boolean force) {
        if (snapshot == null || snapshot.batteryLevel < 0) return;
        SharedPreferences preferences = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        List<Sample> samples = readSamples(preferences);
        Sample previous = samples.isEmpty() ? null : samples.get(samples.size() - 1);
        long now = snapshot.capturedAtMillis > 0 ? snapshot.capturedAtMillis : System.currentTimeMillis();

        boolean hasState = preferences.getBoolean(KEY_HAS_STATE, false);
        boolean lastCharging = preferences.getBoolean(KEY_LAST_CHARGING, snapshot.charging);
        long unplugTime = preferences.getLong(KEY_UNPLUG_TIME, 0L);
        int unplugLevel = preferences.getInt(KEY_UNPLUG_LEVEL, -1);
        long unplugEndTime = preferences.getLong(KEY_UNPLUG_END_TIME, 0L);
        int unplugEndLevel = preferences.getInt(KEY_UNPLUG_END_LEVEL, -1);
        boolean sessionActive = preferences.getBoolean(KEY_SESSION_ACTIVE, false);
        boolean sessionObserved = preferences.getBoolean(KEY_SESSION_OBSERVED, false);

        if (preferences.getInt(KEY_SESSION_SCHEMA, 0) < SESSION_SCHEMA) {
            if (!snapshot.charging) {
                sessionActive = true;
                sessionObserved = true;
                if (unplugTime <= 0L || unplugTime > now) {
                    unplugTime = now;
                    unplugLevel = snapshot.batteryLevel;
                }
                unplugEndTime = 0L;
                unplugEndLevel = -1;
            } else if (unplugTime > 0L) {
                Sample inferredEnd = firstChargingSampleAfter(samples, unplugTime);
                unplugEndTime = inferredEnd == null ? now : inferredEnd.time;
                unplugEndLevel = inferredEnd == null ? snapshot.batteryLevel : inferredEnd.level;
                sessionActive = false;
                sessionObserved = true;
            }
            // Migration establishes the current state; do not treat it as a fresh transition.
            lastCharging = snapshot.charging;
        }

        SharedPreferences.Editor editor = preferences.edit();
        if (!hasState) {
            if (!snapshot.charging) {
                unplugTime = now;
                unplugLevel = snapshot.batteryLevel;
                unplugEndTime = 0L;
                unplugEndLevel = -1;
                sessionActive = true;
                sessionObserved = true;
            }
        } else if (lastCharging && !snapshot.charging) {
            unplugTime = now;
            unplugLevel = snapshot.batteryLevel;
            unplugEndTime = 0L;
            unplugEndLevel = -1;
            sessionActive = true;
            sessionObserved = false;
        } else if (!lastCharging && snapshot.charging) {
            unplugEndTime = now;
            unplugEndLevel = snapshot.batteryLevel;
            sessionActive = false;
        } else if (snapshot.charging && sessionActive) {
            // Repair a missed power-connected broadcast at the first subsequent sample.
            unplugEndTime = now;
            unplugEndLevel = snapshot.batteryLevel;
            sessionActive = false;
            sessionObserved = true;
        } else if (!snapshot.charging && !sessionActive) {
            // Repair a missed power-disconnected broadcast without inventing an earlier timestamp.
            unplugTime = now;
            unplugLevel = snapshot.batteryLevel;
            unplugEndTime = 0L;
            unplugEndLevel = -1;
            sessionActive = true;
            sessionObserved = true;
        }

        boolean fullNow = snapshot.batteryLevel >= 100
                || "Full".equalsIgnoreCase(snapshot.batteryStatus);
        boolean fullBefore = preferences.getBoolean(KEY_LAST_FULL_STATE, false);
        if (fullNow && !fullBefore) {
            editor.putLong(KEY_FULL_TIME, now);
        }
        editor.putBoolean(KEY_HAS_STATE, true)
                .putBoolean(KEY_LAST_CHARGING, snapshot.charging)
                .putBoolean(KEY_LAST_FULL_STATE, fullNow)
                .putInt(KEY_SESSION_SCHEMA, SESSION_SCHEMA)
                .putLong(KEY_UNPLUG_TIME, unplugTime)
                .putInt(KEY_UNPLUG_LEVEL, unplugLevel)
                .putLong(KEY_UNPLUG_END_TIME, unplugEndTime)
                .putInt(KEY_UNPLUG_END_LEVEL, unplugEndLevel)
                .putBoolean(KEY_SESSION_ACTIVE, sessionActive)
                .putBoolean(KEY_SESSION_OBSERVED, sessionObserved);

        boolean stateChanged = previous != null && previous.charging != snapshot.charging;
        if (force || previous == null || stateChanged || now - previous.time >= MIN_SAMPLE_GAP) {
            samples.add(new Sample(now, snapshot.batteryLevel, snapshot.charging,
                    snapshot.batteryCurrentMa, snapshot.batteryTemperatureC));
            trim(samples, now);
            editor.putString(KEY_SAMPLES, serialize(samples));
        }
        editor.apply();
    }

    public static synchronized Insights analyze(Context context, MonitorSnapshot snapshot) {
        SharedPreferences preferences = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        List<Sample> samples = readSamples(preferences);
        Insights result = new Insights();
        result.sampleCount = samples.size();
        result.lastUnplugTime = preferences.getLong(KEY_UNPLUG_TIME, 0L);
        result.unplugEndTime = preferences.getLong(KEY_UNPLUG_END_TIME, 0L);
        result.lastFullTime = preferences.getLong(KEY_FULL_TIME, 0L);
        result.unplugSessionActive = preferences.getBoolean(KEY_SESSION_ACTIVE, false);
        result.unplugSessionObserved = preferences.getBoolean(KEY_SESSION_OBSERVED, false);
        result.unplugStartLevel = preferences.getInt(KEY_UNPLUG_LEVEL, -1);
        result.unplugEndLevel = preferences.getInt(KEY_UNPLUG_END_LEVEL, -1);
        long now = snapshot == null || snapshot.capturedAtMillis <= 0
                ? System.currentTimeMillis() : snapshot.capturedAtMillis;
        int currentLevel = snapshot == null ? -1 : snapshot.batteryLevel;

        if (currentLevel >= 0) {
            long unplugWindowEnd = result.unplugWindowEnd(now);
            int sessionEndLevel = result.unplugSessionActive
                    ? currentLevel : result.unplugEndLevel;
            if (result.unplugStartLevel >= 0 && sessionEndLevel >= 0
                    && result.lastUnplugTime > 0 && unplugWindowEnd >= result.lastUnplugTime) {
                result.drainSinceUnplug = drainBetween(samples, result.lastUnplugTime,
                        unplugWindowEnd, result.unplugStartLevel, sessionEndLevel);
            }
            if (result.lastFullTime > 0) {
                result.drainSinceFull = drainBetween(samples, result.lastFullTime, now, 100, currentLevel);
            }
            result.drain24Hours = drainBetween(samples, now - 24L * 60L * 60L * 1000L,
                    now, -1, currentLevel);
        }

        long trendStart = result.unplugSessionActive
                ? Math.max(now - 6L * 60L * 60L * 1000L, result.lastUnplugTime)
                : now - 6L * 60L * 60L * 1000L;
        Trend trend = dischargeTrend(samples, trendStart, now);
        result.dischargeRatePercentPerHour = trend.percentPerHour;
        if (snapshot != null && !snapshot.charging && snapshot.batteryLevel > 0) {
            double averageCurrent = Math.abs(snapshot.batteryAverageCurrentMa);
            if (!Double.isFinite(averageCurrent) || averageCurrent < 30) {
                averageCurrent = Math.abs(snapshot.batteryCurrentMa);
            }
            if (!Double.isNaN(snapshot.chargeCounterMah) && averageCurrent >= 30) {
                double hours = snapshot.chargeCounterMah / averageCurrent;
                if (hours > 0 && hours <= 240) {
                    result.remainingMillis = (long) (hours * 60L * 60L * 1000L);
                    result.remainingConfidence = "Current/charge-counter estimate • changes with workload";
                }
            }
            if (result.remainingMillis < 0 && trend.percentPerHour >= 0.15) {
                double hours = snapshot.batteryLevel / trend.percentPerHour;
                if (hours > 0 && hours <= 240) {
                    result.remainingMillis = (long) (hours * 60L * 60L * 1000L);
                    result.remainingConfidence = trend.points >= 4
                            ? "Recent discharge trend • medium confidence"
                            : "Early discharge trend • low confidence";
                }
            }
        }
        return result;
    }

    public static synchronized List<Sample> samples(Context context) {
        return Collections.unmodifiableList(readSamples(
                context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)));
    }

    private static Sample firstChargingSampleAfter(List<Sample> samples, long start) {
        boolean sawDischarging = false;
        for (Sample sample : samples) {
            if (sample.time < start) continue;
            if (!sample.charging) sawDischarging = true;
            else if (sawDischarging) return sample;
        }
        return null;
    }

    private static int drainBetween(List<Sample> samples, long start, long end,
                                    int fallbackStartLevel, int currentLevel) {
        int first = fallbackStartLevel;
        int drain = 0;
        int previous = -1;
        boolean found = false;
        for (Sample sample : samples) {
            if (sample.time < start || sample.time > end) continue;
            if (!found) {
                found = true;
                if (first < 0) first = sample.level;
                previous = sample.level;
                continue;
            }
            if (!sample.charging && previous > sample.level) drain += previous - sample.level;
            previous = sample.level;
        }
        if (drain == 0 && first >= 0 && currentLevel >= 0 && first >= currentLevel) {
            drain = first - currentLevel;
        }
        return found || first >= 0 ? Math.max(0, drain) : -1;
    }

    private static Trend dischargeTrend(List<Sample> samples, long start, long end) {
        Sample first = null;
        Sample last = null;
        int points = 0;
        int drain = 0;
        int previous = -1;
        for (Sample sample : samples) {
            if (sample.time < start || sample.time > end || sample.charging) continue;
            if (first == null) first = sample;
            if (previous >= 0 && previous > sample.level) drain += previous - sample.level;
            previous = sample.level;
            last = sample;
            points++;
        }
        if (first == null || last == null || last.time <= first.time || drain <= 0) {
            return new Trend(Double.NaN, points);
        }
        double hours = (last.time - first.time) / 3_600_000.0;
        return new Trend(drain / hours, points);
    }

    private static void trim(List<Sample> samples, long now) {
        long cutoff = now - KEEP_DURATION;
        while (!samples.isEmpty() && (samples.get(0).time < cutoff || samples.size() > MAX_SAMPLES)) {
            samples.remove(0);
        }
    }

    private static String serialize(List<Sample> samples) {
        StringBuilder output = new StringBuilder();
        for (Sample sample : samples) {
            if (output.length() > 0) output.append(';');
            output.append(sample.time).append(',').append(sample.level).append(',')
                    .append(sample.charging ? 1 : 0).append(',')
                    .append(String.format(Locale.US, "%.1f", sample.currentMa)).append(',')
                    .append(String.format(Locale.US, "%.1f", sample.temperatureC));
        }
        return output.toString();
    }

    private static List<Sample> readSamples(SharedPreferences preferences) {
        List<Sample> samples = new ArrayList<>();
        String stored = preferences.getString(KEY_SAMPLES, "");
        if (stored == null || stored.isEmpty()) return samples;
        for (String row : stored.split(";")) {
            String[] values = row.split(",", -1);
            if (values.length != 5) continue;
            try {
                samples.add(new Sample(Long.parseLong(values[0]), Integer.parseInt(values[1]),
                        "1".equals(values[2]), Double.parseDouble(values[3]),
                        Double.parseDouble(values[4])));
            } catch (NumberFormatException ignored) {
                // Ignore a partially written sample and preserve the remaining history.
            }
        }
        return samples;
    }

    private static final class Trend {
        final double percentPerHour;
        final int points;
        Trend(double percentPerHour, int points) {
            this.percentPerHour = percentPerHour;
            this.points = points;
        }
    }
}
