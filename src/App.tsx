/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { TabType, BatteryState } from './types';
import { loadSavedBatteryState, saveBatteryState, evaluateChargerSafety, recalculateEstimates } from './utils/batteryEngine';
import { HeaderStatusBar } from './components/HeaderStatusBar';
import { Navigation } from './components/Navigation';
import { SystemInfoPanel } from './components/SystemInfoPanel';
import { BatteryDashboard } from './components/BatteryDashboard';
import { ChargingDashboard } from './components/ChargingDashboard';
import { MoreHub } from './components/MoreHub';
import { QuickSettingsDrawer } from './components/QuickSettingsDrawer';

export default function App() {
  // Device monitoring is the initial first page
  const [currentTab, setCurrentTab] = useState<TabType>('system');
  const [batteryState, setBatteryState] = useState<BatteryState>(() => loadSavedBatteryState());
  const [isQuickSettingsOpen, setIsQuickSettingsOpen] = useState<boolean>(false);

  // Hook into browser Battery API if available
  useEffect(() => {
    if (typeof navigator !== 'undefined' && 'getBattery' in navigator) {
      (navigator as any).getBattery().then((battery: any) => {
        const updateFromNative = () => {
          const level = Math.round(battery.level * 100);
          const isCharging = battery.charging;
          setBatteryState((prev) => {
            const wattage = isCharging ? Math.max(15, prev.wattageW) : 0;
            const safety = evaluateChargerSafety(
              prev.chargerType,
              prev.voltageV,
              wattage,
              prev.temperatureC,
              isCharging
            );
            const estimates = recalculateEstimates(
              level,
              isCharging,
              wattage,
              prev.healthPercentage,
              prev.designCapacityMah
            );
            return {
              ...prev,
              level,
              isCharging,
              wattageW: wattage,
              chargerSafetyStatus: safety.status,
              chargerSafetyDetails: safety.details,
              estimates,
            };
          });
        };

        updateFromNative();
        battery.addEventListener('levelchange', updateFromNative);
        battery.addEventListener('chargingchange', updateFromNative);
      });
    }
  }, []);

  // Save state on change
  useEffect(() => {
    saveBatteryState(batteryState);
  }, [batteryState]);

  // Real-time ticking timers for unplugged and screen-on time
  useEffect(() => {
    const timer = setInterval(() => {
      setBatteryState((prev) => {
        const nextUnplugged = !prev.isCharging ? prev.timeSinceUnpluggedSec + 1 : prev.timeSinceUnpluggedSec;
        const nextFull = prev.timeSinceFullChargeSec + 1;
        const nextSot = prev.screenOnTimeTodaySec + 1;

        // Micro battery level simulation if charging
        let nextLevel = prev.level;
        if (prev.isCharging && Math.random() < 0.05 && prev.level < 100) {
          if (!prev.protectBattery80Limit || prev.level < 80) {
            nextLevel = Math.min(100, prev.level + 1);
          }
        }

        return {
          ...prev,
          level: nextLevel,
          timeSinceUnpluggedSec: nextUnplugged,
          timeSinceFullChargeSec: nextFull,
          screenOnTimeTodaySec: nextSot,
        };
      });
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0f172a] via-[#1e1b4b] to-[#312e81] text-slate-100 relative selection:bg-blue-500 selection:text-white flex flex-col justify-between">
      {/* Dynamic ambient frosted glass backdrops */}
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
        <div className="absolute -top-32 -left-32 w-[32rem] h-[32rem] rounded-full bg-blue-500/15 blur-[140px]" />
        <div className="absolute top-1/3 -right-32 w-[30rem] h-[30rem] rounded-full bg-indigo-500/20 blur-[150px]" />
        <div className="absolute -bottom-32 left-1/4 w-[36rem] h-[36rem] rounded-full bg-violet-600/15 blur-[160px]" />
      </div>

      {/* Main Container */}
      <div className="relative z-10 flex-1 flex flex-col">
        {/* Android 16 Glass Status Bar */}
        <HeaderStatusBar
          batteryState={batteryState}
          onOpenQuickSettings={() => setIsQuickSettingsOpen(true)}
          onOpenDevDiagnostics={() => setCurrentTab('system')}
        />

        {/* Dynamic Tab Body */}
        <main className="flex-1 pt-2">
          {currentTab === 'system' && <SystemInfoPanel />}

          {currentTab === 'battery' && (
            <BatteryDashboard
              batteryState={batteryState}
              setBatteryState={setBatteryState}
              onGoToCharging={() => setCurrentTab('charging')}
            />
          )}

          {currentTab === 'charging' && (
            <ChargingDashboard
              batteryState={batteryState}
              setBatteryState={setBatteryState}
            />
          )}

          {currentTab === 'more' && (
            <MoreHub
              batteryState={batteryState}
              onOpenQuickSettings={() => setIsQuickSettingsOpen(true)}
            />
          )}
        </main>

        {/* Android Bottom Navigation Pill */}
        <Navigation
          currentTab={currentTab}
          onSelectTab={(tab) => setCurrentTab(tab)}
        />

        {/* Quick Settings Drawer Overlay */}
        <QuickSettingsDrawer
          isOpen={isQuickSettingsOpen}
          onClose={() => setIsQuickSettingsOpen(false)}
          batteryState={batteryState}
          setBatteryState={setBatteryState}
          onOpenDevTab={() => setCurrentTab('system')}
        />
      </div>
    </div>
  );
}
