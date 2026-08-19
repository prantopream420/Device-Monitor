export type TabType = 'system' | 'battery' | 'charging' | 'more';
export type MoreSubView = 'hub' | 'converter' | 'calculator' | 'widgets' | 'apk';

export type MaterialColorTheme = 'monet-blue' | 'emerald-green' | 'amber-sunset' | 'cyber-purple' | 'frosted-crimson' | 'dark-slate';

export interface BatteryState {
  level: number; // 0-100
  isCharging: boolean;
  chargingCurrentMa: number; // e.g. +3850 mA or -420 mA
  voltageV: number; // e.g. 4.15 V
  wattageW: number; // e.g. 15.9 W
  temperatureC: number; // e.g. 32.4 C
  healthPercentage: number; // e.g. 96%
  cycleCount: number; // e.g. 142
  designCapacityMah: number; // e.g. 5000
  estimatedCapacityMah: number; // e.g. 4810
  chargerType: 'PD_PPS' | 'QC4_PLUS' | 'SUPERVOOC' | 'STANDARD_SLOW' | 'WIRELESS_QI2' | 'DISCHARGING';
  chargerSafetyStatus: 'OPTIMAL' | 'MODERATE_WARM' | 'POTENTIALLY_HARMFUL' | 'DISCHARGING';
  chargerSafetyDetails: {
    title: string;
    description: string;
    voltageRippleMv: number;
    thermalRisk: 'Low' | 'Medium' | 'High';
    protocolRecommendation: string;
  };
  timeSinceUnpluggedSec: number;
  timeSinceFullChargeSec: number;
  screenOnTimeTodaySec: number;
  screenOffTimeTodaySec: number;
  drainSinceUnpluggedMah: number;
  drainSinceUnpluggedPct: number;
  drainSinceFullChargePct: number;
  twentyFourHourHistory: Array<{
    hour: string;
    level: number;
    sotMinutes: number;
    drainRateMah: number;
    charging: boolean;
  }>;
  estimates: {
    activeScreenRemainingMinutes: number;
    standbyRemainingMinutes: number;
    gamingRemainingMinutes: number;
    videoStreamingRemainingMinutes: number;
    navigationRemainingMinutes: number;
    timeToFullMinutes?: number;
  };
  protectBattery80Limit: boolean;
}

export interface SystemInfoData {
  os: {
    name: string;
    version: string;
    apiLevel: number;
    codename: string;
    buildId: string;
    securityPatch: string;
    kernelVersion: string;
    isAndroid15_16: boolean;
  };
  android15_16Features: {
    sixteenKbPageSizeReady: boolean;
    predictiveBackGesture: boolean;
    edgeToEdgeEnforced: boolean;
    privateSpaceActive: boolean;
    partialScreenSharing: boolean;
    satelliteMessagingCapable: boolean;
    appArchivingSupported: boolean;
    ultraHdrSupported: boolean;
  };
  cpu: {
    model: string;
    architecture: string;
    hardwareConcurrency: number;
    clusters: Array<{ name: string; cores: number; maxFreqGhz: number; currentFreqGhz: number }>;
    liveLoadPct: number;
  };
  gpu: {
    renderer: string;
    vendor: string;
    webglVersion: string;
    maxTextureSize: number;
    shaderPrecision: string;
  };
  display: {
    resolution: string;
    viewport: string;
    pixelRatio: number;
    dpi: number;
    colorDepth: number;
    refreshRateHz: number;
    hdrSupported: boolean;
    aspectRatio: string;
    touchSupport: boolean;
    maxTouchPoints: number;
    orientation: string;
  };
  memory: {
    jsHeapUsedMb: number;
    jsHeapTotalMb: number;
    jsHeapLimitMb: number;
    deviceMemoryGb: number;
    estimatedAvailableRamMb: number;
    totalRamMb: number;
    zramSwapMb: number;
  };
  storage: {
    quotaMb: number;
    usageMb: number;
    availableMb: number;
    usagePercentage: number;
  };
  network: {
    online: boolean;
    effectiveType: string;
    downlinkMbps: number;
    rttMs: number;
    saveData: boolean;
    ipAddress: string;
    pingLatencyMs: number;
    connectionProtocol: string;
  };
  sensors: {
    accelerometer: { x: number; y: number; z: number; supported: boolean };
    gyroscope: { alpha: number; beta: number; gamma: number; supported: boolean };
    ambientLightLux: number;
    proximityNear: boolean;
  };
}

export interface UnitCategory {
  id: string;
  name: string;
  iconName: string;
  units: Array<{
    id: string;
    name: string;
    symbol: string;
    ratioToBase: number; // value in Base = value * ratioToBase (for linear)
    offset?: number; // for temperature like C -> K
    isCustomFormula?: boolean;
  }>;
}

export interface ConversionHistoryItem {
  id: string;
  timestamp: number;
  category: string;
  fromValue: number;
  fromUnit: string;
  toValue: number;
  toUnit: string;
}

export interface WidgetConfig {
  id: string;
  type: 'battery-pill' | 'telemetry-dashboard' | 'quick-converter' | 'dev-stats' | 'lockscreen-glance';
  title: string;
  size: '2x1' | '2x2' | '4x1' | '4x2';
  theme: MaterialColorTheme;
  transparency: number; // 0 to 100
  showGlow: boolean;
}
