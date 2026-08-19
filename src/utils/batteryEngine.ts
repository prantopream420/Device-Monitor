import { BatteryState } from '../types';

const STORAGE_KEY = 'voltmatrix_battery_telemetry_v1';

export function getDefaultBatteryState(): BatteryState {
  const now = new Date();
  const history = Array.from({ length: 24 }, (_, i) => {
    const h = (now.getHours() - (23 - i) + 24) % 24;
    const hourLabel = `${h.toString().padStart(2, '0')}:00`;
    // realistic drain curve
    const isNight = h >= 1 && h <= 6;
    const isHeavy = (h >= 12 && h <= 14) || (h >= 19 && h <= 21);
    const sotMin = isNight ? 2 : isHeavy ? 35 : 18;
    const level = Math.max(15, Math.min(100, 92 - (23 - i) * 2.8 + (h > 15 ? 12 : 0)));
    return {
      hour: hourLabel,
      level: Math.round(level),
      sotMinutes: sotMin,
      drainRateMah: Math.round(sotMin * 8.5 + (isNight ? 12 : 45)),
      charging: h === 16 || h === 17,
    };
  });

  return {
    level: 78,
    isCharging: true,
    chargingCurrentMa: 3650, // 3.65A fast charge
    voltageV: 4.22,
    wattageW: 15.4,
    temperatureC: 33.2,
    healthPercentage: 96,
    cycleCount: 184,
    designCapacityMah: 5000,
    estimatedCapacityMah: 4800,
    chargerType: 'PD_PPS',
    chargerSafetyStatus: 'OPTIMAL',
    chargerSafetyDetails: {
      title: 'Safe & Certified (USB-PD PPS)',
      description: 'Stable 4.22V with micro-ripple <18mV. Thermal dissipation optimal. Active step-down protocol protecting battery cathode.',
      voltageRippleMv: 16,
      thermalRisk: 'Low',
      protocolRecommendation: 'Optimal charging speed active with dual-cell load balancing.',
    },
    timeSinceUnpluggedSec: 14820, // 4 hours 7 mins
    timeSinceFullChargeSec: 32400, // 9 hours
    screenOnTimeTodaySec: 16400, // 4h 33m SOT
    screenOffTimeTodaySec: 39600, // 11h
    drainSinceUnpluggedMah: 1120,
    drainSinceUnpluggedPct: 22,
    drainSinceFullChargePct: 22,
    twentyFourHourHistory: history,
    estimates: {
      activeScreenRemainingMinutes: 460, // 7.6 hrs
      standbyRemainingMinutes: 1980, // 33 hrs
      gamingRemainingMinutes: 230, // 3.8 hrs
      videoStreamingRemainingMinutes: 590, // 9.8 hrs
      navigationRemainingMinutes: 340, // 5.6 hrs
      timeToFullMinutes: 38,
    },
    protectBattery80Limit: false,
  };
}

export function loadSavedBatteryState(): BatteryState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return { ...getDefaultBatteryState(), ...parsed };
    }
  } catch (e) {
    console.warn('Could not load saved battery state:', e);
  }
  return getDefaultBatteryState();
}

export function saveBatteryState(state: BatteryState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    console.warn('Could not save battery state:', e);
  }
}

export function recalculateEstimates(
  level: number,
  isCharging: boolean,
  wattageW: number,
  healthPct: number,
  capacityMah: number
): BatteryState['estimates'] {
  const effectiveMah = (capacityMah * (healthPct / 100)) * (level / 100);

  if (isCharging && wattageW > 0) {
    const remainingToFullMah = (capacityMah * (healthPct / 100)) * ((100 - level) / 100);
    const chargeMa = (wattageW / 4.2) * 1000;
    const timeToFullMin = Math.max(5, Math.round((remainingToFullMah / Math.max(500, chargeMa)) * 60 * 1.15)); // CV taper
    return {
      activeScreenRemainingMinutes: Math.round((effectiveMah / 420) * 60),
      standbyRemainingMinutes: Math.round((effectiveMah / 45) * 60),
      gamingRemainingMinutes: Math.round((effectiveMah / 950) * 60),
      videoStreamingRemainingMinutes: Math.round((effectiveMah / 360) * 60),
      navigationRemainingMinutes: Math.round((effectiveMah / 680) * 60),
      timeToFullMinutes: timeToFullMin,
    };
  }

  return {
    activeScreenRemainingMinutes: Math.round((effectiveMah / 440) * 60),
    standbyRemainingMinutes: Math.round((effectiveMah / 40) * 60),
    gamingRemainingMinutes: Math.round((effectiveMah / 980) * 60),
    videoStreamingRemainingMinutes: Math.round((effectiveMah / 380) * 60),
    navigationRemainingMinutes: Math.round((effectiveMah / 690) * 60),
  };
}

export function evaluateChargerSafety(
  chargerType: BatteryState['chargerType'],
  voltageV: number,
  wattageW: number,
  temperatureC: number,
  isCharging: boolean
): {
  status: BatteryState['chargerSafetyStatus'];
  details: BatteryState['chargerSafetyDetails'];
} {
  if (!isCharging) {
    return {
      status: 'DISCHARGING',
      details: {
        title: 'Device on Battery Power',
        description: 'Currently running on internal lithium-polymer battery cells. Normal discharge profile active.',
        voltageRippleMv: 4,
        thermalRisk: 'Low',
        protocolRecommendation: 'Connect a certified USB-PD 3.1 PPS or QC4+ adapter for healthiest cell longevity.',
      },
    };
  }

  if (voltageV > 4.48 || temperatureC >= 43 || wattageW > 120) {
    return {
      status: 'POTENTIALLY_HARMFUL',
      details: {
        title: '⚠️ Potentially Harmful / Over-voltage or High Thermal Risk',
        description: `High temperature (${temperatureC.toFixed(1)}°C) or non-standard voltage (${voltageV.toFixed(2)}V). Excessive electrical noise or uncontrolled heat will accelerate anode electrolyte breakdown.`,
        voltageRippleMv: 88,
        thermalRisk: 'High',
        protocolRecommendation: 'Stop charging or switch to a certified OEM / USB-IF power delivery charger immediately.',
      },
    };
  }

  if (temperatureC >= 38.5 || voltageV > 4.38 || chargerType === 'STANDARD_SLOW') {
    return {
      status: 'MODERATE_WARM',
      details: {
        title: '⚡ Moderate / Elevated Temperature',
        description: `Device is running somewhat warm (${temperatureC.toFixed(1)}°C). Power delivery is throttled to safeguard battery chemistry.`,
        voltageRippleMv: 34,
        thermalRisk: 'Medium',
        protocolRecommendation: 'Avoid heavy 3D gaming or direct sunlight while charging to maintain battery lifespan.',
      },
    };
  }

  return {
    status: 'OPTIMAL',
    details: {
      title: '✓ Safe & Healthy (Optimal Power Delivery)',
      description: `Voltage (${voltageV.toFixed(2)}V) and thermal profile (${temperatureC.toFixed(1)}°C) within prime safe envelope (<35°C). Ripple <20mV.`,
      voltageRippleMv: 14,
      thermalRisk: 'Low',
      protocolRecommendation: 'Ideal charging profile detected. Smart trickle tapering ready at higher percentage.',
    },
  };
}
