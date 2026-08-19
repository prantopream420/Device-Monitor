import React, { useState } from 'react';
import {
  Battery,
  BatteryCharging,
  ShieldCheck,
  Clock,
  Flame,
  Activity,
  Smartphone,
  Gamepad2,
  Tv,
  Navigation as NavIcon,
  TrendingDown,
  Power,
  Zap,
  Sliders
} from 'lucide-react';
import { BatteryState } from '../types';
import { haptics } from '../utils/haptics';

interface BatteryDashboardProps {
  batteryState: BatteryState;
  setBatteryState: React.Dispatch<React.SetStateAction<BatteryState>>;
  onGoToCharging?: () => void;
}

export const BatteryDashboard: React.FC<BatteryDashboardProps> = ({
  batteryState,
  setBatteryState,
  onGoToCharging,
}) => {
  const [tempUnit, setTempUnit] = useState<'C' | 'F'>('C');

  const formatDuration = (seconds: number) => {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    if (hrs === 0) return `${mins}m`;
    return `${hrs}h ${mins.toString().padStart(2, '0')}m`;
  };

  const currentTemp =
    tempUnit === 'C'
      ? `${batteryState.temperatureC.toFixed(1)}°C`
      : `${((batteryState.temperatureC * 9) / 5 + 32).toFixed(1)}°F`;

  return (
    <div className="space-y-6 pb-28 max-w-5xl mx-auto px-4 animate-fadeIn">
      {/* Top Banner: Frosted 3-Card Glass Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Card 1: Battery Capacity */}
        <div className="bg-white/5 backdrop-blur-2xl border border-white/10 rounded-3xl p-6 flex flex-col items-center justify-center relative overflow-hidden shadow-2xl">
          <div className="absolute inset-0 bg-blue-500/5 pointer-events-none" />
          <div className="relative z-10 text-center w-full">
            <div className="text-5xl font-extrabold mb-1 font-mono text-transparent bg-clip-text bg-gradient-to-b from-white to-slate-300">
              {batteryState.level}%
            </div>
            <div className="text-xs uppercase tracking-widest text-blue-400 font-semibold">
              Current Level
            </div>
            <div className="mt-2 text-xs text-slate-400 font-mono">
              Est: {formatDuration(batteryState.estimates.activeScreenRemainingMinutes * 60)} active remaining
            </div>

            <div className="flex items-center justify-center gap-2 mt-4">
              <button
                onClick={() => {
                  haptics.trigger('light');
                  setTempUnit(tempUnit === 'C' ? 'F' : 'C');
                }}
                className="px-3 py-1.5 rounded-xl text-xs font-mono bg-white/10 hover:bg-white/20 text-slate-200 border border-white/10 transition-colors"
                title="Toggle Temperature Unit"
              >
                Unit: {tempUnit === 'C' ? '°C' : '°F'}
              </button>

              {onGoToCharging && (
                <button
                  onClick={() => {
                    haptics.trigger('selection');
                    onGoToCharging();
                  }}
                  className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-blue-600/30 hover:bg-blue-600/50 text-blue-300 border border-blue-400/40 transition-colors flex items-center gap-1"
                >
                  <Zap className="w-3.5 h-3.5" />
                  Speed Details
                </button>
              )}
            </div>
          </div>

          {/* Bottom progress bar */}
          <div
            className="absolute bottom-0 left-0 h-1.5 bg-gradient-to-r from-blue-500 to-indigo-500 transition-all duration-700"
            style={{ width: `${batteryState.level}%` }}
          />
        </div>

        {/* Card 2: Battery Health % & Cycles */}
        <div className="bg-white/5 backdrop-blur-2xl border border-white/10 rounded-3xl p-6 flex flex-col justify-between shadow-2xl relative overflow-hidden">
          <div>
            <h3 className="text-xs uppercase tracking-widest text-slate-400 mb-2 font-semibold">
              Battery Health
            </h3>
            <div className="flex items-baseline gap-2">
              <span className="text-4xl font-bold font-mono text-emerald-400">
                {batteryState.healthPercentage}%
              </span>
              <span className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
                Excellent
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-2 leading-relaxed font-mono">
              Capacity: {batteryState.estimatedCapacityMah} / {batteryState.designCapacityMah} mAh ({batteryState.cycleCount} charge cycles)
            </p>
          </div>

          <div className="mt-3 p-2.5 rounded-xl bg-white/5 border border-white/10 flex items-center justify-between text-xs font-mono text-slate-300">
            <span>Cell Degradation:</span>
            <span className="text-emerald-300 font-bold">
              {(100 - batteryState.healthPercentage).toFixed(1)}% (Minimal)
            </span>
          </div>
        </div>

        {/* Card 3: Dual Cell Status & Temp */}
        <div className="bg-white/5 backdrop-blur-2xl border border-white/10 rounded-3xl p-6 flex flex-col justify-between shadow-2xl relative overflow-hidden">
          <div>
            <h3 className="text-xs uppercase tracking-widest text-slate-400 mb-2 font-semibold">
              Cell Temperature & Volts
            </h3>
            <div className="text-4xl font-bold font-mono text-white">
              {currentTemp}
            </div>
            <p className="text-[11px] text-slate-400 mt-2">
              Voltage: <span className="font-mono text-blue-300">{batteryState.voltageV.toFixed(2)}V</span> • Dual-Cell Series Architecture
            </p>
          </div>

          <div className="mt-3 p-2.5 rounded-xl bg-white/5 border border-white/10 flex items-center justify-between text-xs font-mono text-slate-300">
            <span>Thermal State:</span>
            <span className={batteryState.temperatureC >= 41 ? 'text-rose-400 font-bold' : batteryState.temperatureC >= 36 ? 'text-amber-300' : 'text-emerald-300'}>
              {batteryState.temperatureC >= 41 ? 'Warm/Throttling' : 'Optimal Safe'}
            </span>
          </div>
        </div>
      </div>

      {/* Screen Time & Usage Tracking */}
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

      {/* Remaining Life & Workload Estimates */}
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
              onChange={(e) => {
                haptics.trigger('medium');
                setBatteryState((prev) => ({ ...prev, protectBattery80Limit: e.target.checked }));
              }}
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-500" />
          </label>
        </div>
      </div>
    </div>
  );
};
