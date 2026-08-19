import React, { useState } from 'react';
import {
  LayoutGrid,
  Battery,
  BatteryCharging,
  Zap,
  ShieldCheck,
  Clock,
  Activity,
  Cpu,
  ArrowLeftRight,
  Sparkles,
  Layers,
  Smartphone,
  Sliders,
  Check,
  Download,
  Share2,
  Copy
} from 'lucide-react';
import { BatteryState, MaterialColorTheme } from '../types';
import confetti from 'canvas-confetti';

interface WidgetStudioProps {
  batteryState: BatteryState;
}

export const WidgetStudio: React.FC<WidgetStudioProps> = ({ batteryState }) => {
  const [selectedWidgetType, setSelectedWidgetType] = useState<
    'battery-pill' | 'telemetry-dashboard' | 'quick-converter' | 'dev-stats'
  >('battery-pill');
  const [selectedTheme, setSelectedTheme] = useState<MaterialColorTheme>('monet-blue');
  const [transparency, setTransparency] = useState<number>(35);
  const [showGlow, setShowGlow] = useState<boolean>(true);
  const [copiedCode, setCopiedCode] = useState<boolean>(false);

  // Quick converter inside widget state
  const [widgetConvVal, setWidgetConvVal] = useState<number>(100);
  const [widgetConvType, setWidgetConvType] = useState<'km-mi' | 'c-f' | 'kg-lb'>('km-mi');

  const getThemeClasses = (theme: MaterialColorTheme) => {
    switch (theme) {
      case 'emerald-green':
        return {
          accent: 'text-emerald-400',
          border: 'border-emerald-500/40',
          glow: 'shadow-[0_0_25px_rgba(16,185,129,0.35)]',
          gradient: 'from-emerald-500/20 to-teal-500/10',
          ring: 'ring-emerald-400',
        };
      case 'amber-sunset':
        return {
          accent: 'text-amber-400',
          border: 'border-amber-500/40',
          glow: 'shadow-[0_0_25px_rgba(245,158,11,0.35)]',
          gradient: 'from-amber-500/20 to-orange-500/10',
          ring: 'ring-amber-400',
        };
      case 'cyber-purple':
        return {
          accent: 'text-purple-400',
          border: 'border-purple-500/40',
          glow: 'shadow-[0_0_25px_rgba(168,85,247,0.35)]',
          gradient: 'from-purple-500/20 to-indigo-500/10',
          ring: 'ring-purple-400',
        };
      case 'frosted-crimson':
        return {
          accent: 'text-rose-400',
          border: 'border-rose-500/40',
          glow: 'shadow-[0_0_25px_rgba(244,63,94,0.35)]',
          gradient: 'from-rose-500/20 to-pink-500/10',
          ring: 'ring-rose-400',
        };
      case 'dark-slate':
        return {
          accent: 'text-slate-200',
          border: 'border-slate-600/40',
          glow: 'shadow-[0_0_25px_rgba(148,163,184,0.2)]',
          gradient: 'from-slate-700/30 to-slate-900/40',
          ring: 'ring-slate-400',
        };
      case 'monet-blue':
      default:
        return {
          accent: 'text-sky-400',
          border: 'border-sky-500/40',
          glow: 'shadow-[0_0_25px_rgba(56,189,248,0.35)]',
          gradient: 'from-sky-500/20 to-indigo-500/10',
          ring: 'ring-sky-400',
        };
    }
  };

  const themeStyle = getThemeClasses(selectedTheme);

  const handleTriggerAddWidget = () => {
    try {
      confetti({ particleCount: 50, spread: 70, origin: { y: 0.7 } });
    } catch {}
    alert(
      '🎉 Widget ready! In Android 15 & 16, long-press on your home screen, tap "Widgets" -> "VoltMatrix Toolkit" to pin this live widget.'
    );
  };

  return (
    <div className="space-y-6 pb-24 max-w-4xl mx-auto px-4">
      {/* Top Banner */}
      <div className="glass-panel rounded-3xl p-6 relative overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-2xl bg-fuchsia-500/20 border border-fuchsia-400/30 text-fuchsia-400">
              <LayoutGrid className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white tracking-tight">
                Android 15 / 16 Home Screen Widget Studio
              </h1>
              <p className="text-xs text-slate-400">
                Glanceable real-time battery, screen time & developer quick widgets
              </p>
            </div>
          </div>

          <button
            onClick={handleTriggerAddWidget}
            className="px-4 py-2 rounded-xl text-xs font-semibold bg-gradient-to-r from-sky-500 to-indigo-500 hover:from-sky-600 hover:to-indigo-600 text-white shadow-lg shadow-sky-500/30 flex items-center gap-1.5 self-start sm:self-auto transition-all"
          >
            <Download className="w-3.5 h-3.5" />
            Add to Android Home Screen
          </button>
        </div>

        {/* Customization controls */}
        <div className="mt-5 pt-4 border-t border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          {/* Widget Type Selector */}
          <div>
            <label className="text-slate-400 block mb-1.5 font-medium">Widget Type & Size</label>
            <div className="grid grid-cols-2 gap-1.5">
              {[
                { id: 'battery-pill', label: '2×2 Battery Pill' },
                { id: 'telemetry-dashboard', label: '4×2 Deep Telemetry' },
                { id: 'quick-converter', label: '4×1 Quick Convert' },
                { id: 'dev-stats', label: '4×2 Dev & Ping' },
              ].map((w) => (
                <button
                  key={w.id}
                  onClick={() => setSelectedWidgetType(w.id as any)}
                  className={`p-2 rounded-xl text-left border text-[11px] font-medium transition-all ${
                    selectedWidgetType === w.id
                      ? 'bg-sky-500/25 border-sky-400 text-white'
                      : 'bg-slate-800/40 border-slate-700/60 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {w.label}
                </button>
              ))}
            </div>
          </div>

          {/* Theme Palette */}
          <div>
            <label className="text-slate-400 block mb-1.5 font-medium">Material You Dynamic Theme</label>
            <div className="flex items-center gap-2 flex-wrap">
              {[
                { id: 'monet-blue', bg: 'bg-sky-500' },
                { id: 'emerald-green', bg: 'bg-emerald-500' },
                { id: 'amber-sunset', bg: 'bg-amber-500' },
                { id: 'cyber-purple', bg: 'bg-purple-500' },
                { id: 'frosted-crimson', bg: 'bg-rose-500' },
                { id: 'dark-slate', bg: 'bg-slate-600' },
              ].map((th) => (
                <button
                  key={th.id}
                  onClick={() => setSelectedTheme(th.id as any)}
                  className={`w-7 h-7 rounded-full ${th.bg} transition-all ${
                    selectedTheme === th.id ? 'ring-2 ring-white scale-110 shadow-lg' : 'opacity-70 hover:opacity-100'
                  }`}
                />
              ))}
            </div>
          </div>

          {/* Glass blur / transparency */}
          <div>
            <div className="flex justify-between text-slate-400 mb-1.5">
              <span>Glass Frosting:</span>
              <span className="font-mono text-white">{transparency}%</span>
            </div>
            <input
              type="range"
              min="10"
              max="90"
              value={transparency}
              onChange={(e) => setTransparency(Number(e.target.value))}
              className="w-full accent-sky-400 cursor-pointer"
            />
            <div className="flex items-center justify-between mt-2">
              <label className="text-[11px] text-slate-400 flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showGlow}
                  onChange={(e) => setShowGlow(e.target.checked)}
                  className="rounded accent-sky-400"
                />
                Ambient Neon Aura
              </label>
            </div>
          </div>
        </div>
      </div>

      {/* Android 15 & 16 Simulated Phone Home Screen Launcher Preview */}
      <div className="glass-panel rounded-3xl p-6 border border-white/10 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Smartphone className="w-4 h-4 text-sky-400" />
            <h2 className="text-sm font-bold text-white">Live Android 16 Home Screen Simulator</h2>
          </div>
          <span className="text-xs text-slate-400 font-mono">Real-time dynamic widget preview</span>
        </div>

        {/* The Phone Canvas */}
        <div className="max-w-md mx-auto aspect-[9/18.5] rounded-[40px] border-4 border-slate-800 bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 p-4 relative overflow-hidden shadow-2xl flex flex-col justify-between">
          {/* Top Notch / Status Bar */}
          <div className="flex items-center justify-between text-[11px] font-mono text-slate-300 px-2 pt-1">
            <span>09:41</span>
            <div className="w-16 h-3.5 bg-black rounded-full border border-slate-800 flex items-center justify-center">
              <div className="w-2 h-2 rounded-full bg-slate-900 border border-slate-700" />
            </div>
            <div className="flex items-center gap-1">
              <span>5G</span>
              <Battery className="w-3.5 h-3.5" />
            </div>
          </div>

          {/* Android 16 Date & Weather Header */}
          <div className="px-2 pt-2">
            <div className="text-xs text-slate-400 font-medium">Wednesday, Aug 19</div>
            <div className="text-lg font-bold text-white flex items-center gap-2">
              <span>24°C Sunny</span>
            </div>
          </div>

          {/* The Active Widget in Center */}
          <div className="my-auto py-2">
            {/* 1. 2x2 Battery Pill Widget */}
            {selectedWidgetType === 'battery-pill' && (
              <div
                className={`rounded-3xl p-4 transition-all duration-300 border ${themeStyle.border} ${
                  showGlow ? themeStyle.glow : ''
                } backdrop-blur-2xl`}
                style={{
                  backgroundColor: `rgba(15, 23, 42, ${transparency / 100})`,
                }}
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    {batteryState.isCharging ? (
                      <BatteryCharging className={`w-5 h-5 ${themeStyle.accent} animate-bounce`} />
                    ) : (
                      <Battery className={`w-5 h-5 ${themeStyle.accent}`} />
                    )}
                    <span className="text-xs font-bold text-white tracking-tight">VoltMatrix</span>
                  </div>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                    {batteryState.healthPercentage}% Health
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-3xl font-black font-mono text-white">
                      {batteryState.level}%
                    </div>
                    <div className="text-[10px] text-slate-400 mt-0.5">
                      {batteryState.isCharging
                        ? `${batteryState.wattageW.toFixed(1)}W Fast Charge`
                        : `${batteryState.estimates.activeScreenRemainingMinutes}m left`}
                    </div>
                  </div>

                  <div className="text-right text-[11px] font-mono space-y-0.5">
                    <div className="text-slate-300">{batteryState.temperatureC.toFixed(1)}°C</div>
                    <div className="text-sky-300">{batteryState.voltageV.toFixed(2)}V</div>
                    <div className="text-emerald-400 text-[10px]">Optimal PD</div>
                  </div>
                </div>
              </div>
            )}

            {/* 2. 4x2 Deep Telemetry Widget */}
            {selectedWidgetType === 'telemetry-dashboard' && (
              <div
                className={`rounded-3xl p-4 space-y-3 transition-all duration-300 border ${
                  themeStyle.border
                } ${showGlow ? themeStyle.glow : ''} backdrop-blur-2xl`}
                style={{
                  backgroundColor: `rgba(15, 23, 42, ${transparency / 100})`,
                }}
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-white flex items-center gap-1.5">
                    <Activity className={`w-4 h-4 ${themeStyle.accent}`} />
                    Battery & Screen Telemetry
                  </span>
                  <span className={`text-[10px] font-mono font-bold ${themeStyle.accent}`}>
                    {batteryState.level}%
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                  <div className="bg-black/30 p-2 rounded-xl">
                    <span className="text-slate-400 text-[10px] block">SOT Today</span>
                    <span className="text-white font-bold">4h 33m</span>
                  </div>
                  <div className="bg-black/30 p-2 rounded-xl">
                    <span className="text-slate-400 text-[10px] block">Unplugged</span>
                    <span className="text-white font-bold">4h 07m</span>
                  </div>
                  <div className="bg-black/30 p-2 rounded-xl">
                    <span className="text-slate-400 text-[10px] block">Speed</span>
                    <span className="text-emerald-400 font-bold">
                      {batteryState.isCharging ? `+${batteryState.wattageW.toFixed(1)}W` : '-1.8W'}
                    </span>
                  </div>
                  <div className="bg-black/30 p-2 rounded-xl">
                    <span className="text-slate-400 text-[10px] block">Charger Risk</span>
                    <span className="text-sky-300 font-bold">Safe (0.01V)</span>
                  </div>
                </div>
              </div>
            )}

            {/* 3. 4x1 Quick Unit Converter Widget */}
            {selectedWidgetType === 'quick-converter' && (
              <div
                className={`rounded-3xl p-3.5 space-y-2 transition-all duration-300 border ${
                  themeStyle.border
                } ${showGlow ? themeStyle.glow : ''} backdrop-blur-2xl`}
                style={{
                  backgroundColor: `rgba(15, 23, 42, ${transparency / 100})`,
                }}
              >
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-bold text-white flex items-center gap-1">
                    <ArrowLeftRight className={`w-3.5 h-3.5 ${themeStyle.accent}`} />
                    Quick Converter Tile
                  </span>
                  <div className="flex items-center gap-1 font-mono text-[9px]">
                    <button
                      onClick={() => setWidgetConvType('km-mi')}
                      className={`px-1.5 py-0.5 rounded ${
                        widgetConvType === 'km-mi' ? 'bg-sky-500 text-white' : 'text-slate-400'
                      }`}
                    >
                      km/mi
                    </button>
                    <button
                      onClick={() => setWidgetConvType('c-f')}
                      className={`px-1.5 py-0.5 rounded ${
                        widgetConvType === 'c-f' ? 'bg-sky-500 text-white' : 'text-slate-400'
                      }`}
                    >
                      °C/°F
                    </button>
                    <button
                      onClick={() => setWidgetConvType('kg-lb')}
                      className={`px-1.5 py-0.5 rounded ${
                        widgetConvType === 'kg-lb' ? 'bg-sky-500 text-white' : 'text-slate-400'
                      }`}
                    >
                      kg/lb
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between font-mono text-xs bg-black/40 p-2 rounded-xl">
                  <input
                    type="number"
                    value={widgetConvVal}
                    onChange={(e) => setWidgetConvVal(Number(e.target.value) || 0)}
                    className="w-16 bg-transparent text-white font-bold outline-none"
                  />
                  <span className="text-slate-400">
                    {widgetConvType === 'km-mi' ? 'km' : widgetConvType === 'c-f' ? '°C' : 'kg'}
                  </span>
                  <span className="text-sky-400 font-bold">=</span>
                  <span className="text-amber-300 font-bold">
                    {widgetConvType === 'km-mi'
                      ? (widgetConvVal * 0.621371).toFixed(1) + ' mi'
                      : widgetConvType === 'c-f'
                      ? ((widgetConvVal * 9) / 5 + 32).toFixed(1) + ' °F'
                      : (widgetConvVal * 2.20462).toFixed(1) + ' lb'}
                  </span>
                </div>
              </div>
            )}

            {/* 4. 4x2 Dev & Ping Widget */}
            {selectedWidgetType === 'dev-stats' && (
              <div
                className={`rounded-3xl p-4 space-y-2.5 transition-all duration-300 border ${
                  themeStyle.border
                } ${showGlow ? themeStyle.glow : ''} backdrop-blur-2xl`}
                style={{
                  backgroundColor: `rgba(15, 23, 42, ${transparency / 100})`,
                }}
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-white flex items-center gap-1.5">
                    <Cpu className={`w-4 h-4 ${themeStyle.accent}`} />
                    Android 16 Dev Stats
                  </span>
                  <span className="text-[10px] font-mono text-emerald-400">120 Hz</span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                  <div className="bg-black/30 p-2 rounded-xl">
                    <span className="text-slate-400 text-[10px] block">CPU Load</span>
                    <span className="text-sky-300 font-bold">24% (8-Cores)</span>
                  </div>
                  <div className="bg-black/30 p-2 rounded-xl">
                    <span className="text-slate-400 text-[10px] block">RAM Heap</span>
                    <span className="text-purple-300 font-bold">48 / 2048 MB</span>
                  </div>
                  <div className="bg-black/30 p-2 rounded-xl">
                    <span className="text-slate-400 text-[10px] block">16KB Align</span>
                    <span className="text-emerald-400 font-bold">PASS (VTS 16)</span>
                  </div>
                  <div className="bg-black/30 p-2 rounded-xl">
                    <span className="text-slate-400 text-[10px] block">Ping RTT</span>
                    <span className="text-amber-300 font-bold">18 ms</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Android Bottom App Dock Simulation */}
          <div className="space-y-3 pb-2">
            {/* Google Search Bar */}
            <div className="glass-card rounded-full px-3 py-1.5 flex items-center justify-between text-xs text-slate-400">
              <div className="flex items-center gap-2">
                <span className="text-sky-400 font-bold">G</span>
                <span>Search apps & web...</span>
              </div>
              <div className="w-2.5 h-2.5 rounded-full bg-slate-500" />
            </div>

            {/* 4 App Icons */}
            <div className="flex items-center justify-around px-2">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-sky-500 to-indigo-500 flex items-center justify-center text-white shadow-md">
                <Zap className="w-5 h-5" />
              </div>
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-emerald-500 to-teal-500 flex items-center justify-center text-white shadow-md">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-amber-500 to-orange-500 flex items-center justify-center text-white shadow-md">
                <ArrowLeftRight className="w-5 h-5" />
              </div>
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-purple-500 to-pink-500 flex items-center justify-center text-white shadow-md">
                <Cpu className="w-5 h-5" />
              </div>
            </div>

            {/* Navigation Home Bar */}
            <div className="w-28 h-1 bg-slate-600 rounded-full mx-auto" />
          </div>
        </div>
      </div>
    </div>
  );
};
