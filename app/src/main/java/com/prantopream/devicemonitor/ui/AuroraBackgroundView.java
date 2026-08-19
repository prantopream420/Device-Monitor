package com.prantopream.devicemonitor.ui;

import android.animation.ValueAnimator;
import android.content.Context;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.LinearGradient;
import android.graphics.Matrix;
import android.graphics.Paint;
import android.graphics.RadialGradient;
import android.graphics.Shader;
import android.view.View;
import android.view.animation.LinearInterpolator;

/** Animated aurora backdrop behind translucent glass surfaces. */
public final class AuroraBackgroundView extends View {
    private final Paint paint = new Paint(Paint.ANTI_ALIAS_FLAG);
    private final Shader[] orbShaders = new Shader[3];
    private final Matrix shaderMatrix = new Matrix();
    private final ValueAnimator animator;
    private Shader backgroundShader;
    private float phase;

    public AuroraBackgroundView(Context context) {
        super(context);
        setImportantForAccessibility(IMPORTANT_FOR_ACCESSIBILITY_NO);
        animator = ValueAnimator.ofFloat(0f, 1f);
        animator.setDuration(18_000L);
        animator.setRepeatCount(ValueAnimator.INFINITE);
        animator.setInterpolator(new LinearInterpolator());
        animator.addUpdateListener(value -> {
            phase = (float) value.getAnimatedValue();
            postInvalidateOnAnimation();
        });
    }

    @Override protected void onAttachedToWindow() {
        super.onAttachedToWindow();
        if (!animator.isStarted()) animator.start();
    }

    @Override protected void onDetachedFromWindow() {
        animator.cancel();
        super.onDetachedFromWindow();
    }

    @Override protected void onSizeChanged(int width, int height, int oldWidth, int oldHeight) {
        super.onSizeChanged(width, height, oldWidth, oldHeight);
        backgroundShader = new LinearGradient(0, 0, width, height,
                new int[]{Color.rgb(5, 10, 24), Color.rgb(12, 18, 38), Color.rgb(7, 12, 25)},
                null, Shader.TileMode.CLAMP);
        orbShaders[0] = unitOrb(Color.argb(95, 36, 119, 255));
        orbShaders[1] = unitOrb(Color.argb(72, 128, 64, 255));
        orbShaders[2] = unitOrb(Color.argb(54, 0, 220, 180));
    }

    @Override protected void onDraw(Canvas canvas) {
        super.onDraw(canvas);
        int width = getWidth();
        int height = getHeight();
        paint.setShader(backgroundShader);
        canvas.drawRect(0, 0, width, height, paint);

        double angle = phase * Math.PI * 2;
        drawOrb(canvas, 0,
                (float) (width * (.18 + .14 * Math.sin(angle))),
                (float) (height * (.18 + .07 * Math.cos(angle))),
                Math.max(width, height) * .42f);
        drawOrb(canvas, 1,
                (float) (width * (.82 + .10 * Math.cos(angle * .8))),
                (float) (height * (.47 + .10 * Math.sin(angle * .8))),
                Math.max(width, height) * .36f);
        drawOrb(canvas, 2,
                (float) (width * (.35 + .12 * Math.cos(angle * .6))),
                (float) (height * (.86 + .05 * Math.sin(angle * .6))),
                Math.max(width, height) * .32f);
        paint.setShader(null);
    }

    private Shader unitOrb(int color) {
        return new RadialGradient(0, 0, 1f,
                new int[]{color, Color.TRANSPARENT}, null, Shader.TileMode.CLAMP);
    }

    private void drawOrb(Canvas canvas, int index, float x, float y, float radius) {
        Shader shader = orbShaders[index];
        shaderMatrix.reset();
        shaderMatrix.setScale(radius, radius);
        shaderMatrix.postTranslate(x, y);
        shader.setLocalMatrix(shaderMatrix);
        paint.setShader(shader);
        canvas.drawCircle(x, y, radius, paint);
    }
}
