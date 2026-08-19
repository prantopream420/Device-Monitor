import React, { useState } from 'react';
import {
  Zap,
  ShieldCheck,
  AlertTriangle,
  RefreshCw,
  CheckCircle2,
  BatteryCharging,
  Flame,
  Activity,
  Radio,
  Sliders
} from 'lucide-react';
import { BatteryState } from '../types';
import { evaluateChargerSafety } from '../utils/batteryEngine';
import { haptics } from '../utils/haptics';

interface ChargingDashboardProps {
  batteryState: BatteryState;
  setBatteryState: React.Dispatch<React.SetStateAction<BatteryState>>;
}

export const ChargingDashboard: React.FC<ChargingDashboardProps> = ({
  batteryState,
  setBatteryState,
}) => {
  const [isRunningDiagnostic, setIsRunningDiagnostic] = useState(false);
  const [diagnosticProgress, setDiagnosticProgress] = useState(0);
  const [diagnosticReport, setDiagnosticReport] = useState<string | null>(null);

  const handleToggleCharging = () => {
    haptics.trigger('medium');
    setBatteryState((prev) => {
      const nextIsCharging = !prev.isCharging;
      const nextType = nextIsCharging ? 'PD_PPS' : 'DISCHARGING';
      const nextCurrent = nextIsCharging ? 4250 : -420;
      const nextWattage = nextIsCharging ? 28.5 : 0;
      const nextVoltage = nextIsCharging ? 4.28 : 3.98;
      const safety = evaluateChargerSafety(
        nextType,
        nextVoltage,
        nextWattage,
        prev.temperatureC,
        nextIsCharging
      );

      return {
        ...prev,
        isCharging: nextIsCharging,
        chargerType: nextType,
        chargingCurrentMa: nextCurrent,
        wattageW: nextWattage,
        voltageV: nextVoltage,
        chargerSafetyStatus: safety.status,
        chargerSafetyDetails: safety.details,
      };
    });
  };

  const handleSelectChargerType = (type: BatteryState['chargerType']) => {
    haptics.trigger('selection');
    let wattage = 18;
    let current = 2500;
    let voltage = 4.15;

    if (type === 'PD_PPS') {
      wattage = 65.0;
      current = 6200;
      voltage = 4.35;
    } else if (type === 'SUPERVOOC') {
      wattage = 80.0;
      current = 7500;
      voltage = 4.4;
    } else if (type === 'WIRELESS_QI2') {
      wattage = 15.0;
      current = 2100;
      voltage = 4.1;
    }

    const safety = evaluateChargerSafety(type, voltage, wattage, batteryState.temperatureC, true);

    setBatteryState((prev) => ({
      ...prev,
      isCharging: true,
      chargerType: type,
      wattageW: wattage,
      chargingCurrentMa: current,
      voltageV: voltage,
      chargerSafetyStatus: safety.status,
      chargerSafetyDetails: safety.details,
    }));
  };

  const handleSimulateDangerousCharger = () => {
    haptics.trigger('warning');
    const safety = evaluateChargerSafety('STANDARD_SLOW', 5.4, 45, 46.5, true);
    setBatteryState((prev) => ({
      ...prev,
      isCharging: true,
      chargerType: 'STANDARD_SLOW',
      voltageV: 5.4,
      wattageW: 42.0,
      chargingCurrentMa: 8100,
      temperatureC: 46.5,
      chargerSafetyStatus: 'POTENTIALLY_HARMFUL',
      chargerSafetyDetails: {
        title: '⚠️ Harmful / Unstable High-Ripple Power Detected',
        description:
          'Dangerous 140mV ripple oscillations and severe overvoltage (+1.1V). High probability of accelerated lithium plating, dendrite growth, and thermal runaway!',
        voltageRippleMv: 142,
        thermalRisk: 'High',
        protocolRecommendation: 'Disconnect immediately and use a certified USB-IF PPS charger.',
      },
    }));
  };

  const handleRunDiagnostic = () => {
    haptics.trigger('light');
    setIsRunningDiagnostic(true);
    setDiagnosticProgress(0);
    setDiagnosticReport(null);

    let progress = 0;
    const interval = setInterval(() => {
      progress += 10;
      setDiagnosticProgress(progress);
      if (progress % 30 === 0) {
        haptics.trigger('light');
      }

      if (progress >= 100) {
        clearInterval(interval);
        setIsRunningDiagnostic(false);
        haptics.trigger('success');
        if (batteryState.chargerSafetyStatus === 'POTENTIALLY_HARMFUL') {
          setDiagnosticReport(
            '⚠️ Diagnostic Complete: High voltage harmonics and thermal distress detected. Replace charger.'
          );
        } else {
          setDiagnosticReport(
            '✅ Diagnostic Complete: Clean DC wave, low ripple (<35mV), temperature stable. Charger is 100% safe.'
          );
        }
      }
    }, 180);
  };

  const getSafetyBadge = () => {
    if (!batteryState.isCharging) {
      return {
        label: 'Discharging (On Battery Power)',
        bg: 'bg-white/5 border-white/10 text-slate-300',
        icon: BatteryCharging,
      };
    }
    if (batteryState.chargerSafetyStatus === 'OPTIMAL') {
      return {
        label: 'Safe & Optimal Fast Charging',
        bg: 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300',
        icon: CheckCircle2,
      };
    }
    if (batteryState.chargerSafetyStatus === 'MODERATE_WARM') {
      return {
        label: 'Acceptable / Slightly Warm',
        bg: 'bg-amber-500/10 border-amber-500/30 text-amber-300',
        icon: Flame,
      };
    }
    return {
      label: 'POTENTIALLY HARMFUL / UNSAFE CHARGER',
      bg: 'bg-rose-500/20 border-rose-500/40 text-rose-300 animate-pulse',
      icon: AlertTriangle,
    };
  };

  const safetyBadge = getSafetyBadge();
  const SafetyIcon = safetyBadge.icon;

  return (
    <div className="space-y-6 pb-28 max-w-4xl mx-auto px-4 animate-fadeIn">
      {/* Header Banner */}
      <div className="bg-white/5 backdrop-blur-2xl border border-white/10 rounded-3xl p-6 relative overflow-hidden shadow-2xl">
        <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 rounded-full bg-blue-500/10 blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 -ml-16 -mb-16 w-64 h-64 rounded-full bg-emerald-500/10 blur-3xl pointer-events-none" />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-2xl bg-blue-500/20 border border-blue-400/40 text-blue-400">
              <Zap className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold text-white tracking-tight">
                  Charging Speed & Safety Analyzer
                </h1>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-semibold uppercase tracking-wider ${
                    batteryState.isCharging
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                      : 'bg-slate-800 text-slate-400 border border-slate-700'
                  }`}
                >
                  {batteryState.isCharging ? 'Plugged In' : 'Discharging'}
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Real-time mA current, wattage curve, voltage ripple scanner & charger harm detection
              </p>
            </div>
          </div>

          <button
            id="btn-toggle-charging"
            onClick={handleToggleCharging}
            className={`px-4 py-2.5 rounded-2xl text-xs font-bold flex items-center justify-center gap-2 transition-all border shadow-lg ${
              batteryState.isCharging
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40 hover:bg-emerald-500/30'
                : 'bg-blue-600 hover:bg-blue-500 text-white border-blue-400/50 shadow-blue-500/25'
            }`}
          >
            <BatteryCharging className="w-4 h-4" />
            {batteryState.isCharging ? 'Unplug Cable' : 'Plug In Charger'}
          </button>
        </div>

        {/* Live Power Metrics Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6">
          <div className="bg-white/5 border border-white/10 p-3.5 rounded-2xl">
            <div className="text-slate-400 text-xs flex items-center justify-between">
              <span>Live Current</span>
              <Activity className="w-3.5 h-3.5 text-blue-400" />
            </div>
            <div className="text-2xl font-bold font-mono text-white mt-1">
              {batteryState.isCharging ? `+${batteryState.chargingCurrentMa.toLocaleString()}` : `${batteryState.chargingCurrentMa}`}
              <span className="text-xs font-normal text-slate-400 ml-1">mA</span>
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5">Amperage flow rate</div>
          </div>

          <div className="bg-white/5 border border-white/10 p-3.5 rounded-2xl">
            <div className="text-slate-400 text-xs flex items-center justify-between">
              <span>Charging Power</span>
              <Zap className="w-3.5 h-3.5 text-emerald-400" />
            </div>
            <div className="text-2xl font-bold font-mono text-emerald-400 mt-1">
              {batteryState.wattageW.toFixed(1)}
              <span className="text-xs font-normal text-slate-400 ml-1">Watts</span>
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5">Live wattage delivery</div>
          </div>

          <div className="bg-white/5 border border-white/10 p-3.5 rounded-2xl">
            <div className="text-slate-400 text-xs flex items-center justify-between">
              <span>Cell Voltage</span>
              <Radio className="w-3.5 h-3.5 text-amber-400" />
            </div>
            <div className="text-2xl font-bold font-mono text-amber-300 mt-1">
              {batteryState.voltageV.toFixed(2)}
              <span className="text-xs font-normal text-slate-400 ml-1">V</span>
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5">Target: 4.20V ~ 4.40V</div>
          </div>

          <div className="bg-white/5 border border-white/10 p-3.5 rounded-2xl">
            <div className="text-slate-400 text-xs flex items-center justify-between">
              <span>Thermal Level</span>
              <Flame className="w-3.5 h-3.5 text-rose-400" />
            </div>
            <div
              className={`text-2xl font-bold font-mono mt-1 ${
                batteryState.temperatureC >= 41
                  ? 'text-rose-400'
                  : batteryState.temperatureC >= 36
                  ? 'text-amber-300'
                  : 'text-emerald-300'
              }`}
            >
              {batteryState.temperatureC.toFixed(1)}°C
            </div>
            <div className="text-[10px] text-slate-400 mt-0.5">
              {batteryState.temperatureC >= 41 ? 'Overheating!' : 'Optimal Range'}
            </div>
          </div>
        </div>
      </div>

      {/* Charger Safety & Harm Assessment */}
      <div className="bg-white/5 backdrop-blur-2xl rounded-3xl p-6 border border-white/10 shadow-2xl space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 rounded-2xl bg-blue-500/20 border border-blue-400/40 text-blue-400">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white tracking-tight">
                Charger Safety & Battery Harm Check
              </h2>
              <p className="text-xs text-slate-400">
                Detects whether connected charger poses health risks to battery cells
              </p>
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
                  <span className="font-bold text-white">
                    {batteryState.chargerSafetyDetails.voltageRippleMv} mV (Safe &lt; 50mV)
                  </span>
                </div>
                <div className="bg-black/30 p-2.5 rounded-xl border border-white/5">
                  <span className="text-slate-400 block text-[10px] uppercase">Thermal Risk</span>
                  <span
                    className={`font-bold ${
                      batteryState.chargerSafetyDetails.thermalRisk === 'High'
                        ? 'text-rose-400'
                        : 'text-emerald-400'
                    }`}
                  >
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
              <span>Scanning electrical noise & ripple harmonics...</span>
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
    </div>
  );
};
