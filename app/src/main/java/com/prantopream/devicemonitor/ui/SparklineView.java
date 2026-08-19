package com.prantopream.devicemonitor.ui;

import android.content.Context;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.LinearGradient;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.Shader;
import android.view.View;

import java.util.Locale;

public final class SparklineView extends View {
    private static final int MAX_POINTS = 60;
    private final Paint linePaint = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Paint fillPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Paint gridPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Paint textPaint = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final float[] points = new float[MAX_POINTS];
    private final Path line = new Path();
    private final Path fill = new Path();
    private final int accentColor;
    private String title;
    private String suffix;
    private int pointCount;

    public SparklineView(Context context) {
        this(context, "LIVE HISTORY", "", Color.rgb(117, 167, 255));
    }

    public SparklineView(Context context, String title, String suffix, int accentColor) {
        super(context);
        this.title = title;
        this.suffix = suffix;
        this.accentColor = accentColor;
        float density = getResources().getDisplayMetrics().density;
        linePaint.setColor(accentColor);
        linePaint.setStyle(Paint.Style.STROKE);
        linePaint.setStrokeWidth(2.2f * density);
        linePaint.setStrokeCap(Paint.Cap.ROUND);
        linePaint.setStrokeJoin(Paint.Join.ROUND);
        gridPaint.setColor(Color.rgb(40, 48, 67));
        gridPaint.setStrokeWidth(density);
        textPaint.setColor(Color.rgb(151, 164, 190));
        textPaint.setTextSize(11f * density);
        textPaint.setTypeface(android.graphics.Typeface.create("sans-serif-medium", android.graphics.Typeface.NORMAL));
        setContentDescription(title + " live history");
    }

    public void addPoint(double value) {
        if (Double.isNaN(value) || Double.isInfinite(value)) return;
        if (pointCount < MAX_POINTS) {
            points[pointCount++] = (float) value;
        } else {
            System.arraycopy(points, 1, points, 0, MAX_POINTS - 1);
            points[MAX_POINTS - 1] = (float) value;
        }
        invalidate();
    }

    @Override
    protected void onSizeChanged(int width, int height, int oldWidth, int oldHeight) {
        super.onSizeChanged(width, height, oldWidth, oldHeight);
        float density = getResources().getDisplayMetrics().density;
        fillPaint.setShader(new LinearGradient(0f, 28f * density, 0f,
                height - 18f * density,
                (accentColor & 0x00ffffff) | 0x42000000,
                (accentColor & 0x00ffffff), Shader.TileMode.CLAMP));
    }

    @Override
    protected void onDraw(Canvas canvas) {
        super.onDraw(canvas);
        float density = getResources().getDisplayMetrics().density;
        float left = 2f * density;
        float top = 28f * density;
        float right = getWidth() - 2f * density;
        float bottom = getHeight() - 18f * density;
        canvas.drawText(title, left, 15f * density, textPaint);

        for (int i = 0; i <= 3; i++) {
            float y = top + (bottom - top) * i / 3f;
            canvas.drawLine(left, y, right, y, gridPaint);
        }

        if (pointCount == 0) {
            canvas.drawText("Waiting for a supported reading…", left, bottom, textPaint);
            return;
        }

        float min = points[0];
        float max = points[0];
        for (int i = 0; i < pointCount; i++) {
            min = Math.min(min, points[i]);
            max = Math.max(max, points[i]);
        }
        if (Math.abs(max - min) < 0.001f) {
            max += 1f;
            min -= 1f;
        }
        float paddedRange = (max - min) * 1.25f;
        float center = (max + min) / 2f;
        min = center - paddedRange / 2f;
        max = center + paddedRange / 2f;

        line.reset();
        fill.reset();
        for (int i = 0; i < pointCount; i++) {
            float x = pointCount == 1
                    ? left
                    : left + (right - left) * i / (pointCount - 1f);
            float y = bottom - (points[i] - min) / (max - min) * (bottom - top);
            if (i == 0) {
                line.moveTo(x, y);
                fill.moveTo(x, bottom);
                fill.lineTo(x, y);
            } else {
                line.lineTo(x, y);
                fill.lineTo(x, y);
            }
        }
        fill.lineTo(right, bottom);
        fill.close();
        canvas.drawPath(fill, fillPaint);
        canvas.drawPath(line, linePaint);

        String latest = String.format(Locale.US, "Latest %.1f%s", points[pointCount - 1], suffix);
        float width = textPaint.measureText(latest);
        canvas.drawText(latest, right - width, getHeight() - 3f * density, textPaint);
    }
}
