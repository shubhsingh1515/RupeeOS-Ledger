/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { Search, Plus, Bell, Sun, Moon, User, Check, Trash } from 'lucide-react';
import { FinanceNotification, UserSettings } from '../types';

interface NavbarProps {
  activeTab: string;
  settings: UserSettings;
  setSettings: (s: UserSettings) => void;
  notifications: FinanceNotification[];
  setNotifications: (n: FinanceNotification[]) => void;
  onOpenCommandPalette: () => void;
  onQuickAdd: (type: 'trade' | 'investment' | 'goal') => void;
  userEmail: string;
  onSignOut: () => void;
}

export default function Navbar({
  activeTab,
  settings,
  setSettings,
  notifications,
  setNotifications,
  onOpenCommandPalette,
  onQuickAdd,
  userEmail,
  onSignOut,
}: NavbarProps) {
  const [showNotifPanel, setShowNotifPanel] = useState(false);
  const [showProfilePanel, setShowProfilePanel] = useState(false);
  const [showQuickAddDropdown, setShowQuickAddDropdown] = useState(false);
  
  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);
  const quickAddRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
        setShowNotifPanel(false);
      }
      if (profileRef.current && !profileRef.current.contains(event.target as Node)) {
        setShowProfilePanel(false);
      }
      if (quickAddRef.current && !quickAddRef.current.contains(event.target as Node)) {
        setShowQuickAddDropdown(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const unreadCount = notifications.filter(n => !n.read).length;

  const markAllAsRead = () => {
    setNotifications(notifications.map(n => ({ ...n, read: true })));
  };

  const clearNotification = (id: string) => {
    setNotifications(notifications.filter(n => n.id !== id));
  };

  const getTabTitle = () => {
    switch (activeTab) {
      case 'dashboard': return 'Dashboard Overview';
      case 'journal': return 'Trading Journal';
      case 'portfolio': return 'Investment Portfolio';
      case 'goals': return 'Financial Goals';
      case 'settings': return 'System Settings';
      default: return 'Finance OS';
    }
  };

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between h-16 px-6 border-b bg-white dark:bg-zinc-950 border-slate-200/80 dark:border-zinc-800" id="top-navbar">
      {/* Tab Title */}
      <div className="flex items-center gap-3">
        <h1 className="text-base font-semibold tracking-tight text-slate-900 dark:text-zinc-50 font-display">
          {getTabTitle()}
        </h1>
        <div className="hidden md:flex items-center gap-1.5 px-2 py-0.5 text-[9px] font-semibold font-mono rounded bg-slate-50 text-slate-400 dark:bg-zinc-900 dark:text-zinc-500 border border-slate-200/60 dark:border-zinc-800/60 uppercase tracking-wider">
          Live Workspace
        </div>
      </div>

      {/* Action Area */}
      <div className="flex items-center gap-4">
        {/* Search Input Bar (Commands trigger) */}
        <button
          onClick={onOpenCommandPalette}
          className="flex items-center gap-2.5 h-9 w-40 md:w-64 px-3 rounded-lg border border-slate-200 dark:border-zinc-800 bg-slate-50/50 hover:bg-slate-50 dark:bg-zinc-900/40 dark:hover:bg-zinc-900/70 text-left text-slate-400 dark:text-zinc-500 text-xs transition-colors focus:outline-none group"
          id="global-search-trigger"
        >
          <Search size={14} className="group-hover:text-slate-600 dark:group-hover:text-zinc-300 transition-colors" />
          <span className="flex-1 text-slate-400 dark:text-zinc-400">Search anything...</span>
          <kbd className="hidden sm:inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[9px] font-mono font-medium border rounded bg-white dark:bg-zinc-800 border-slate-200 dark:border-zinc-700 text-slate-400 dark:text-zinc-500 shadow-sm opacity-60">
            ⌘K
          </kbd>
        </button>

        {/* Quick Add Dropdown */}
        <div className="relative" ref={quickAddRef} id="quick-add-parent">
          <button
            onClick={() => setShowQuickAddDropdown(!showQuickAddDropdown)}
            className="flex items-center justify-center w-9 h-9 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm transition-all active:scale-95 focus:outline-none"
            id="quick-add-btn"
          >
            <Plus size={16} />
          </button>
          
          {showQuickAddDropdown && (
            <div className="absolute right-0 mt-2 w-56 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl shadow-lg py-1.5 z-40 text-sm animate-in fade-in slide-in-from-top-1">
              <div className="px-3 py-1 text-xs text-slate-400 dark:text-zinc-500 font-medium">Quick Add Options</div>
              <button
                onClick={() => { onQuickAdd('trade'); setShowQuickAddDropdown(false); }}
                className="flex items-center w-full px-3 py-2 text-slate-700 hover:bg-slate-50 dark:text-zinc-300 dark:hover:bg-zinc-800 text-left"
              >
                📊 Log a New Trade
              </button>
              <button
                onClick={() => { onQuickAdd('investment'); setShowQuickAddDropdown(false); }}
                className="flex items-center w-full px-3 py-2 text-slate-700 hover:bg-slate-50 dark:text-zinc-300 dark:hover:bg-zinc-800 text-left"
              >
                📈 Record Investment
              </button>
              <button
                onClick={() => { onQuickAdd('goal'); setShowQuickAddDropdown(false); }}
                className="flex items-center w-full px-3 py-2 text-slate-700 hover:bg-slate-50 dark:text-zinc-300 dark:hover:bg-zinc-800 text-left"
              >
                🎯 Set a Financial Goal
              </button>
            </div>
          )}
        </div>

        {/* Notifications */}
        <div className="relative" ref={notifRef} id="notifications-parent">
          <button
            onClick={() => setShowNotifPanel(!showNotifPanel)}
            className="relative flex items-center justify-center w-9 h-9 rounded-lg border border-slate-200 dark:border-zinc-800 hover:bg-slate-100 dark:hover:bg-zinc-900 text-slate-600 dark:text-zinc-400 transition-colors focus:outline-none"
            id="notifications-btn"
          >
            <Bell size={16} />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-rose-500"></span>
              </span>
            )}
          </button>

          {showNotifPanel && (
            <div className="absolute right-0 mt-2 w-80 md:w-96 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-lg shadow-lg z-40 overflow-hidden animate-in fade-in slide-in-from-top-1">
              <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-zinc-800">
                <span className="font-semibold text-slate-900 dark:text-zinc-50 font-display text-sm">Notifications</span>
                <div className="flex gap-2">
                  {unreadCount > 0 && (
                    <button
                      onClick={markAllAsRead}
                      className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline"
                    >
                      Mark all read
                    </button>
                  )}
                </div>
              </div>
              <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-zinc-800">
                {notifications.length === 0 ? (
                  <div className="p-6 text-center text-slate-400 dark:text-zinc-500 text-xs">
                    No notifications yet.
                  </div>
                ) : (
                  notifications.map(notif => (
                    <div
                      key={notif.id}
                      className={`p-3.5 flex gap-3 transition-colors ${notif.read ? 'bg-white dark:bg-zinc-900' : 'bg-slate-50/70 dark:bg-zinc-900/40'}`}
                    >
                      <div className="text-lg">
                        {notif.category === 'Goal' ? '🎯' : notif.category === 'Alert' ? '⚠️' : notif.category === 'Reminder' ? '⏳' : '⚙️'}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-1.5">
                          <p className={`text-xs font-medium leading-normal ${notif.read ? 'text-slate-700 dark:text-zinc-300' : 'text-slate-950 dark:text-zinc-100'}`}>
                            {notif.title}
                          </p>
                          <button
                            onClick={() => clearNotification(notif.id)}
                            className="text-slate-400 hover:text-rose-500 transition-colors"
                          >
                            <Trash size={12} />
                          </button>
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-zinc-400 mt-0.5 line-clamp-2">
                          {notif.description}
                        </p>
                        <span className="text-[9px] text-slate-400 dark:text-zinc-500 font-mono mt-1 block">
                          {new Date(notif.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Profile */}
        <div className="relative border-l pl-4 border-slate-200 dark:border-zinc-800" ref={profileRef} id="profile-parent">
          <button
            onClick={() => setShowProfilePanel(!showProfilePanel)}
            className="flex items-center gap-2 text-left focus:outline-none group"
            id="profile-trigger"
          >
            <div className="w-8 h-8 rounded-full bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 flex items-center justify-center text-xs font-semibold shadow-sm border border-slate-200 dark:border-zinc-700">
              P
            </div>
            <div className="hidden lg:block">
              <div className="text-xs font-medium text-slate-800 dark:text-zinc-200 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">Prashant</div>
              <div className="text-[10px] text-slate-400 dark:text-zinc-500 font-mono">prashantwzd@...</div>
            </div>
          </button>

          {showProfilePanel && (
            <div className="absolute right-0 mt-2 w-64 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-lg shadow-lg z-40 py-2 text-xs animate-in fade-in slide-in-from-top-1">
              <div className="px-3.5 py-2 border-b border-slate-100 dark:border-zinc-800">
                <div className="font-semibold text-slate-900 dark:text-zinc-50">Prashant Kumar</div>
                <div className="text-slate-400 dark:text-zinc-500 font-mono mt-0.5">{userEmail}</div>
              </div>
              <div className="px-3.5 py-2 font-mono text-[10px] text-slate-500 dark:text-zinc-400 border-b border-slate-100 dark:border-zinc-800 flex flex-col gap-0.5">
                <div>Client Region: INDIA (Asia-East1)</div>
                <div>Server Time: 2026-07-09</div>
                <div>Currency: INR (₹)</div>
              </div>
              <div className="p-1 border-b border-slate-100 dark:border-zinc-800">
                <div className="px-3 py-1.5 text-[10px] text-slate-400 dark:text-zinc-500 font-medium uppercase">Indian Broker Accounts</div>
                <div className="flex items-center justify-between px-3 py-1 text-slate-700 dark:text-zinc-300">
                  <span>Zerodha Kite</span>
                  <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 dark:bg-zinc-800 dark:text-zinc-400 text-[9px] font-medium border border-slate-200 dark:border-zinc-700">CONNECTED</span>
                </div>
                <div className="flex items-center justify-between px-3 py-1 text-slate-700 dark:text-zinc-300">
                  <span>Groww Mutual Funds</span>
                  <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 dark:bg-zinc-800 dark:text-zinc-400 text-[9px] font-medium border border-slate-200 dark:border-zinc-700">CONNECTED</span>
                </div>
              </div>
              <div className="p-1.5">
                <button
                  onClick={() => {
                    setShowProfilePanel(false);
                    onSignOut();
                  }}
                  className="w-full text-left px-3 py-2 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/20 rounded-md font-medium transition-colors"
                >
                  🚪 Log Out from Session
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
