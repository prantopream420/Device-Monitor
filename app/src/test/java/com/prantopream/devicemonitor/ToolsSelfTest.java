package com.prantopream.devicemonitor;

import com.prantopream.devicemonitor.tools.ExpressionEvaluator;
import com.prantopream.devicemonitor.tools.UnitConverterEngine;

/** Standalone test entry point for SDK-only environments where Gradle/JUnit are unavailable. */
public final class ToolsSelfTest {
    private static int checks;

    public static void main(String[] args) {
        close(12.5, ExpressionEvaluator.evaluate("sin(30) + sqrt(144)", true));
        close(1024, ExpressionEvaluator.evaluate("2^10", true));
        close(120, ExpressionEvaluator.evaluate("5!", true));
        close(32, UnitConverterEngine.convert(UnitConverterEngine.CATEGORIES.get(2), 0, 1, 0));
        close(273.15, UnitConverterEngine.convert(UnitConverterEngine.CATEGORIES.get(2), 0, 2, 0));
        close(1024, UnitConverterEngine.convert(UnitConverterEngine.CATEGORIES.get(3), 7, 5, 1));
        close(3.280839895, UnitConverterEngine.convert(UnitConverterEngine.CATEGORIES.get(0), 0, 7, 1));
        close(235.214583, UnitConverterEngine.convert(UnitConverterEngine.CATEGORIES.get(14), 0, 2, 1));
        System.out.println("ToolsSelfTest: " + checks + " checks passed");
    }

    private static void close(double expected, double actual) {
        checks++;
        double tolerance = Math.max(1e-8, Math.abs(expected) * 1e-8);
        if (Math.abs(expected - actual) > tolerance) {
            throw new AssertionError("Expected " + expected + " but was " + actual);
        }
    }
}
