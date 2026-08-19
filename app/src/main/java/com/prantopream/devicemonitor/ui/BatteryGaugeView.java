package com.prantopream.devicemonitor.ui;

import android.animation.ValueAnimator;
import android.content.Context;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.graphics.RectF;
import android.view.View;

import java.util.Locale;

public final class BatteryGaugeView extends View {
    private final Paint trackPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Paint progressPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Paint valuePaint = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Paint labelPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final RectF arc = new RectF();
    private int level = -1;
    private float displayedLevel;
    private boolean charging;
    private ValueAnimator levelAnimator;

    public BatteryGaugeView(Context context) {
        super(context);
        float density = getResources().getDisplayMetrics().density;
        trackPaint.setStyle(Paint.Style.STROKE);
        trackPaint.setStrokeWidth(11f * density);
        trackPaint.setStrokeCap(Paint.Cap.ROUND);
        trackPaint.setColor(Color.rgb(44, 54, 76));

        progressPaint.setStyle(Paint.Style.STROKE);
        progressPaint.setStrokeWidth(11f * density);
        progressPaint.setStrokeCap(Paint.Cap.ROUND);

        valuePaint.setColor(Color.WHITE);
        valuePaint.setTextAlign(Paint.Align.CENTER);
        valuePaint.setTypeface(android.graphics.Typeface.create("sans-serif", android.graphics.Typeface.BOLD));

        labelPaint.setColor(Color.rgb(153, 166, 192));
        labelPaint.setTextAlign(Paint.Align.CENTER);
        labelPaint.setTypeface(android.graphics.Typeface.create("sans-serif-medium", android.graphics.Typeface.NORMAL));
        setContentDescription("Battery level unavailable");
    }

    public void setBattery(int level, boolean charging) {
        boolean changed = this.level != level;
        this.level = level;
        this.charging = charging;
        setContentDescription(level < 0
                ? "Battery level unavailable"
                : "Battery " + level + " percent, " + (charging ? "charging" : "not charging"));
        if (changed && level >= 0) {
            if (levelAnimator != null) levelAnimator.cancel();
            levelAnimator = ValueAnimator.ofFloat(displayedLevel, level);
            levelAnimator.setDuration(620L);
            levelAnimator.setInterpolator(new android.view.animation.DecelerateInterpolator());
            levelAnimator.addUpdateListener(animation -> {
                displayedLevel = (float) animation.getAnimatedValue();
                postInvalidateOnAnimation();
            });
            levelAnimator.start();
        } else {
            invalidate();
        }
    }

    @Override
    protected void onDraw(Canvas canvas) {
        super.onDraw(canvas);
        float density = getResources().getDisplayMetrics().density;
        float stroke = 11f * density;
        float inset = stroke / 2f + 5f * density;
        arc.set(inset, inset, getWidth() - inset, getHeight() - inset);
        canvas.drawArc(arc, 135f, 270f, false, trackPaint);

        int safeLevel = Math.max(0, Math.min(100, Math.round(displayedLevel)));
        int color = safeLevel <= 15
                ? Color.rgb(255, 112, 126)
                : charging ? Color.rgb(87, 221, 163) : Color.rgb(117, 167, 255);
        progressPaint.setColor(color);
        canvas.drawArc(arc, 135f, safeLevel * 2.7f, false, progressPaint);

        valuePaint.setTextSize(Math.min(getWidth(), getHeight()) * 0.27f);
        labelPaint.setTextSize(12f * density);
        float centerX = getWidth() / 2f;
        float centerY = getHeight() / 2f;
        String value = level < 0 ? "—" : String.format(Locale.US, "%d%%", level);
        canvas.drawText(value, centerX, centerY + 3f * density, valuePaint);
        canvas.drawText(charging ? "CHARGING" : "BATTERY", centerX, centerY + 25f * density, labelPaint);
    }

    @Override protected void onDetachedFromWindow() {
        if (levelAnimator != null) levelAnimator.cancel();
        super.onDetachedFromWindow();
    }
}
