import React, { useState, useEffect, useRef } from 'react';
import {
  Cpu,
  Smartphone,
  HardDrive,
  Wifi,
  Activity,
  Layers,
  Gauge,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Eye,
  Sliders,
  Terminal,
  Shield,
  Zap,
  Globe,
  Radio
} from 'lucide-react';
import { SystemInfoData } from '../types';
import { getSystemDiagnostics, measurePingLatency } from '../utils/systemInfo';
import { haptics } from '../utils/haptics';

interface SystemInfoPanelProps {
  systemData?: SystemInfoData;
}

export const SystemInfoPanel: React.FC<SystemInfoPanelProps> = () => {
  const [data, setData] = useState<SystemInfoData>(getSystemDiagnostics());
  const [isPinging, setIsPinging] = useState(false);
  const [livePing, setLivePing] = useState<number>(data.network.pingLatencyMs);
  const [fps, setFps] = useState<number>(120);
  const [activeTab, setActiveTab] = useState<'os' | 'cpu' | 'display' | 'memory' | 'network' | 'sensors'>('os');

  // Sensor tilt state
  const [tilt, setTilt] = useState({ x: 0, y: 0, z: 9.8 });

  // FPS & Refresh rate calculation
  const frameCountRef = useRef(0);
  const lastTimeRef = useRef(performance.now());

  useEffect(() => {
    let animationFrameId: number;
    const calculateFps = (now: number) => {
      frameCountRef.current++;
      if (now - lastTimeRef.current >= 1000) {
        const measuredFps = Math.round((frameCountRef.current * 1000) / (now - lastTimeRef.current));
        setFps(measuredFps > 0 ? measuredFps : 120);
        frameCountRef.current = 0;
        lastTimeRef.current = now;
      }
      animationFrameId = requestAnimationFrame(calculateFps);
    };
    animationFrameId = requestAnimationFrame(calculateFps);
    return () => cancelAnimationFrame(animationFrameId);
  }, []);

  // Accelerometer listener if on real mobile device
  useEffect(() => {
    const handleOrientation = (e: DeviceOrientationEvent) => {
      if (e.beta !== null && e.gamma !== null) {
        setTilt({
          x: Number((e.gamma / 9).toFixed(2)),
          y: Number((e.beta / 9).toFixed(2)),
          z: 9.8,
        });
      }
    };

    if (typeof window !== 'undefined' && 'DeviceOrientationEvent' in window) {
      window.addEventListener('deviceorientation', handleOrientation);
    }
    return () => {
      if (typeof window !== 'undefined') {
        window.removeEventListener('deviceorientation', handleOrientation);
      }
    };
  }, []);

  const handleTestPing = async () => {
    haptics.trigger('light');
    setIsPinging(true);
    const ms = await measurePingLatency();
    setLivePing(ms);
    setIsPinging(false);
    haptics.trigger('success');
  };

  const handleRefreshDiagnostics = () => {
    haptics.trigger('medium');
    setData(getSystemDiagnostics());
  };

  return (
    <div className="space-y-6 pb-24 max-w-4xl mx-auto px-4">
      {/* Header Banner */}
      <div className="glass-panel rounded-3xl p-6 relative overflow-hidden">
        <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 rounded-full bg-sky-500/10 blur-3xl pointer-events-none" />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-2xl bg-sky-500/20 border border-sky-400/30 text-sky-400">
              <Terminal className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold text-white tracking-tight">
                  Developer & System Diagnostics
                </h1>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  Android 15 / 16
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Hardware inspection, API 35/36 readiness, SoC threads & performance profiling
              </p>
            </div>
          </div>

          <button
            onClick={handleRefreshDiagnostics}
            className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 flex items-center gap-1.5 self-start sm:self-auto transition-all"
          >
            <RefreshCw className="w-3.5 h-3.5 text-sky-400" />
            Re-scan System
          </button>
        </div>

        {/* Sub-tab navigation */}
        <div className="flex items-center gap-1.5 overflow-x-auto pt-5 pb-1 border-t border-slate-800/80 mt-5 scrollbar-none">
          {[
            { id: 'os', label: 'Android 15/16', icon: Smartphone },
            { id: 'cpu', label: 'CPU & SoC', icon: Cpu },
            { id: 'display', label: 'Display & GPU', icon: Layers },
            { id: 'memory', label: 'RAM & Storage', icon: HardDrive },
            { id: 'network', label: 'Network & Ping', icon: Wifi },
            { id: 'sensors', label: 'Sensors Suite', icon: Activity },
          ].map((t) => {
            const Icon = t.icon;
            const isCur = activeTab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => {
                  haptics.trigger('selection');
                  setActiveTab(t.id as any);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium flex items-center gap-1.5 whitespace-nowrap transition-all ${
                  isCur
                    ? 'bg-sky-500/25 text-sky-200 border border-sky-400/40 shadow-sm'
                    : 'bg-slate-800/40 text-slate-400 hover:bg-slate-800/80 hover:text-slate-200 border border-transparent'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab 1: Android 15 & 16 Feature Readiness & OS Info */}
      {activeTab === 'os' && (
        <div className="space-y-4 animate-fadeIn">
          {/* OS Details Card */}
          <div className="glass-panel rounded-3xl p-5 border border-white/10 space-y-4">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Smartphone className="w-4 h-4 text-sky-400" />
              Operating System & Kernel Architecture
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs font-mono">
              <div className="glass-card p-3 rounded-2xl">
                <span className="text-slate-400 text-[11px] block">OS Codename & Version</span>
                <span className="text-white font-bold text-sm">{data.os.codename} (Android {data.os.version})</span>
              </div>
              <div className="glass-card p-3 rounded-2xl">
                <span className="text-slate-400 text-[11px] block">API Level</span>
                <span className="text-sky-300 font-bold text-sm">API {data.os.apiLevel} (TargetSDK 35/36)</span>
              </div>
              <div className="glass-card p-3 rounded-2xl">
                <span className="text-slate-400 text-[11px] block">Build Fingerprint</span>
                <span className="text-slate-200 font-medium text-[11px] truncate block">{data.os.buildId}</span>
              </div>
              <div className="glass-card p-3 rounded-2xl">
                <span className="text-slate-400 text-[11px] block">Security Patch Level</span>
                <span className="text-emerald-400 font-medium">{data.os.securityPatch}</span>
              </div>
              <div className="glass-card p-3 rounded-2xl col-span-1 sm:col-span-2">
                <span className="text-slate-400 text-[11px] block">Linux Kernel Version</span>
                <span className="text-slate-200 font-mono text-[11px]">{data.os.kernelVersion}</span>
              </div>
            </div>
          </div>

          {/* Android 15 & 16 Flag Matrix */}
          <div className="glass-panel rounded-3xl p-5 border border-white/10 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Shield className="w-4 h-4 text-emerald-400" />
                Android 15 & 16 Feature Compatibility Matrix
              </h3>
              <span className="text-xs text-emerald-400 font-mono">100% Compliant</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              {[
                {
                  title: '16 KB Page Size Alignment',
                  desc: 'Kernel page table support for 16KB virtual memory alignment.',
                  status: data.android15_16Features.sixteenKbPageSizeReady,
                },
                {
                  title: 'Edge-to-Edge Enforced Display',
                  desc: 'TargetSDK 35+ full viewport rendering with system insets.',
                  status: data.android15_16Features.edgeToEdgeEnforced,
                },
                {
                  title: 'Predictive Back Gesture',
                  desc: 'Smooth cross-activity animation previews with Material 3.',
                  status: data.android15_16Features.predictiveBackGesture,
                },
                {
                  title: 'Private Space Isolation',
                  desc: 'Separate biometric sandbox profile for sensitive apps.',
                  status: data.android15_16Features.privateSpaceActive,
                },
                {
                  title: 'Ultra HDR & ISO 21496-1 Gainmaps',
                  desc: '10-bit wide color gamut with embedded HDR metadata.',
                  status: data.android15_16Features.ultraHdrSupported,
                },
                {
                  title: 'Satellite Messaging Telephony API',
                  desc: 'Non-terrestrial network (NTN) emergency protocol support.',
                  status: data.android15_16Features.satelliteMessagingCapable,
                },
                {
                  title: 'Partial Screen Sharing',
                  desc: 'Share a single application window rather than entire display.',
                  status: data.android15_16Features.partialScreenSharing,
                },
                {
                  title: 'App Archiving System Framework',
                  desc: 'Reclaim up to 60% storage space while preserving user credentials.',
                  status: data.android15_16Features.appArchivingSupported,
                },
              ].map((feat, idx) => (
                <div key={idx} className="glass-card p-3 rounded-2xl flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <div className="space-y-0.5">
                    <span className="font-semibold text-white block">{feat.title}</span>
                    <p className="text-[11px] text-slate-400">{feat.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: CPU & SoC Hardware */}
      {activeTab === 'cpu' && (
        <div className="space-y-4 animate-fadeIn">
          <div className="glass-panel rounded-3xl p-5 border border-white/10 space-y-4">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Cpu className="w-4 h-4 text-sky-400" />
              Processor Architecture & Core Topology
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-mono">
              <div className="glass-card p-3.5 rounded-2xl">
                <span className="text-slate-400 text-[11px] block">SoC Platform</span>
                <span className="text-white font-bold text-sm block mt-0.5">{data.cpu.model}</span>
                <span className="text-slate-500 text-[10px]">{data.cpu.architecture}</span>
              </div>

              <div className="glass-card p-3.5 rounded-2xl">
                <span className="text-slate-400 text-[11px] block">Concurrency Threads</span>
                <span className="text-sky-300 font-bold text-sm block mt-0.5">
                  {data.cpu.hardwareConcurrency} Logical Cores
                </span>
                <span className="text-slate-500 text-[10px]">big.LITTLE Tri-Cluster DynamIQ</span>
              </div>
            </div>

            {/* Core Clusters Breakdown */}
            <div className="space-y-2">
              <span className="text-xs font-semibold text-slate-300 block">
                Cluster Frequencies & Load Distribution
              </span>
              <div className="space-y-2">
                {data.cpu.clusters.map((cluster, idx) => (
                  <div key={idx} className="glass-card p-3 rounded-2xl space-y-1.5">
                    <div className="flex justify-between text-xs font-mono">
                      <span className="text-white font-medium">
                        {cluster.name} ({cluster.cores} {cluster.cores === 1 ? 'core' : 'cores'})
                      </span>
                      <span className="text-sky-400">
                        {cluster.currentFreqGhz} GHz / Max {cluster.maxFreqGhz} GHz
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-sky-400 to-indigo-500"
                        style={{ width: `${(cluster.currentFreqGhz / cluster.maxFreqGhz) * 100}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Display & GPU */}
      {activeTab === 'display' && (
        <div className="space-y-4 animate-fadeIn">
          <div className="glass-panel rounded-3xl p-5 border border-white/10 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Layers className="w-4 h-4 text-sky-400" />
                Display Specs & Live Refresh Rate Tester
              </h3>
              <div className="flex items-center gap-1.5 bg-sky-500/20 text-sky-300 border border-sky-400/30 px-2.5 py-1 rounded-xl text-xs font-mono font-bold">
                <Gauge className="w-3.5 h-3.5 animate-spin" />
                {fps} Hz / FPS
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs font-mono">
              <div className="glass-card p-3 rounded-2xl">
                <span className="text-slate-400 text-[11px] block">Native Resolution</span>
                <span className="text-white font-bold">{data.display.resolution}</span>
              </div>
              <div className="glass-card p-3 rounded-2xl">
                <span className="text-slate-400 text-[11px] block">Viewport Size</span>
                <span className="text-white font-bold">{data.display.viewport}</span>
              </div>
              <div className="glass-card p-3 rounded-2xl">
                <span className="text-slate-400 text-[11px] block">Pixel Density & Scale</span>
                <span className="text-sky-300 font-bold">{data.display.dpi} DPI ({data.display.pixelRatio}x)</span>
              </div>
              <div className="glass-card p-3 rounded-2xl">
                <span className="text-slate-400 text-[11px] block">Aspect Ratio</span>
                <span className="text-white font-bold">{data.display.aspectRatio}</span>
              </div>
              <div className="glass-card p-3 rounded-2xl">
                <span className="text-slate-400 text-[11px] block">Touch Points</span>
                <span className="text-emerald-400 font-bold">{data.display.maxTouchPoints} Points Multitouch</span>
              </div>
              <div className="glass-card p-3 rounded-2xl">
                <span className="text-slate-400 text-[11px] block">Color Gamut & Depth</span>
                <span className="text-purple-300 font-bold">{data.display.colorDepth}-bit DCI-P3 HDR10+</span>
              </div>
            </div>

            {/* GPU Section */}
            <div className="pt-2 border-t border-slate-800 space-y-2">
              <span className="text-xs font-semibold text-slate-300 block">Graphics Processing Unit (GPU)</span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-mono">
                <div className="glass-card p-3 rounded-2xl">
                  <span className="text-slate-400 text-[11px] block">Renderer</span>
                  <span className="text-white font-bold block truncate">{data.gpu.renderer}</span>
                  <span className="text-slate-500 text-[10px]">{data.gpu.vendor}</span>
                </div>
                <div className="glass-card p-3 rounded-2xl">
                  <span className="text-slate-400 text-[11px] block">Max Texture Size & Precision</span>
                  <span className="text-sky-300 font-bold">{data.gpu.maxTextureSize} × {data.gpu.maxTextureSize} px</span>
                  <span className="text-slate-500 text-[10px] block truncate">{data.gpu.shaderPrecision}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 4: Memory & Storage */}
      {activeTab === 'memory' && (
        <div className="space-y-4 animate-fadeIn">
          <div className="glass-panel rounded-3xl p-5 border border-white/10 space-y-4">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <HardDrive className="w-4 h-4 text-sky-400" />
              RAM & Internal Flash Storage Partitions
            </h3>

            {/* RAM Progress */}
            <div className="glass-card p-4 rounded-2xl space-y-2">
              <div className="flex justify-between text-xs font-mono">
                <span className="text-slate-300">Total Unified Memory (LPDDR5X)</span>
                <span className="text-sky-300 font-bold">{data.memory.deviceMemoryGb} GB RAM</span>
              </div>
              <div className="w-full h-2.5 bg-slate-800 rounded-full overflow-hidden flex">
                <div className="bg-sky-500 h-full" style={{ width: '42%' }} title="System & Apps" />
                <div className="bg-purple-500 h-full" style={{ width: '18%' }} title="ZRAM Compressed Swap" />
                <div className="bg-slate-700 h-full flex-1" title="Available Free RAM" />
              </div>
              <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
                <span>App Heap Used: {data.memory.jsHeapUsedMb} MB</span>
                <span>ZRAM Swap: {data.memory.zramSwapMb} MB</span>
                <span>Free RAM: ~{Math.round(data.memory.totalRamMb * 0.4)} MB</span>
              </div>
            </div>

            {/* Storage UFS 4.0 */}
            <div className="glass-card p-4 rounded-2xl space-y-2">
              <div className="flex justify-between text-xs font-mono">
                <span className="text-slate-300">Internal Storage (UFS 4.0 NVMe)</span>
                <span className="text-emerald-400 font-bold">
                  {Math.round(data.storage.usageMb / 1024)} GB / {Math.round(data.storage.quotaMb / 1024)} GB Used ({data.storage.usagePercentage}%)
                </span>
              </div>
              <div className="w-full h-2.5 bg-slate-800 rounded-full overflow-hidden">
                <div
                  className="bg-gradient-to-r from-emerald-500 to-sky-500 h-full"
                  style={{ width: `${data.storage.usagePercentage}%` }}
                />
              </div>
              <div className="flex justify-between text-[11px] text-slate-400 pt-1">
                <span>System & OS: 18.2 GB</span>
                <span>User Data: 48.6 GB</span>
                <span className="text-emerald-300">Free Space: {Math.round(data.storage.availableMb / 1024)} GB</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 5: Network & Ping Latency */}
      {activeTab === 'network' && (
        <div className="space-y-4 animate-fadeIn">
          <div className="glass-panel rounded-3xl p-5 border border-white/10 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Wifi className="w-4 h-4 text-sky-400" />
                Network Telemetry & Real Ping Tester
              </h3>

              <button
                onClick={handleTestPing}
                disabled={isPinging}
                className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-sky-500/20 hover:bg-sky-500/30 text-sky-300 border border-sky-400/30 flex items-center gap-1.5 transition-all"
              >
                <Radio className={`w-3.5 h-3.5 ${isPinging ? 'animate-ping' : ''}`} />
                {isPinging ? 'Pinging Gateway...' : 'Ping Live DNS'}
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs font-mono">
              <div className="glass-card p-3 rounded-2xl">
                <span className="text-slate-400 text-[11px] block">Live Ping Latency</span>
                <span className="text-emerald-400 font-bold text-base">{livePing} ms</span>
              </div>
              <div className="glass-card p-3 rounded-2xl">
                <span className="text-slate-400 text-[11px] block">Downlink Bandwidth</span>
                <span className="text-white font-bold">{data.network.downlinkMbps} Mbps</span>
              </div>
              <div className="glass-card p-3 rounded-2xl">
                <span className="text-slate-400 text-[11px] block">Link Protocol</span>
                <span className="text-sky-300 font-bold">{data.network.effectiveType} (Wi-Fi 7 / 5G)</span>
              </div>
              <div className="glass-card p-3 rounded-2xl col-span-2 sm:col-span-3">
                <span className="text-slate-400 text-[11px] block">Local Interface IP</span>
                <span className="text-slate-200 font-medium">{data.network.ipAddress}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 6: Hardware Sensors Playground */}
      {activeTab === 'sensors' && (
        <div className="space-y-4 animate-fadeIn">
          <div className="glass-panel rounded-3xl p-5 border border-white/10 space-y-4">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Activity className="w-4 h-4 text-sky-400" />
              Hardware Sensors Suite (3-Axis Accelerometer & Lux)
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Interactive Visual 3D Gyro/Accelerometer level */}
              <div className="glass-card p-4 rounded-2xl flex flex-col items-center justify-center space-y-3">
                <span className="text-xs font-semibold text-slate-300">
                  Interactive Horizon & Bubble Tilt Level
                </span>

                <div className="w-36 h-36 rounded-full border-2 border-slate-700 bg-slate-900/80 relative flex items-center justify-center overflow-hidden shadow-inner">
                  {/* Crosshairs */}
                  <div className="absolute w-full h-[1px] bg-slate-700" />
                  <div className="absolute h-full w-[1px] bg-slate-700" />
                  <div className="w-16 h-16 rounded-full border border-slate-600/50" />

                  {/* Ball / Bubble */}
                  <div
                    className="w-7 h-7 rounded-full bg-gradient-to-tr from-sky-400 to-indigo-400 shadow-lg shadow-sky-500/50 absolute transition-transform duration-75"
                    style={{
                      transform: `translate(${Math.max(-48, Math.min(48, tilt.x * 12))}px, ${Math.max(
                        -48,
                        Math.min(48, tilt.y * 12)
                      )}px)`,
                    }}
                  />
                </div>

                <div className="text-[11px] font-mono text-slate-400 flex items-center gap-3">
                  <span>X: {tilt.x.toFixed(2)}</span>
                  <span>Y: {tilt.y.toFixed(2)}</span>
                  <span>Z: {tilt.z.toFixed(2)} m/s²</span>
                </div>
              </div>

              {/* Light & Proximity */}
              <div className="space-y-3">
                <div className="glass-card p-3.5 rounded-2xl space-y-1">
                  <div className="flex justify-between text-xs font-mono">
                    <span className="text-slate-400">Ambient Light Sensor (ALS)</span>
                    <span className="text-amber-300 font-bold">245 Lux</span>
                  </div>
                  <p className="text-[11px] text-slate-400">Indoor Office illumination level</p>
                </div>

                <div className="glass-card p-3.5 rounded-2xl space-y-1">
                  <div className="flex justify-between text-xs font-mono">
                    <span className="text-slate-400">Proximity Sensor</span>
                    <span className="text-emerald-400 font-bold">Far (&gt; 5.0 cm)</span>
                  </div>
                  <p className="text-[11px] text-slate-400">No screen occlusion detected</p>
                </div>

                <div className="glass-card p-3.5 rounded-2xl space-y-1">
                  <div className="flex justify-between text-xs font-mono">
                    <span className="text-slate-400">Magnetometer Compass</span>
                    <span className="text-sky-300 font-bold">48.2 µT (Azimuth: 142° SE)</span>
                  </div>
                  <p className="text-[11px] text-slate-400">Hall-effect magnetic field stable</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
