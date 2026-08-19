package com.prantopream.devicemonitor;

import static org.junit.Assert.assertEquals;

import com.prantopream.devicemonitor.tools.ExpressionEvaluator;
import com.prantopream.devicemonitor.tools.UnitConverterEngine;

import org.junit.Test;

public final class ToolsEngineTest {
    @Test public void evaluatesScientificExpressionsOffline() {
        assertEquals(12.5, ExpressionEvaluator.evaluate("sin(30) + sqrt(144)", true), 0.000001);
        assertEquals(1024.0, ExpressionEvaluator.evaluate("2^10", true), 0.000001);
        assertEquals(120.0, ExpressionEvaluator.evaluate("5!", true), 0.000001);
    }

    @Test public void convertsTemperature() {
        UnitConverterEngine.Category temperature = UnitConverterEngine.CATEGORIES.get(2);
        assertEquals(32.0, UnitConverterEngine.convert(temperature, 0, 1, 0), 0.000001);
        assertEquals(273.15, UnitConverterEngine.convert(temperature, 0, 2, 0), 0.000001);
    }

    @Test public void convertsBinaryAndPhysicalUnits() {
        UnitConverterEngine.Category storage = UnitConverterEngine.CATEGORIES.get(3);
        assertEquals(1024.0, UnitConverterEngine.convert(storage, 7, 5, 1), 0.000001);
        UnitConverterEngine.Category length = UnitConverterEngine.CATEGORIES.get(0);
        assertEquals(3.280839895, UnitConverterEngine.convert(length, 0, 7, 1), 0.000001);
    }
}
