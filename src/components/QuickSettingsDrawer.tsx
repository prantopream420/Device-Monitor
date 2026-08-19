import React, { useState } from 'react';
import {
  X,
  Zap,
  BatteryCharging,
  Moon,
  Sun,
  ShieldCheck,
  Smartphone,
  Cpu,
  Layers,
  Flame,
  Volume2,
  VolumeX,
  Sliders,
  AlertTriangle,
  RotateCcw
} from 'lucide-react';
import { BatteryState } from '../types';

interface QuickSettingsDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  batteryState: BatteryState;
  setBatteryState: React.Dispatch<React.SetStateAction<BatteryState>>;
  onOpenDevTab: () => void;
}

export const QuickSettingsDrawer: React.FC<QuickSettingsDrawerProps> = ({
  isOpen,
  onClose,
  batteryState,
  setBatteryState,
  onOpenDevTab,
}) => {
  const [flashlightOn, setFlashlightOn] = useState(false);
  const [batterySaver, setBatterySaver] = useState(false);
  const [nightLight, setNightLight] = useState(false);
  const [refresh120Hz, setRefresh120Hz] = useState(true);

  if (!isOpen) return null;

  const handleToggleBatterySaver = () => {
    setBatterySaver(!batterySaver);
    if (!batterySaver) {
      setRefresh120Hz(false);
    } else {
      setRefresh120Hz(true);
    }
  };

  const handleToggleFlashlight = () => {
    setFlashlightOn(!flashlightOn);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center p-4 bg-black/60 backdrop-blur-md animate-fadeIn">
      <div className="w-full max-w-xl glass-panel rounded-3xl p-6 border border-white/20 shadow-2xl space-y-5 animate-scaleUp">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-sky-400 animate-pulse" />
            <h2 className="text-base font-bold text-white tracking-tight">
              Android 16 Quick Settings & Simulator Controls
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white transition-all"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Quick Tiles Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {/* Tile 1: Flashlight */}
          <button
            onClick={handleToggleFlashlight}
            className={`p-3 rounded-2xl flex flex-col items-center justify-center gap-1.5 transition-all border ${
              flashlightOn
                ? 'bg-amber-500 text-slate-950 font-bold border-amber-300 shadow-lg shadow-amber-500/30'
                : 'bg-slate-800/70 text-slate-300 border-slate-700 hover:bg-slate-700/80'
            }`}
          >
            <Sun className="w-5 h-5" />
            <span className="text-xs">Flashlight</span>
            <span className="text-[10px] opacity-80">{flashlightOn ? 'ON' : 'OFF'}</span>
          </button>

          {/* Tile 2: Battery Saver */}
          <button
            onClick={handleToggleBatterySaver}
            className={`p-3 rounded-2xl flex flex-col items-center justify-center gap-1.5 transition-all border ${
              batterySaver
                ? 'bg-emerald-500 text-slate-950 font-bold border-emerald-300 shadow-lg shadow-emerald-500/30'
                : 'bg-slate-800/70 text-slate-300 border-slate-700 hover:bg-slate-700/80'
            }`}
          >
            <Zap className="w-5 h-5" />
            <span className="text-xs">Battery Saver</span>
            <span className="text-[10px] opacity-80">{batterySaver ? 'Active (60Hz)' : 'Standard'}</span>
          </button>

          {/* Tile 3: 120Hz Smooth Motion */}
          <button
            onClick={() => setRefresh120Hz(!refresh120Hz)}
            className={`p-3 rounded-2xl flex flex-col items-center justify-center gap-1.5 transition-all border ${
              refresh120Hz
                ? 'bg-sky-500 text-slate-950 font-bold border-sky-300 shadow-lg shadow-sky-500/30'
                : 'bg-slate-800/70 text-slate-300 border-slate-700 hover:bg-slate-700/80'
            }`}
          >
            <Layers className="w-5 h-5" />
            <span className="text-xs">120 Hz Motion</span>
            <span className="text-[10px] opacity-80">{refresh120Hz ? '120 Hz' : '60 Hz'}</span>
          </button>

          {/* Tile 4: Night Light */}
          <button
            onClick={() => setNightLight(!nightLight)}
            className={`p-3 rounded-2xl flex flex-col items-center justify-center gap-1.5 transition-all border ${
              nightLight
                ? 'bg-amber-600 text-white font-bold border-amber-400 shadow-lg shadow-amber-600/30'
                : 'bg-slate-800/70 text-slate-300 border-slate-700 hover:bg-slate-700/80'
            }`}
          >
            <Moon className="w-5 h-5" />
            <span className="text-xs">Night Light</span>
            <span className="text-[10px] opacity-80">{nightLight ? '3200K Warm' : '6500K'}</span>
          </button>
        </div>

        {/* Hardware & Safety Simulation Sliders */}
        <div className="glass-card p-4 rounded-2xl space-y-3 border border-white/10">
          <span className="text-xs font-bold text-white flex items-center gap-1.5">
            <Sliders className="w-4 h-4 text-sky-400" />
            Live Hardware & Telemetry Simulator
          </span>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            {/* Battery Level Adjuster */}
            <div className="space-y-1">
              <div className="flex justify-between text-slate-300">
                <span>Battery Level:</span>
                <span className="font-mono font-bold text-sky-300">{batteryState.level}%</span>
              </div>
              <input
                type="range"
                min="1"
                max="100"
                value={batteryState.level}
                onChange={(e) =>
                  setBatteryState((prev) => ({ ...prev, level: Number(e.target.value) }))
                }
                className="w-full accent-sky-400 cursor-pointer"
              />
            </div>

            {/* Temperature Adjuster */}
            <div className="space-y-1">
              <div className="flex justify-between text-slate-300">
                <span>Battery Temp:</span>
                <span
                  className={`font-mono font-bold ${
                    batteryState.temperatureC >= 41
                      ? 'text-rose-400'
                      : batteryState.temperatureC >= 36
                      ? 'text-amber-300'
                      : 'text-emerald-400'
                  }`}
                >
                  {batteryState.temperatureC.toFixed(1)}°C
                </span>
              </div>
              <input
                type="range"
                min="20"
                max="50"
                step="0.5"
                value={batteryState.temperatureC}
                onChange={(e) =>
                  setBatteryState((prev) => ({ ...prev, temperatureC: Number(e.target.value) }))
                }
                className="w-full accent-rose-400 cursor-pointer"
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-slate-700 text-xs">
            <button
              onClick={() => {
                onClose();
                onOpenDevTab();
              }}
              className="text-sky-400 hover:text-sky-300 flex items-center gap-1 font-medium"
            >
              <Cpu className="w-3.5 h-3.5" />
              Open Full Dev Diagnostics Panel
            </button>

            <span className="text-[11px] text-slate-500 font-mono">
              Build AP2A.260805.004.A1
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
