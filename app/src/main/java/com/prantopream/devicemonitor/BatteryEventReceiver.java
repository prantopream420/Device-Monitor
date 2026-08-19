package com.prantopream.devicemonitor;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Records plug/unplug and boot checkpoints without keeping a permanent background process. */
public final class BatteryEventReceiver extends BroadcastReceiver {
    @Override public void onReceive(Context context, Intent intent) {
        String action = intent == null ? null : intent.getAction();
        if (!Intent.ACTION_POWER_CONNECTED.equals(action)
                && !Intent.ACTION_POWER_DISCONNECTED.equals(action)
                && !Intent.ACTION_BOOT_COMPLETED.equals(action)
                && !Intent.ACTION_MY_PACKAGE_REPLACED.equals(action)) {
            return;
        }
        MonitorSnapshot snapshot = new DeviceMonitor(context).capture();
        BatteryHistoryStore.record(context, snapshot, true);
        BatteryHistoryJobService.schedule(context);
        StatusWidgetProvider.updateAll(context);
    }
}
