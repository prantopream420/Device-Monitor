package com.prantopream.devicemonitor;

import android.app.job.JobInfo;
import android.app.job.JobParameters;
import android.app.job.JobScheduler;
import android.app.job.JobService;
import android.content.ComponentName;
import android.content.Context;

/** Lightweight periodic sampler; Android batches it to avoid unnecessary wakeups. */
public final class BatteryHistoryJobService extends JobService {
    private static final int JOB_ID = 0x564d21;

    public static void schedule(Context context) {
        JobScheduler scheduler = (JobScheduler) context.getSystemService(Context.JOB_SCHEDULER_SERVICE);
        if (scheduler == null) return;
        JobInfo info = new JobInfo.Builder(JOB_ID,
                new ComponentName(context, BatteryHistoryJobService.class))
                .setPeriodic(15L * 60L * 1000L)
                .setPersisted(true)
                .build();
        scheduler.schedule(info);
    }

    @Override public boolean onStartJob(JobParameters params) {
        new Thread(() -> {
            MonitorSnapshot snapshot = new DeviceMonitor(this).capture();
            BatteryHistoryStore.record(this, snapshot, true);
            StatusWidgetProvider.updateAll(this);
            jobFinished(params, false);
        }, "VoltMatrixBatterySample").start();
        return true;
    }

    @Override public boolean onStopJob(JobParameters params) {
        return true;
    }
}
