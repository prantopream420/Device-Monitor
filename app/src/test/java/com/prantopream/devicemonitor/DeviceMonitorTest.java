package com.prantopream.devicemonitor;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertTrue;

import org.junit.Test;

public final class DeviceMonitorTest {
    @Test
    public void formatsBinaryStorageUnits() {
        assertEquals("1.0 GB", DeviceMonitor.formatBytes(1024L * 1024L * 1024L));
        assertEquals("Unavailable", DeviceMonitor.formatBytes(0L));
    }

    @Test
    public void normalizesCurrentDirectionFromChargeState() {
        assertEquals(2500.0, DeviceMonitor.normalizeCurrentMa(-2_500_000, true), 0.001);
        assertEquals(-420.0, DeviceMonitor.normalizeCurrentMa(420_000, false), 0.001);
    }

    @Test
    public void calculatesChargingPowerFromPublicReadings() {
        assertEquals(10.5, DeviceMonitor.calculatePowerWatts(4.2, 2500.0, true), 0.001);
        assertTrue(Double.isNaN(DeviceMonitor.calculatePowerWatts(4.2, -420.0, false)));
    }

    @Test
    public void chargeAssessmentIsConservative() {
        DeviceMonitor.ChargeAssessment normal = DeviceMonitor.assessCharge(true, 34.0, 4.2, 25.0);
        assertEquals("Device signals look normal", normal.title);

        DeviceMonitor.ChargeAssessment hot = DeviceMonitor.assessCharge(true, 46.0, 4.2, 25.0);
        assertEquals("High thermal risk", hot.title);
    }

    @Test
    public void rejectsImplausibleFirmwareChargeEstimates() {
        assertEquals(90L * 60L * 1000L,
                DeviceMonitor.sanitizeChargeTimeRemaining(90L * 60L * 1000L));
        assertEquals(-1L,
                DeviceMonitor.sanitizeChargeTimeRemaining(100L * 60L * 60L * 1000L));
    }

    @Test
    public void estimatesFullCapacityFromRemainingCharge() {
        assertEquals(7675.0,
                BatteryCapacityEstimator.estimateFullFromLevel(6754.0, 88), 0.01);
        assertTrue(Double.isNaN(
                BatteryCapacityEstimator.estimateFullFromLevel(Double.NaN, 88)));
        assertTrue(Double.isNaN(
                BatteryCapacityEstimator.estimateFullFromLevel(6754.0, 0)));
    }
}
