import React, { useState, useEffect } from 'react';
import {
  Battery,
  BatteryCharging,
  Zap,
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  Clock,
  Flame,
  Activity,
  Smartphone,
  Gamepad2,
  Tv,
  Navigation as NavIcon,
  RefreshCw,
  Sliders,
  CheckCircle2,
  Info,
  TrendingDown,
  Power
} from 'lucide-react';
import { BatteryState } from '../types';
import { recalculateEstimates, evaluateChargerSafety } from '../utils/batteryEngine';
import confetti from 'canvas-confetti';

interface BatteryDashboardProps {
  batteryState: BatteryState;
  setBatteryState: React.Dispatch<React.SetStateAction<BatteryState>>;
}

export const BatteryDashboard: React.FC<BatteryDashboardProps> = ({
  batteryState,
  setBatteryState,
}) => {
  const [isRunningDiagnostic, setIsRunningDiagnostic] = useState(false);
  const [diagnosticProgress, setDiagnosticProgress] = useState(0);
  const [diagnosticReport, setDiagnosticReport] = useState<string | null>(null);
  const [tempUnit, setTempUnit] = useState<'C' | 'F'>('C');

  // Format seconds to human readable hours and minutes
  const formatDuration = (seconds: number) => {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    if (hrs === 0) return `${mins}m`;
    return `${hrs}h ${mins.toString().padStart(2, '0')}m`;
  };

  // Run a live Charger Electrical Diagnostic Test
  const handleRunDiagnostic = () => {
    setIsRunningDiagnostic(true);
    setDiagnosticProgress(0);
    setDiagnosticReport(null);

    const interval = setInterval(() => {
      setDiagnosticProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          setIsRunningDiagnostic(false);
          if (batteryState.chargerSafetyStatus === 'OPTIMAL') {
            try {
              confetti({ particleCount: 40, spread: 60, origin: { y: 0.6 } });
            } catch {}
          }
          setDiagnosticReport(
            batteryState.chargerSafetyStatus === 'OPTIMAL'
              ? 'PASS: Certified Power Negotiation. Dual-step thermal protection active. Power supply ripple within USB-IF specifications (<18mV).'
              : batteryState.chargerSafetyStatus === 'MODERATE_WARM'
              ? 'WARNING: Thermal dissipation elevated. Consider unplugging during heavy workloads.'
              : 'CRITICAL ALERT: Over-voltage / high ripple detected. Discontinue using this adapter to avoid permanent lithium dendrite growth.'
          );
          return 100;
        }
        return prev + 20;
      });
    }, 400);
  };

  // Charger selector simulator
  const handleSelectChargerType = (type: BatteryState['chargerType']) => {
    let wattage = 15;
    let voltage = 4.2;
    let temp = 33;
    let currentMa = 3500;

    if (type === 'PD_PPS') {
      wattage = 45.0;
      voltage = 4.25;
      temp = 34.2;
      currentMa = 9800;
    } else if (type === 'QC4_PLUS') {
      wattage = 27.0;
      voltage = 4.22;
      temp = 36.5;
      currentMa = 6200;
    } else if (type === 'SUPERVOOC') {
      wattage = 80.0;
      voltage = 4.35;
      temp = 37.8;
      currentMa = 16000;
    } else if (type === 'WIRELESS_QI2') {
      wattage = 15.0;
      voltage = 4.18;
      temp = 38.0;
      currentMa = 3200;
    } else if (type === 'STANDARD_SLOW') {
      wattage = 5.0;
      voltage = 4.05;
      temp = 30.5;
      currentMa = 1000;
    }

    const safety = evaluateChargerSafety(type, voltage, wattage, temp, true);

    setBatteryState((prev) => {
      const estimates = recalculateEstimates(
        prev.level,
        true,
        wattage,
        prev.healthPercentage,
        prev.designCapacityMah
      );
      return {
        ...prev,
        isCharging: true,
        chargerType: type,
        wattageW: wattage,
        voltageV: voltage,
        temperatureC: temp,
        chargingCurrentMa: currentMa,
        chargerSafetyStatus: safety.status,
        chargerSafetyDetails: safety.details,
        estimates,
      };
    });
  };

  // Simulate Faulty / Dangerous Charger
  const handleSimulateDangerousCharger = () => {
    const safety = evaluateChargerSafety('STANDARD_SLOW', 4.52, 130, 44.5, true);
    setBatteryState((prev) => ({
      ...prev,
      isCharging: true,
      chargerType: 'STANDARD_SLOW',
      voltageV: 4.52,
      wattageW: 125,
      temperatureC: 44.8,
      chargingCurrentMa: 14000,
      chargerSafetyStatus: safety.status,
      chargerSafetyDetails: safety.details,
    }));
  };

  // Toggle charging state
  const handleToggleCharging = () => {
    setBatteryState((prev) => {
      const nextIsCharging = !prev.isCharging;
      const wattage = nextIsCharging ? 25 : 0;
      const currentMa = nextIsCharging ? 5500 : -480;
      const safety = evaluateChargerSafety(
        nextIsCharging ? prev.chargerType : 'DISCHARGING',
        prev.voltageV,
        wattage,
        prev.temperatureC,
        nextIsCharging
      );
      const estimates = recalculateEstimates(
        prev.level,
        nextIsCharging,
        wattage,
        prev.healthPercentage,
        prev.designCapacityMah
      );

      return {
        ...prev,
        isCharging: nextIsCharging,
        wattageW: wattage,
        chargingCurrentMa: currentMa,
        chargerSafetyStatus: safety.status,
        chargerSafetyDetails: safety.details,
        estimates,
      };
    });
  };

  const getSafetyBadge = () => {
    if (!batteryState.isCharging) {
      return {
        bg: 'bg-slate-800/80 text-slate-300 border-slate-700',
        icon: Power,
        label: 'Discharging (Battery Power)',
        sub: 'Normal consumption',
      };
    }
    if (batteryState.chargerSafetyStatus === 'OPTIMAL') {
      return {
        bg: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40 glow-emerald',
        icon: ShieldCheck,
        label: 'Safe & Certified Charger',
        sub: 'Optimal voltage & thermal dissipation',
      };
    }
    if (batteryState.chargerSafetyStatus === 'MODERATE_WARM') {
      return {
        bg: 'bg-amber-500/15 text-amber-300 border-amber-500/40 glow-amber',
        icon: AlertTriangle,
        label: 'Moderate / Thermal Warning',
        sub: 'Elevated temperature, throttled power',
      };
    }
    return {
      bg: 'bg-rose-500/20 text-rose-300 border-rose-500/50 glow-rose animate-pulse',
      icon: ShieldAlert,
      label: '⚠️ Potentially Harmful Charger',
      sub: 'Over-voltage / excessive ripple risk!',
    };
  };

  const safetyBadge = getSafetyBadge();
  const SafetyIcon = safetyBadge.icon;

  const currentTemp =
    tempUnit === 'C'
      ? `${batteryState.temperatureC.toFixed(1)}°C`
      : `${((batteryState.temperatureC * 9) / 5 + 32).toFixed(1)}°F`;

  return (
    <div className="space-y-6 pb-24 max-w-5xl mx-auto px-4">
      {/* Top Banner: Frosted 3-Card Glass Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Card 1: Battery Capacity */}
        <div className="bg-white/5 backdrop-blur-2xl border border-white/10 rounded-3xl p-6 flex flex-col items-center justify-center relative overflow-hidden shadow-2xl">
          <div className="absolute inset-0 bg-blue-500/5 pointer-events-none" />
          <div className="relative z-10 text-center w-full">
            <div className="text-5xl font-extrabold mb-1 font-mono text-transparent bg-clip-text bg-gradient-to-b from-white to-slate-400">
              {batteryState.level}%
            </div>
            <div className="text-xs uppercase tracking-widest text-blue-400 font-semibold">
              Battery Capacity
            </div>
            <div className="mt-3 text-[11px] text-slate-400 font-mono">
              Est: {formatDuration(batteryState.estimates.activeScreenRemainingMinutes * 60)} remaining
            </div>

            <div className="flex items-center justify-center gap-2 mt-4">
              <button
                id="btn-toggle-charging"
                onClick={handleToggleCharging}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all border ${
                  batteryState.isCharging
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40 hover:bg-emerald-500/30'
                    : 'bg-blue-600 hover:bg-blue-500 text-white border-blue-400/50 shadow-lg shadow-blue-500/20'
                }`}
              >
                <BatteryCharging className="w-3.5 h-3.5" />
                {batteryState.isCharging ? 'Unplug Cable' : 'Plug In Charger'}
              </button>

              <button
                onClick={() => setTempUnit(tempUnit === 'C' ? 'F' : 'C')}
                className="px-2.5 py-1.5 rounded-xl text-xs font-mono bg-white/10 hover:bg-white/20 text-slate-200 border border-white/10 transition-colors"
                title="Toggle Temperature Unit"
              >
                {tempUnit === 'C' ? '°C' : '°F'}
              </button>
            </div>
          </div>
          {/* Bottom progress bar */}
          <div
            className="absolute bottom-0 left-0 h-1.5 bg-gradient-to-r from-blue-500 to-indigo-500 transition-all duration-700"
            style={{ width: `${batteryState.level}%` }}
          />
        </div>

        {/* Card 2: Charging Speed */}
        <div className="bg-white/5 backdrop-blur-2xl border border-white/10 rounded-3xl p-6 flex flex-col justify-between shadow-2xl relative overflow-hidden">
          <div>
            <h3 className="text-xs uppercase tracking-widest text-slate-400 mb-2 font-semibold">
              Charging Speed
            </h3>
            <div className="flex items-baseline gap-2">
              <span className={`text-4xl font-bold font-mono ${batteryState.isCharging ? 'text-emerald-400' : 'text-slate-200'}`}>
                {batteryState.isCharging ? `+${batteryState.chargingCurrentMa.toLocaleString()}` : `${batteryState.chargingCurrentMa}`}
              </span>
              <span className="text-xs font-mono text-slate-400">mA</span>
            </div>
            <div className="text-xs text-slate-400 mt-1">
              Power: <span className="text-blue-400 font-semibold font-mono">{batteryState.wattageW.toFixed(1)} Watts</span> • {batteryState.voltageV.toFixed(2)}V
            </div>
          </div>

          <div className="mt-3 p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center gap-2">
            <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse shrink-0" />
            <span className="text-[10px] text-emerald-300 font-medium uppercase tracking-wider truncate">
              {batteryState.isCharging ? `Active / ${batteryState.chargerType.replace('_', ' ')}` : 'Discharging on Battery'}
            </span>
          </div>
        </div>

        {/* Card 3: Battery Health */}
        <div className="bg-white/5 backdrop-blur-2xl border border-white/10 rounded-3xl p-6 flex flex-col justify-between shadow-2xl relative overflow-hidden">
          <div>
            <h3 className="text-xs uppercase tracking-widest text-slate-400 mb-2 font-semibold">
              Battery Health
            </h3>
            <div className="text-4xl font-bold font-mono text-white">
              {batteryState.healthPercentage}%
            </div>
            <p className="text-[11px] text-slate-400 mt-1.5 leading-tight">
              {batteryState.estimatedCapacityMah} / {batteryState.designCapacityMah} mAh ({batteryState.cycleCount} charge cycles)
            </p>
          </div>

          <div className="mt-3 p-2.5 rounded-xl bg-white/5 border border-white/10 flex items-center justify-between text-xs font-mono text-slate-300">
            <span>Cell Temp:</span>
            <span className={batteryState.temperatureC >= 41 ? 'text-rose-400 font-bold' : batteryState.temperatureC >= 36 ? 'text-amber-300' : 'text-emerald-300'}>
              {currentTemp}
            </span>
          </div>
        </div>
      </div>

      {/* Section 2: Charger Safety & Health Analysis */}
      <div className="bg-white/5 backdrop-blur-2xl rounded-3xl p-6 border border-white/10 shadow-2xl space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 rounded-2xl bg-blue-500/20 border border-blue-400/40 text-blue-400">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white tracking-tight">Charger Safety & Harm Assessment</h2>
              <p className="text-xs text-slate-400">Real-time thermal risk & voltage ripple analyzer</p>
            </div>
          </div>

          <button
            id="btn-run-charger-test"
            onClick={handleRunDiagnostic}
            disabled={isRunningDiagnostic}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-500/25 flex items-center gap-1.5 transition-all disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRunningDiagnostic ? 'animate-spin' : ''}`} />
            {isRunningDiagnostic ? 'Testing Charger...' : 'Run Charger Quality Test'}
          </button>
        </div>

        {/* Safety Badge Banner */}
        <div className={`p-5 rounded-2xl border ${safetyBadge.bg} transition-all`}>
          <div className="flex items-start gap-3.5">
            <SafetyIcon className="w-6 h-6 shrink-0 mt-0.5" />
            <div className="space-y-1.5 flex-1">
              <div className="flex items-center justify-between flex-wrap gap-1">
                <span className="text-sm font-bold">{safetyBadge.label}</span>
                <span className="text-[10px] font-mono uppercase tracking-widest px-2.5 py-0.5 rounded bg-white/10 border border-white/10">
                  Protocol: {batteryState.chargerType.replace('_', ' ')}
                </span>
              </div>
              <p className="text-xs opacity-90 leading-relaxed">
                {batteryState.chargerSafetyDetails.description}
              </p>

              <div className="pt-2 grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-[11px] font-mono">
                <div className="bg-black/30 p-2.5 rounded-xl border border-white/5">
                  <span className="text-slate-400 block text-[10px] uppercase">Voltage Ripple</span>
                  <span className="font-bold text-white">{batteryState.chargerSafetyDetails.voltageRippleMv} mV (Safe &lt; 50mV)</span>
                </div>
                <div className="bg-black/30 p-2.5 rounded-xl border border-white/5">
                  <span className="text-slate-400 block text-[10px] uppercase">Thermal Risk</span>
                  <span className={`font-bold ${batteryState.chargerSafetyDetails.thermalRisk === 'High' ? 'text-rose-400' : 'text-emerald-400'}`}>
                    {batteryState.chargerSafetyDetails.thermalRisk}
                  </span>
                </div>
                <div className="bg-black/30 p-2.5 rounded-xl border border-white/5 col-span-2 sm:col-span-1">
                  <span className="text-slate-400 block text-[10px] uppercase">Over-voltage Safeguard</span>
                  <span className="font-bold text-blue-300">Active (OVP Clamp)</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Diagnostic Progress Bar if testing */}
        {isRunningDiagnostic && (
          <div className="bg-white/5 border border-white/10 p-3.5 rounded-2xl space-y-2 animate-fadeIn">
            <div className="flex justify-between text-xs font-mono text-slate-300">
              <span>Scanning electrical noise & ripple frequencies...</span>
              <span>{diagnosticProgress}%</span>
            </div>
            <div className="w-full h-2 bg-black/40 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-blue-500 to-emerald-400 transition-all duration-300"
                style={{ width: `${diagnosticProgress}%` }}
              />
            </div>
          </div>
        )}

        {diagnosticReport && (
          <div className="bg-blue-500/10 p-3.5 rounded-2xl text-xs text-blue-200 border border-blue-400/30 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{diagnosticReport}</span>
          </div>
        )}

        {/* Charger Simulator presets */}
        <div className="pt-2 space-y-2">
          <span className="text-xs font-semibold text-slate-300 block">
            Simulate & Test Different Charger Profiles:
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            <button
              onClick={() => handleSelectChargerType('PD_PPS')}
              className={`p-3 rounded-2xl text-left border transition-all ${
                batteryState.chargerType === 'PD_PPS' && batteryState.isCharging
                  ? 'bg-blue-600/30 border-blue-400 text-white font-medium shadow-md'
                  : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
              }`}
            >
              <div className="font-semibold text-blue-300">65W USB-PD PPS</div>
              <div className="text-[10px] text-slate-400">Certified Safe Fast</div>
            </button>

            <button
              onClick={() => handleSelectChargerType('SUPERVOOC')}
              className={`p-3 rounded-2xl text-left border transition-all ${
                batteryState.chargerType === 'SUPERVOOC' && batteryState.isCharging
                  ? 'bg-amber-500/25 border-amber-400 text-white font-medium shadow-md'
                  : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
              }`}
            >
              <div className="font-semibold text-amber-300">80W SuperVOOC</div>
              <div className="text-[10px] text-slate-400">Ultra Fast Speed</div>
            </button>

            <button
              onClick={() => handleSelectChargerType('WIRELESS_QI2')}
              className={`p-3 rounded-2xl text-left border transition-all ${
                batteryState.chargerType === 'WIRELESS_QI2' && batteryState.isCharging
                  ? 'bg-purple-500/25 border-purple-400 text-white font-medium shadow-md'
                  : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
              }`}
            >
              <div className="font-semibold text-purple-300">15W Qi2 Wireless</div>
              <div className="text-[10px] text-slate-400">Inductive Pad</div>
            </button>

            <button
              onClick={handleSimulateDangerousCharger}
              className={`p-3 rounded-2xl text-left border transition-all ${
                batteryState.chargerSafetyStatus === 'POTENTIALLY_HARMFUL'
                  ? 'bg-rose-500/30 border-rose-400 text-rose-200 font-medium'
                  : 'bg-rose-500/10 border-rose-500/30 text-rose-300 hover:bg-rose-500/20'
              }`}
            >
              <div className="font-semibold text-rose-300 flex items-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
                Faulty / 12V Spike
              </div>
              <div className="text-[10px] text-rose-300/80">Test Safety Alert</div>
            </button>
          </div>
        </div>
      </div>

      {/* Section 3: Screen Time & Usage Tracking */}
      <div className="bg-white/5 backdrop-blur-2xl rounded-3xl p-6 border border-white/10 shadow-2xl space-y-4">
        <div className="flex items-center gap-2.5">
          <div className="p-2.5 rounded-2xl bg-indigo-500/20 border border-indigo-400/40 text-indigo-400">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-white tracking-tight">Usage & Screen Time Tracking</h2>
            <p className="text-xs text-slate-400">Duration & power drain since last unplugged and full charge</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          {/* Since last unplugged */}
          <div className="bg-white/5 border border-white/10 p-4 rounded-2xl space-y-2">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span className="uppercase text-[10px] tracking-wider">Since Unplugged</span>
              <Smartphone className="w-4 h-4 text-blue-400" />
            </div>
            <div className="text-2xl font-extrabold text-white font-mono">
              {formatDuration(batteryState.timeSinceUnpluggedSec)}
            </div>
            <div className="flex items-center justify-between text-xs text-slate-300 pt-1.5 border-t border-white/10">
              <span>Drain:</span>
              <span className="font-mono text-rose-300 font-semibold">
                -{batteryState.drainSinceUnpluggedPct}% ({batteryState.drainSinceUnpluggedMah} mAh)
              </span>
            </div>
          </div>

          {/* Since last full charge (100%) */}
          <div className="bg-white/5 border border-white/10 p-4 rounded-2xl space-y-2">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span className="uppercase text-[10px] tracking-wider">Since 100% Full Charge</span>
              <Battery className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="text-2xl font-extrabold text-white font-mono">
              {formatDuration(batteryState.timeSinceFullChargeSec)}
            </div>
            <div className="flex items-center justify-between text-xs text-slate-300 pt-1.5 border-t border-white/10">
              <span>Total Drain:</span>
              <span className="font-mono text-rose-300 font-semibold">
                -{batteryState.drainSinceFullChargePct}%
              </span>
            </div>
          </div>

          {/* Today's Screen-On Time (SOT) */}
          <div className="bg-white/5 border border-white/10 p-4 rounded-2xl space-y-2">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span className="uppercase text-[10px] tracking-wider">Screen Time (24h)</span>
              <Activity className="w-4 h-4 text-amber-400" />
            </div>
            <div className="text-2xl font-extrabold text-white font-mono text-amber-300">
              {formatDuration(batteryState.screenOnTimeTodaySec)}
            </div>
            <div className="flex items-center justify-between text-xs text-slate-300 pt-1.5 border-t border-white/10">
              <span>Standby:</span>
              <span className="font-mono text-slate-400">
                {formatDuration(batteryState.screenOffTimeTodaySec)}
              </span>
            </div>
          </div>
        </div>

        {/* 24-Hour Battery Level Timeline Graph */}
        <div className="bg-white/5 border border-white/10 p-5 rounded-2xl space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
              <TrendingDown className="w-4 h-4 text-blue-400" />
              24-Hour Battery Level & Screen Usage Timeline
            </span>
            <span className="text-[11px] font-mono text-slate-400">Hourly Telemetry</span>
          </div>

          <div className="h-28 w-full flex items-end justify-between gap-1 pt-4 px-1">
            {batteryState.twentyFourHourHistory.map((item, idx) => {
              const heightPct = Math.max(12, item.level);
              return (
                <div
                  key={idx}
                  className="flex-1 flex flex-col items-center gap-1 group relative h-full justify-end"
                >
                  <div className="absolute -top-10 opacity-0 group-hover:opacity-100 transition-opacity bg-slate-900 border border-white/10 px-2 py-1 rounded text-[10px] font-mono text-white pointer-events-none whitespace-nowrap z-20 shadow-lg">
                    {item.hour} • {item.level}% ({item.sotMinutes}m SOT)
                  </div>

                  <div
                    className={`w-full rounded-t-md transition-all duration-300 ${
                      item.charging
                        ? 'bg-gradient-to-t from-emerald-600 to-emerald-400'
                        : item.sotMinutes > 25
                        ? 'bg-gradient-to-t from-blue-600 to-blue-400'
                        : 'bg-white/10 group-hover:bg-white/20'
                    }`}
                    style={{ height: `${heightPct}%` }}
                  />
                  {idx % 4 === 0 && (
                    <span className="text-[9px] text-slate-400 font-mono -mb-4">
                      {item.hour.slice(0, 2)}h
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-between text-[11px] text-slate-400 pt-3 border-t border-white/10">
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-sm bg-emerald-400 inline-block" />
                Charging
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-sm bg-blue-400 inline-block" />
                Active Screen Drain
              </span>
              <span className="flex items-center gap-1">
                <span className="w-2.5 h-2.5 rounded-sm bg-white/20 inline-block" />
                Standby
              </span>
            </div>
            <span className="font-mono text-slate-400">Avg Drain: ~4.2%/hr</span>
          </div>
        </div>
      </div>

      {/* Section 4: Estimated Remaining Battery Life by Workload */}
      <div className="bg-white/5 backdrop-blur-2xl rounded-3xl p-6 border border-white/10 shadow-2xl space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 rounded-2xl bg-purple-500/20 border border-purple-400/40 text-purple-400">
              <Activity className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white tracking-tight">
                Remaining Life & Workload Estimates
              </h2>
              <p className="text-xs text-slate-400">
                Calculated dynamically from {batteryState.level}% charge level
              </p>
            </div>
          </div>

          {batteryState.isCharging && batteryState.estimates.timeToFullMinutes && (
            <div className="bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 px-3.5 py-1.5 rounded-xl text-xs font-mono font-bold flex items-center gap-1.5 shadow-sm">
              <Zap className="w-3.5 h-3.5" />
              Full in ~{batteryState.estimates.timeToFullMinutes}m
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {/* Active Screen */}
          <div className="bg-white/5 border border-white/10 p-3.5 rounded-2xl text-center space-y-1 hover:bg-white/10 transition-colors">
            <div className="w-8 h-8 rounded-full bg-blue-500/20 border border-blue-400/30 text-blue-300 flex items-center justify-center mx-auto">
              <Smartphone className="w-4 h-4" />
            </div>
            <div className="text-xs text-slate-400 font-medium">Active Screen</div>
            <div className="text-sm font-bold font-mono text-white">
              {formatDuration(batteryState.estimates.activeScreenRemainingMinutes * 60)}
            </div>
            <div className="text-[10px] text-slate-500">Browsing & Chat</div>
          </div>

          {/* Standby */}
          <div className="bg-white/5 border border-white/10 p-3.5 rounded-2xl text-center space-y-1 hover:bg-white/10 transition-colors">
            <div className="w-8 h-8 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 flex items-center justify-center mx-auto">
              <Power className="w-4 h-4" />
            </div>
            <div className="text-xs text-slate-400 font-medium">Standby Idle</div>
            <div className="text-sm font-bold font-mono text-white">
              {formatDuration(batteryState.estimates.standbyRemainingMinutes * 60)}
            </div>
            <div className="text-[10px] text-slate-500">Screen Off</div>
          </div>

          {/* 3D Gaming */}
          <div className="bg-white/5 border border-white/10 p-3.5 rounded-2xl text-center space-y-1 hover:bg-white/10 transition-colors">
            <div className="w-8 h-8 rounded-full bg-rose-500/20 border border-rose-400/30 text-rose-300 flex items-center justify-center mx-auto">
              <Gamepad2 className="w-4 h-4" />
            </div>
            <div className="text-xs text-slate-400 font-medium">3D Gaming</div>
            <div className="text-sm font-bold font-mono text-white">
              {formatDuration(batteryState.estimates.gamingRemainingMinutes * 60)}
            </div>
            <div className="text-[10px] text-slate-500">High GPU load</div>
          </div>

          {/* Video Streaming */}
          <div className="bg-white/5 border border-white/10 p-3.5 rounded-2xl text-center space-y-1 hover:bg-white/10 transition-colors">
            <div className="w-8 h-8 rounded-full bg-amber-500/20 border border-amber-400/30 text-amber-300 flex items-center justify-center mx-auto">
              <Tv className="w-4 h-4" />
            </div>
            <div className="text-xs text-slate-400 font-medium">4K Video Stream</div>
            <div className="text-sm font-bold font-mono text-white">
              {formatDuration(batteryState.estimates.videoStreamingRemainingMinutes * 60)}
            </div>
            <div className="text-[10px] text-slate-500">YouTube / Netflix</div>
          </div>

          {/* GPS Navigation */}
          <div className="bg-white/5 border border-white/10 p-3.5 rounded-2xl text-center space-y-1 col-span-2 sm:col-span-1 hover:bg-white/10 transition-colors">
            <div className="w-8 h-8 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-indigo-300 flex items-center justify-center mx-auto">
              <NavIcon className="w-4 h-4" />
            </div>
            <div className="text-xs text-slate-400 font-medium">GPS Navigation</div>
            <div className="text-sm font-bold font-mono text-white">
              {formatDuration(batteryState.estimates.navigationRemainingMinutes * 60)}
            </div>
            <div className="text-[10px] text-slate-500">Maps & Cellular</div>
          </div>
        </div>

        {/* 80% Protect Limit Toggle */}
        <div className="bg-white/5 border border-white/10 p-4 rounded-2xl flex items-center justify-between">
          <div className="space-y-0.5">
            <div className="text-sm font-semibold text-white flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              Protect Battery (80% Charging Cap)
            </div>
            <div className="text-xs text-slate-400">
              Halts charging at 80% to prolong lithium cell lifespan up to 3x longer.
            </div>
          </div>

          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={batteryState.protectBattery80Limit}
              onChange={(e) =>
                setBatteryState((prev) => ({ ...prev, protectBattery80Limit: e.target.checked }))
              }
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-500" />
          </label>
        </div>
      </div>
    </div>
  );
};
