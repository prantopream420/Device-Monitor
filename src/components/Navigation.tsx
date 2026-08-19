import React from 'react';
import { TabType } from '../types';
import { BatteryCharging, Cpu, ArrowLeftRight, Calculator, LayoutGrid } from 'lucide-react';

interface NavigationProps {
  currentTab: TabType;
  onSelectTab: (tab: TabType) => void;
}

export const Navigation: React.FC<NavigationProps> = ({ currentTab, onSelectTab }) => {
  const tabs = [
    {
      id: 'battery' as TabType,
      label: 'Battery & Health',
      icon: BatteryCharging,
      accent: 'emerald',
    },
    {
      id: 'system' as TabType,
      label: 'Dev & System',
      icon: Cpu,
      accent: 'sky',
    },
    {
      id: 'converter' as TabType,
      label: 'Converters',
      icon: ArrowLeftRight,
      accent: 'amber',
    },
    {
      id: 'calculator' as TabType,
      label: 'Calculator',
      icon: Calculator,
      accent: 'indigo',
    },
    {
      id: 'widgets' as TabType,
      label: 'Widgets',
      icon: LayoutGrid,
      accent: 'fuchsia',
    },
  ];

  return (
    <nav className="fixed bottom-3 left-0 right-0 z-40 px-3 pointer-events-none">
      <div className="mx-auto max-w-xl bg-white/10 backdrop-blur-2xl rounded-3xl p-1.5 flex items-center justify-around shadow-2xl border border-white/20 pointer-events-auto">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = currentTab === tab.id;

          return (
            <button
              key={tab.id}
              id={`nav-tab-${tab.id}`}
              onClick={() => onSelectTab(tab.id)}
              className={`relative flex flex-col items-center justify-center py-2 px-3 sm:px-4 rounded-2xl transition-all duration-300 ${
                isActive
                  ? 'text-white font-semibold'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-white/5'
              }`}
            >
              {isActive && (
                <div className="absolute inset-0 bg-blue-600/30 rounded-2xl border border-blue-400/50 shadow-lg shadow-blue-500/20" />
              )}

              <div className="relative z-10 flex flex-col items-center gap-1">
                <Icon
                  className={`w-5 h-5 transition-transform duration-200 ${
                    isActive ? 'scale-110 text-blue-400 drop-shadow-[0_0_10px_rgba(96,165,250,0.8)]' : 'opacity-70'
                  }`}
                />
                <span className="text-[10px] sm:text-[11px] tracking-tight whitespace-nowrap font-medium">
                  {tab.label}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
