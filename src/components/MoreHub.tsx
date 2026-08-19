import React, { useState } from 'react';
import {
  ArrowLeftRight,
  Calculator,
  LayoutGrid,
  Sliders,
  Package,
  ArrowRight,
  Sparkles,
  Shield,
  Layers,
  Zap,
  ChevronLeft
} from 'lucide-react';
import { MoreSubView, BatteryState } from '../types';
import { UnitConverter } from './UnitConverter';
import { OfflineCalculator } from './OfflineCalculator';
import { WidgetStudio } from './WidgetStudio';
import { ApkDownloadModal } from './ApkDownloadModal';
import { haptics } from '../utils/haptics';

interface MoreHubProps {
  batteryState: BatteryState;
  onOpenQuickSettings: () => void;
}

export const MoreHub: React.FC<MoreHubProps> = ({
  batteryState,
  onOpenQuickSettings,
}) => {
  const [subView, setSubView] = useState<MoreSubView>('hub');

  const handleSelectSubView = (view: MoreSubView) => {
    haptics.trigger('selection');
    setSubView(view);
  };

  const handleBackToHub = () => {
    haptics.trigger('light');
    setSubView('hub');
  };

  // Sub-view renderings
  if (subView === 'converter') {
    return (
      <div className="space-y-4">
        <div className="max-w-4xl mx-auto px-4">
          <button
            onClick={handleBackToHub}
            className="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-white/10 hover:bg-white/20 text-slate-200 border border-white/10 flex items-center gap-1.5 transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
            Back to More Tools
          </button>
        </div>
        <UnitConverter />
      </div>
    );
  }

  if (subView === 'calculator') {
    return (
      <div className="space-y-4">
        <div className="max-w-4xl mx-auto px-4">
          <button
            onClick={handleBackToHub}
            className="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-white/10 hover:bg-white/20 text-slate-200 border border-white/10 flex items-center gap-1.5 transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
            Back to More Tools
          </button>
        </div>
        <OfflineCalculator />
      </div>
    );
  }

  if (subView === 'widgets') {
    return (
      <div className="space-y-4">
        <div className="max-w-4xl mx-auto px-4">
          <button
            onClick={handleBackToHub}
            className="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-white/10 hover:bg-white/20 text-slate-200 border border-white/10 flex items-center gap-1.5 transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
            Back to More Tools
          </button>
        </div>
        <WidgetStudio batteryState={batteryState} />
      </div>
    );
  }

  if (subView === 'apk') {
    return <ApkDownloadModal onClose={handleBackToHub} />;
  }

  // Primary Hub Menu
  return (
    <div className="space-y-6 pb-28 max-w-4xl mx-auto px-4 animate-fadeIn">
      {/* Header Banner */}
      <div className="bg-white/5 backdrop-blur-3xl border border-white/10 rounded-3xl p-6 relative overflow-hidden shadow-2xl">
        <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 rounded-full bg-indigo-500/15 blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 -ml-16 -mb-16 w-64 h-64 rounded-full bg-blue-500/15 blur-3xl pointer-events-none" />

        <div className="flex items-center gap-3.5">
          <div className="p-3.5 rounded-2xl bg-blue-500/20 border border-blue-400/40 text-blue-300">
            <LayoutGrid className="w-7 h-7" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white tracking-tight">
              Tools, Converters & APK Hub
            </h1>
            <p className="text-xs text-slate-400">
              Offline scientific calculators, high-precision unit conversions, home screen widget studio & APK installer
            </p>
          </div>
        </div>
      </div>

      {/* Grid of Tool Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Card 1: Unit Converter & Measurements */}
        <button
          id="btn-open-converters"
          onClick={() => handleSelectSubView('converter')}
          className="group text-left bg-white/5 hover:bg-white/10 backdrop-blur-2xl border border-white/10 hover:border-white/25 rounded-3xl p-5 transition-all shadow-xl flex flex-col justify-between"
        >
          <div className="flex items-start justify-between">
            <div className="p-3 rounded-2xl bg-amber-500/20 border border-amber-400/30 text-amber-300 group-hover:scale-105 transition-transform">
              <ArrowLeftRight className="w-6 h-6" />
            </div>
            <div className="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center text-slate-400 group-hover:text-white group-hover:bg-white/10 transition-colors">
              <ArrowRight className="w-4 h-4" />
            </div>
          </div>

          <div className="mt-4 space-y-1">
            <h3 className="text-base font-bold text-white group-hover:text-amber-300 transition-colors">
              Unit Converter & Measurements
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Convert Length, Mass, Temperature, Digital Data, Speed, Area, Volume, Pressure, Energy & Power offline.
            </p>
          </div>
        </button>

        {/* Card 2: Offline Scientific & Programmer Calculator */}
        <button
          id="btn-open-calculator"
          onClick={() => handleSelectSubView('calculator')}
          className="group text-left bg-white/5 hover:bg-white/10 backdrop-blur-2xl border border-white/10 hover:border-white/25 rounded-3xl p-5 transition-all shadow-xl flex flex-col justify-between"
        >
          <div className="flex items-start justify-between">
            <div className="p-3 rounded-2xl bg-indigo-500/20 border border-indigo-400/30 text-indigo-300 group-hover:scale-105 transition-transform">
              <Calculator className="w-6 h-6" />
            </div>
            <div className="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center text-slate-400 group-hover:text-white group-hover:bg-white/10 transition-colors">
              <ArrowRight className="w-4 h-4" />
            </div>
          </div>

          <div className="mt-4 space-y-1">
            <h3 className="text-base font-bold text-white group-hover:text-indigo-300 transition-colors">
              Offline Scientific Calculator
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Standard arithmetic, scientific trigonometry/logarithms, and Programmer radix modes (HEX, DEC, BIN, OCT).
            </p>
          </div>
        </button>

        {/* Card 3: Android 15/16 Widget Studio */}
        <button
          id="btn-open-widgets"
          onClick={() => handleSelectSubView('widgets')}
          className="group text-left bg-white/5 hover:bg-white/10 backdrop-blur-2xl border border-white/10 hover:border-white/25 rounded-3xl p-5 transition-all shadow-xl flex flex-col justify-between"
        >
          <div className="flex items-start justify-between">
            <div className="p-3 rounded-2xl bg-fuchsia-500/20 border border-fuchsia-400/30 text-fuchsia-300 group-hover:scale-105 transition-transform">
              <LayoutGrid className="w-6 h-6" />
            </div>
            <div className="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center text-slate-400 group-hover:text-white group-hover:bg-white/10 transition-colors">
              <ArrowRight className="w-4 h-4" />
            </div>
          </div>

          <div className="mt-4 space-y-1">
            <h3 className="text-base font-bold text-white group-hover:text-fuchsia-300 transition-colors">
              Home Screen Widget Studio
            </h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Design, customize and preview Material You & Glass status monitoring widgets for Android 15 & 16.
            </p>
          </div>
        </button>

        {/* Card 4: Android APK & PWA Package Center */}
        <button
          id="btn-open-apk-center"
          onClick={() => handleSelectSubView('apk')}
          className="group text-left bg-gradient-to-br from-emerald-500/15 via-blue-500/10 to-indigo-500/15 hover:from-emerald-500/25 hover:to-indigo-500/25 backdrop-blur-2xl border border-emerald-500/30 hover:border-emerald-400/50 rounded-3xl p-5 transition-all shadow-xl flex flex-col justify-between"
        >
          <div className="flex items-start justify-between">
            <div className="p-3 rounded-2xl bg-emerald-500/25 border border-emerald-400/40 text-emerald-300 group-hover:scale-105 transition-transform">
              <Package className="w-6 h-6" />
            </div>
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
              Download .apk
            </span>
          </div>

          <div className="mt-4 space-y-1">
            <h3 className="text-base font-bold text-emerald-300 flex items-center gap-1.5">
              Download Android APK Package
              <Sparkles className="w-4 h-4 text-emerald-400" />
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              Export release APK binary for sideloading on Android 15 & 16 or install instantly via WebAPK.
            </p>
          </div>
        </button>
      </div>

      {/* Quick Hardware Controls Banner */}
      <div className="bg-white/5 backdrop-blur-3xl rounded-3xl p-5 border border-white/10 shadow-xl flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-2xl bg-sky-500/20 border border-sky-400/30 text-sky-300">
            <Sliders className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">Hardware Telemetry Quick Settings</h3>
            <p className="text-xs text-slate-400">
              Simulate CPU throttling, refresh rate 60/120Hz, thermal peaks & network drops
            </p>
          </div>
        </div>

        <button
          id="btn-open-quick-settings-hub"
          onClick={() => {
            haptics.trigger('medium');
            onOpenQuickSettings();
          }}
          className="px-4 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-500/20 transition-all shrink-0"
        >
          Open Drawer
        </button>
      </div>
    </div>
  );
};
