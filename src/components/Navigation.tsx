import React, { useRef } from 'react';
import { motion } from 'motion/react';
import { TabType } from '../types';
import { Cpu, Battery, Zap, LayoutGrid } from 'lucide-react';
import { haptics } from '../utils/haptics';

interface NavigationProps {
  currentTab: TabType;
  onSelectTab: (tab: TabType) => void;
}

interface NavItem {
  id: TabType;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
}

export const Navigation: React.FC<NavigationProps> = ({ currentTab, onSelectTab }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const lastSelectedRef = useRef<TabType>(currentTab);

  const tabs: NavItem[] = [
    {
      id: 'system',
      label: 'System',
      icon: Cpu,
    },
    {
      id: 'battery',
      label: 'Battery',
      icon: Battery,
    },
    {
      id: 'charging',
      label: 'Charging',
      icon: Zap,
    },
    {
      id: 'more',
      label: 'More',
      icon: LayoutGrid,
    },
  ];

  const handleTabClick = (tabId: TabType) => {
    if (tabId !== currentTab) {
      haptics.trigger('selection');
      onSelectTab(tabId);
      lastSelectedRef.current = tabId;
    } else {
      haptics.trigger('light');
    }
  };

  // Touch slide gesture handler along the pebble dock
  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!containerRef.current) return;
    const touch = e.touches[0];
    const rect = containerRef.current.getBoundingClientRect();
    const relativeX = touch.clientX - rect.left;
    const segmentWidth = rect.width / tabs.length;
    const tabIndex = Math.floor(relativeX / segmentWidth);

    if (tabIndex >= 0 && tabIndex < tabs.length) {
      const targetTab = tabs[tabIndex].id;
      if (targetTab !== lastSelectedRef.current) {
        lastSelectedRef.current = targetTab;
        haptics.trigger('slide');
        onSelectTab(targetTab);
      }
    }
  };

  return (
    <nav
      id="bottom-pebble-dock"
      className="fixed bottom-4 left-0 right-0 z-50 px-4 flex justify-center pointer-events-none"
    >
      {/* Apple-like Frosted Glass Pebble Capsule */}
      <div
        ref={containerRef}
        onTouchMove={handleTouchMove}
        className="pointer-events-auto relative flex items-center p-1.5 rounded-full bg-slate-900/50 backdrop-blur-3xl border border-white/20 shadow-[0_20px_50px_rgba(0,0,0,0.6),inset_0_1px_2px_rgba(255,255,255,0.4)] ring-1 ring-black/40 max-w-md w-full justify-between select-none"
      >
        {/* Specular glass reflection layer */}
        <div className="absolute inset-0 rounded-full bg-gradient-to-b from-white/15 via-transparent to-black/20 pointer-events-none" />

        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = currentTab === tab.id;

          return (
            <button
              key={tab.id}
              id={`pebble-tab-${tab.id}`}
              onClick={() => handleTabClick(tab.id)}
              className={`relative flex-1 flex flex-col items-center justify-center py-2.5 px-3 rounded-full transition-colors duration-200 z-10 ${
                isActive ? 'text-white font-semibold' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {/* Glassy active slider pill indicator */}
              {isActive && (
                <motion.div
                  layoutId="pebble-glass-pill"
                  transition={{
                    type: 'spring',
                    stiffness: 480,
                    damping: 34,
                  }}
                  className="absolute inset-0 rounded-full bg-gradient-to-b from-white/25 to-white/10 backdrop-blur-2xl border border-white/40 shadow-[0_4px_16px_rgba(0,0,0,0.3),inset_0_1px_1px_rgba(255,255,255,0.8)]"
                >
                  <div className="absolute inset-x-2 top-0.5 h-[1px] bg-gradient-to-r from-transparent via-white/80 to-transparent" />
                </motion.div>
              )}

              <div className="relative z-10 flex flex-col items-center gap-0.5">
                <Icon
                  className={`w-5 h-5 transition-transform duration-200 ${
                    isActive
                      ? 'scale-110 text-blue-300 drop-shadow-[0_0_10px_rgba(147,197,253,0.8)]'
                      : 'opacity-70 group-hover:opacity-100'
                  }`}
                />
                <span className="text-[11px] font-medium tracking-tight">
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
