package com.prantopream.devicemonitor;

import android.app.AppOpsManager;
import android.app.usage.UsageEvents;
import android.app.usage.UsageStats;
import android.app.usage.UsageStatsManager;
import android.content.Context;
import android.content.pm.ApplicationInfo;
import android.content.pm.PackageManager;
import android.os.PowerManager;
import android.os.Process;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;

/** Reads user-approved Usage Access data without collecting or transmitting it. */
public final class UsageInsights {
    public static final class AppUsage {
        public final String label;
        public final String packageName;
        public final long foregroundMillis;

        AppUsage(String label, String packageName, long foregroundMillis) {
            this.label = label;
            this.packageName = packageName;
            this.foregroundMillis = foregroundMillis;
        }
    }

    private UsageInsights() {}

    public static boolean hasAccess(Context context) {
        AppOpsManager appOps = (AppOpsManager) context.getSystemService(Context.APP_OPS_SERVICE);
        if (appOps == null) return false;
        int mode = appOps.checkOpNoThrow(AppOpsManager.OPSTR_GET_USAGE_STATS,
                Process.myUid(), context.getPackageName());
        return mode == AppOpsManager.MODE_ALLOWED;
    }

    public static long screenTime(Context context, long start, long end) {
        if (!hasAccess(context) || end <= start) return -1L;
        UsageStatsManager manager = (UsageStatsManager) context.getSystemService(Context.USAGE_STATS_SERVICE);
        if (manager == null) return -1L;
        // Look behind the requested window so a screen that was already interactive at
        // the boundary is counted correctly. UsageEvents otherwise has no initial state.
        long lookBehind = Math.max(0L, start - 48L * 60L * 60L * 1000L);
        UsageEvents events = manager.queryEvents(lookBehind, end);
        UsageEvents.Event event = new UsageEvents.Event();
        long interactiveSince = -1L;
        long total = 0L;
        boolean stateKnown = false;
        while (events.hasNextEvent()) {
            events.getNextEvent(event);
            int type = event.getEventType();
            if (type == UsageEvents.Event.SCREEN_INTERACTIVE) {
                stateKnown = true;
                if (interactiveSince < 0) {
                    interactiveSince = Math.max(start, event.getTimeStamp());
                }
            } else if (type == UsageEvents.Event.SCREEN_NON_INTERACTIVE) {
                if (event.getTimeStamp() <= start) {
                    interactiveSince = -1L;
                    stateKnown = true;
                } else if (interactiveSince >= 0) {
                    total += Math.max(0L, event.getTimeStamp() - interactiveSince);
                    interactiveSince = -1L;
                    stateKnown = true;
                } else if (!stateKnown) {
                    // The OEM pruned the earlier interactive event; the closing event still
                    // proves that the display was on at the requested boundary.
                    total += Math.max(0L, event.getTimeStamp() - start);
                    stateKnown = true;
                }
            }
        }
        if (interactiveSince >= 0) total += Math.max(0L, end - interactiveSince);
        if (total == 0L && !stateKnown) {
            PowerManager power = (PowerManager) context.getSystemService(Context.POWER_SERVICE);
            if (power != null && power.isInteractive()) {
                // Events can be sparse on some OEMs. Do not invent the unknown session start.
                return 0L;
            }
        }
        return total;
    }

    public static List<AppUsage> topApps(Context context, long start, long end, int limit) {
        List<AppUsage> result = new ArrayList<>();
        if (!hasAccess(context)) return result;
        UsageStatsManager manager = (UsageStatsManager) context.getSystemService(Context.USAGE_STATS_SERVICE);
        if (manager == null) return result;
        Map<String, UsageStats> aggregate = manager.queryAndAggregateUsageStats(start, end);
        PackageManager packages = context.getPackageManager();
        for (Map.Entry<String, UsageStats> entry : aggregate.entrySet()) {
            long foreground = entry.getValue().getTotalTimeInForeground();
            if (foreground <= 0) continue;
            String label = entry.getKey();
            try {
                ApplicationInfo info = packages.getApplicationInfo(entry.getKey(), 0);
                CharSequence appLabel = packages.getApplicationLabel(info);
                if (appLabel != null && appLabel.length() > 0) label = appLabel.toString();
            } catch (PackageManager.NameNotFoundException ignored) {
                // Keep package identifier when the app was removed.
            }
            result.add(new AppUsage(label, entry.getKey(), foreground));
        }
        result.sort(Comparator.comparingLong((AppUsage item) -> item.foregroundMillis).reversed());
        if (result.size() > limit) return new ArrayList<>(result.subList(0, limit));
        return result;
    }
}
