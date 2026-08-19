package com.prantopream.devicemonitor;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.widget.RemoteViews;

import java.util.Locale;

/** Home-screen status widget backed by live public battery APIs and local trends. */
public final class StatusWidgetProvider extends AppWidgetProvider {
    public static final String ACTION_REFRESH = "com.prantopream.devicemonitor.REFRESH_WIDGET";

    @Override public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        updateAll(context, manager, ids);
    }

    @Override public void onEnabled(Context context) {
        BatteryHistoryJobService.schedule(context);
    }

    @Override public void onReceive(Context context, Intent intent) {
        super.onReceive(context, intent);
        if (ACTION_REFRESH.equals(intent.getAction())) updateAll(context);
    }

    public static void updateAll(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        int[] ids = manager.getAppWidgetIds(new ComponentName(context, StatusWidgetProvider.class));
        updateAll(context, manager, ids);
    }

    private static void updateAll(Context context, AppWidgetManager manager, int[] ids) {
        if (ids == null || ids.length == 0) return;
        MonitorSnapshot snapshot = new DeviceMonitor(context).capture();
        BatteryHistoryStore.record(context, snapshot, false);
        BatteryHistoryStore.Insights insights = BatteryHistoryStore.analyze(context, snapshot);
        for (int id : ids) {
            RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget_status);
            views.setTextViewText(R.id.widget_level,
                    snapshot.batteryLevel < 0 ? "—" : snapshot.batteryLevel + "%");
            views.setTextViewText(R.id.widget_state, snapshot.batteryStatus);
            views.setTextViewText(R.id.widget_temperature,
                    DeviceMonitor.formatNumber(snapshot.batteryTemperatureC, "%.1f °C"));
            double watts = snapshot.charging ? snapshot.chargingPowerW : snapshot.dischargingPowerW;
            views.setTextViewText(R.id.widget_power,
                    DeviceMonitor.formatNumber(watts, snapshot.charging ? "%.2f W in" : "%.2f W use"));
            views.setTextViewText(R.id.widget_remaining,
                    insights.remainingMillis > 0 ? formatDuration(insights.remainingMillis) + " est."
                            : snapshot.charging && snapshot.chargeTimeRemainingMillis > 0
                            ? formatDuration(snapshot.chargeTimeRemainingMillis) + " to full" : "Learning usage trend");

            Intent open = new Intent(context, MainActivity.class);
            open.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
            PendingIntent openIntent = PendingIntent.getActivity(context, 0, open,
                    PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            views.setOnClickPendingIntent(R.id.widget_root, openIntent);

            Intent refresh = new Intent(context, StatusWidgetProvider.class).setAction(ACTION_REFRESH);
            PendingIntent refreshIntent = PendingIntent.getBroadcast(context, 1, refresh,
                    PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
            views.setOnClickPendingIntent(R.id.widget_refresh, refreshIntent);
            manager.updateAppWidget(id, views);
        }
    }

    private static String formatDuration(long millis) {
        long minutes = Math.max(1L, Math.round(millis / 60_000.0));
        if (minutes < 60) return minutes + "m";
        return String.format(Locale.US, "%dh %02dm", minutes / 60, minutes % 60);
    }
}
