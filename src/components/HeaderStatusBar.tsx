import React, { useState, useEffect } from 'react';
import { Wifi, Battery, BatteryCharging, Zap, Settings, ShieldCheck, ShieldAlert, Cpu } from 'lucide-react';
import { BatteryState } from '../types';

interface HeaderStatusBarProps {
  batteryState: BatteryState;
  onOpenQuickSettings: () => void;
  onOpenDevDiagnostics: () => void;
}

export const HeaderStatusBar: React.FC<HeaderStatusBarProps> = ({
  batteryState,
  onOpenQuickSettings,
  onOpenDevDiagnostics,
}) => {
  const [timeStr, setTimeStr] = useState<string>('');

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setTimeStr(
        now.toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
        })
      );
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <header className="sticky top-0 z-40 w-full px-4 pt-3 pb-2 transition-all">
      <div className="mx-auto max-w-4xl bg-white/5 backdrop-blur-2xl border border-white/10 rounded-2xl px-4 py-2.5 flex items-center justify-between shadow-2xl">
        {/* Left: Clock & Android 16 badge */}
        <div className="flex items-center gap-2.5">
          <span className="text-sm font-semibold tracking-wider text-white font-mono">
            {timeStr || '12:00'}
          </span>
          <div
            onClick={onOpenDevDiagnostics}
            className="flex items-center gap-1.5 cursor-pointer bg-blue-500/25 hover:bg-blue-500/35 border border-blue-400/40 px-2.5 py-0.5 rounded-full text-[10px] font-mono uppercase tracking-widest text-blue-300 transition-colors shadow-sm"
            title="Android 15 / 16 Dev System Diagnostics"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse" />
            <span>Android 16 Active</span>
          </div>
        </div>

        {/* Center: Dynamic Island / Camera Punch simulation */}
        <div className="hidden sm:flex items-center gap-2 bg-white/5 backdrop-blur-md border border-white/10 px-3.5 py-1 rounded-full text-xs text-slate-300 shadow-inner">
          <div className="w-2 h-2 rounded-full bg-black/80 border border-white/20 shadow-sm" />
          {batteryState.isCharging ? (
            <span className="text-[11px] text-emerald-400 font-mono flex items-center gap-1">
              <Zap className="w-3 h-3 text-emerald-400 animate-pulse" />
              {batteryState.wattageW.toFixed(1)}W Charging
            </span>
          ) : (
            <span className="text-[11px] text-slate-300 font-mono">
              {batteryState.level}% Battery
            </span>
          )}
        </div>

        {/* Right: Network, Battery & Quick Settings Toggle */}
        <div className="flex items-center gap-2.5 text-xs text-slate-200 font-mono">
          <div className="flex items-center gap-1 text-[11px] text-slate-300 bg-white/5 px-2.5 py-0.5 rounded-full border border-white/10">
            <span className="text-[10px] font-bold text-blue-400">5G</span>
            <Wifi className="w-3.5 h-3.5 text-slate-300" />
          </div>

          {/* Battery status icon */}
          <div
            className={`flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-xs font-semibold ${
              batteryState.isCharging
                ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-300 shadow-[0_0_15px_rgba(16,185,129,0.25)]'
                : batteryState.level <= 20
                ? 'bg-rose-500/20 border-rose-400/40 text-rose-300'
                : 'bg-white/10 border-white/15 text-slate-200'
            }`}
          >
            {batteryState.isCharging ? (
              <BatteryCharging className="w-3.5 h-3.5 text-emerald-400 animate-bounce" />
            ) : (
              <Battery className="w-3.5 h-3.5" />
            )}
            <span>{batteryState.level}%</span>
          </div>

          {/* Quick Settings Drawer trigger */}
          <button
            id="btn-quick-settings"
            onClick={onOpenQuickSettings}
            className="p-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-slate-200 hover:text-white transition-all active:scale-95 shadow-sm"
            title="Open Quick Settings & Hardware Simulator"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
};
