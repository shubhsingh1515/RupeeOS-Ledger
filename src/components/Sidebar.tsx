/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  Grid,
  TrendingUp,
  Briefcase,
  Target,
  Settings,
  Sparkles
} from 'lucide-react';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  healthScore: number;
}

export default function Sidebar({ activeTab, setActiveTab, healthScore }: SidebarProps) {
  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: Grid, badge: null },
    { id: 'journal', label: 'Trading Journal', icon: TrendingUp, badge: 'Live' },
    { id: 'portfolio', label: 'Investments', icon: Briefcase, badge: null },
    { id: 'goals', label: 'Financial Goals', icon: Target, badge: null },
    { id: 'settings', label: 'Settings', icon: Settings, badge: null },
  ];

  const getHealthColor = (score: number) => {
    if (score >= 80) return 'text-emerald-500 bg-emerald-500/10';
    if (score >= 60) return 'text-amber-500 bg-amber-500/10';
    return 'text-rose-500 bg-rose-500/10';
  };

  return (
    <aside className="hidden md:flex flex-col w-64 border-r border-slate-200/80 dark:border-zinc-800 bg-white dark:bg-zinc-950 h-screen sticky top-0 shrink-0 select-none p-6" id="app-sidebar">
      {/* Brand Header */}
      <div className="flex items-center gap-3 mb-10 px-2">
        <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center shrink-0">
          <div className="w-4 h-4 bg-white rounded-sm"></div>
        </div>
        <div className="flex flex-col">
          <span className="text-base font-semibold tracking-tight text-slate-900 dark:text-zinc-50 font-display leading-tight">RupeeOS</span>
          <span className="text-[10px] text-slate-400 dark:text-zinc-500 font-mono tracking-widest uppercase">Finance Core</span>
        </div>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 py-4 space-y-1 overflow-y-auto">
        <div className="px-3 mb-2.5 text-[10px] font-bold text-slate-400 dark:text-zinc-500 tracking-widest uppercase font-mono">
          Menu Directory
        </div>
        
        {menuItems.map((item) => {
          const isActive = activeTab === item.id;
          const IconComponent = item.icon;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`flex items-center justify-between w-full px-3 py-2 rounded-lg text-sm transition-colors duration-150 group relative ${
                isActive
                  ? 'bg-slate-100 text-slate-900 font-medium dark:bg-zinc-900 dark:text-white'
                  : 'text-slate-500 hover:text-slate-900 hover:bg-slate-50/50 dark:text-zinc-400 dark:hover:text-white dark:hover:bg-zinc-900/30'
              }`}
            >
              <div className="flex items-center gap-3">
                <IconComponent
                  size={16}
                  className={`transition-transform duration-150 group-hover:scale-105 ${
                    isActive ? 'text-slate-900 dark:text-white' : 'text-slate-400 dark:text-zinc-500 group-hover:text-slate-700 dark:group-hover:text-zinc-300'
                  }`}
                />
                <span className="tracking-tight">{item.label}</span>
              </div>
              
              {/* Badges or subtle indicators */}
              {item.badge && (
                <span className="px-1.5 py-0.5 text-[9px] font-semibold tracking-wider font-mono uppercase bg-rose-50 text-rose-500 dark:bg-rose-950/20 dark:text-rose-400 rounded border border-rose-100/50 dark:border-rose-900/20">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Score Card Panel & Market Update Removed */}
      <div className="mt-auto" />
    </aside>
  );
}
