/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Search, Plus, Trash, RotateCcw, AlertTriangle, Sparkles, CheckCircle, Info, X } from 'lucide-react';
import Sidebar from './components/Sidebar';
import Navbar from './components/Navbar';
import Dashboard from './components/Dashboard';
import TradingJournal from './components/TradingJournal';
import InvestmentPortfolio from './components/InvestmentPortfolio';
import Goals from './components/Goals';
import Settings from './components/Settings';
import Login from './components/Login';

import {
  Trade,
  Investment,
  Goal,
  FinanceNotification,
  UserSettings,
  GoalContribution,
  TradeStatus,
  InvestmentStatus,
  GoalStatus
} from './types';

import {
  INITIAL_TRADES,
  INITIAL_INVESTMENTS,
  INITIAL_GOALS,
  INITIAL_NOTIFICATIONS
} from './data/mockData';

// Undo Stack structure
interface UndoAction {
  type: 'trade' | 'investment' | 'goal';
  payload: any;
}

// Toast Notification structure
interface Toast {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info';
  undoAction?: () => void;
}

export default function App() {
  // Authentication session
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(() => {
    return localStorage.getItem('rupeeos_is_logged_in') === 'true';
  });
  const [userEmail, setUserEmail] = useState<string>(() => {
    return localStorage.getItem('rupeeos_logged_in_email') || 'prashant.kumar@rupeeos.in';
  });

  // Navigation Routing
  const [activeTab, setActiveTab] = useState<string>('dashboard');

  // Unified State Engine
  const [trades, setTrades] = useState<Trade[]>(() => {
    const saved = localStorage.getItem('rupeeos_trades');
    return saved ? JSON.parse(saved) : INITIAL_TRADES;
  });

  const [investments, setInvestments] = useState<Investment[]>(() => {
    const saved = localStorage.getItem('rupeeos_investments');
    return saved ? JSON.parse(saved) : INITIAL_INVESTMENTS;
  });

  const [goals, setGoals] = useState<Goal[]>(() => {
    const saved = localStorage.getItem('rupeeos_goals');
    return saved ? JSON.parse(saved) : INITIAL_GOALS;
  });

  const [notifications, setNotifications] = useState<FinanceNotification[]>(() => {
    const saved = localStorage.getItem('rupeeos_notifications');
    return saved ? JSON.parse(saved) : INITIAL_NOTIFICATIONS;
  });

  const [settings, setSettings] = useState<UserSettings>(() => {
    const saved = localStorage.getItem('rupeeos_settings');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        return { ...parsed, theme: 'light' };
      } catch (e) {
        // Fallback
      }
    }
    return {
      theme: 'light',
      currency: '₹',
      dateFormat: 'DD/MM/YYYY',
      notificationsEnabled: true
    };
  });

  const [cashBalance, setCashBalance] = useState<number>(() => {
    const saved = localStorage.getItem('rupeeos_cash');
    return saved ? Number(saved) : 0;
  });

  // Undo Delete Stack
  const [undoStack, setUndoStack] = useState<UndoAction[]>([]);

  // Toast State
  const [toasts, setToasts] = useState<Toast[]>([]);

  // Command Palette (⌘K) states
  const [showCommandPalette, setShowCommandPalette] = useState(false);
  const [commandSearch, setCommandSearch] = useState('');
  const [commandCursor, setCommandCursor] = useState(0);

  // Sync state to LocalStorage
  useEffect(() => {
    localStorage.setItem('rupeeos_trades', JSON.stringify(trades));
  }, [trades]);

  useEffect(() => {
    localStorage.setItem('rupeeos_investments', JSON.stringify(investments));
  }, [investments]);

  useEffect(() => {
    localStorage.setItem('rupeeos_goals', JSON.stringify(goals));
  }, [goals]);

  useEffect(() => {
    localStorage.setItem('rupeeos_notifications', JSON.stringify(notifications));
  }, [notifications]);

  useEffect(() => {
    const lightSettings = { ...settings, theme: 'light' as const };
    localStorage.setItem('rupeeos_settings', JSON.stringify(lightSettings));
    document.documentElement.classList.remove('dark');
  }, [settings]);

  useEffect(() => {
    localStorage.setItem('rupeeos_cash', cashBalance.toString());
  }, [cashBalance]);

  // Auto-clear stale dummy cash balance if no real data exists
  useEffect(() => {
    if (trades.length === 0 && investments.length === 0 && goals.length === 0 && cashBalance === 240000) {
      setCashBalance(0);
    }
  }, [trades, investments, goals, cashBalance]);

  const handleLogin = (email: string) => {
    setIsLoggedIn(true);
    setUserEmail(email);
    localStorage.setItem('rupeeos_is_logged_in', 'true');
    localStorage.setItem('rupeeos_logged_in_email', email);
    triggerToast('Access granted. Welcome to RupeeOS Ledger.', 'success');
  };

  const handleSignOut = () => {
    setIsLoggedIn(false);
    localStorage.removeItem('rupeeos_is_logged_in');
    localStorage.removeItem('rupeeos_logged_in_email');
    triggerToast('Session closed. Vault secured.', 'success');
  };

  // Global Keybind listeners (⌘K)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setShowCommandPalette(prev => !prev);
      }
      if (e.key === 'Escape') {
        setShowCommandPalette(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // TOAST TRIGGER HELPERS
  const triggerToast = (message: string, type: 'success' | 'error' | 'info' = 'success', undoAction?: () => void) => {
    const id = Math.random().toString();
    setToasts(prev => [...prev, { id, message, type, undoAction }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 5000);
  };

  // HEALTH SCORE CALCULATION
  const healthScore = React.useMemo(() => {
    let score = 70; // baseline

    // Factor 1: Emergency savings cushion (Goal Emergency Fund completion)
    const emFund = goals.find(g => g.category === 'Emergency Fund');
    if (emFund) {
      const emProgress = (emFund.currentAmount / emFund.targetAmount) * 100;
      if (emProgress >= 100) score += 10;
      else if (emProgress >= 50) score += 5;
    }

    // Factor 2: Portfolio asset base (Stocks + MFs)
    const totalPortfolio = investments.reduce((acc, i) => acc + i.currentValue, 0);
    if (totalPortfolio > 500000) score += 10;
    else if (totalPortfolio > 200000) score += 5;

    // Factor 3: Win Rate discipline
    const closed = trades.filter(t => t.status === TradeStatus.Closed);
    const wins = closed.filter(t => t.profitAndLoss > 0);
    const winRate = closed.length > 0 ? (wins.length / closed.length) * 100 : 0;
    if (winRate >= 55) score += 10;
    else if (winRate < 40 && closed.length > 0) score -= 10;

    return Math.max(Math.min(score, 100), 10);
  }, [trades, investments, goals]);

  // --- TRADES OPERATIONS ---
  const handleAddTrade = (newTrade: Omit<Trade, 'id' | 'profitAndLoss'> & { profitAndLoss?: number; capitalUsed?: number }) => {
    const fees = newTrade.fees !== undefined ? newTrade.fees : 20;
    let pnl = newTrade.profitAndLoss !== undefined ? newTrade.profitAndLoss : 0;
    
    // Calculate P/L for closed positions if not already pre-calculated
    if (newTrade.profitAndLoss === undefined && newTrade.status === TradeStatus.Closed && newTrade.exitPrice) {
      const directionFactor = newTrade.direction === 'Buy' ? 1 : -1;
      pnl = (newTrade.exitPrice - newTrade.entryPrice) * newTrade.quantity * directionFactor - fees;
    }

    const capitalUsed = newTrade.capitalUsed !== undefined
      ? newTrade.capitalUsed
      : (newTrade.quantity * newTrade.entryPrice);

    const trade: Trade = {
      ...newTrade,
      id: Math.random().toString(),
      profitAndLoss: Number(pnl.toFixed(2)),
      fees: Number(fees.toFixed(2)),
      capitalUsed: Number(capitalUsed.toFixed(2))
    };

    setTrades(prev => [trade, ...prev]);
    triggerToast(`Logged trade for ${trade.instrument} successfully!`, 'success');

    // Generate smart in-app notification trigger
    if (settings.notificationsEnabled) {
      const notif: FinanceNotification = {
        id: Math.random().toString(),
        title: 'New Position Logged',
        description: `Successfully logged a ${trade.direction} trade for ${trade.instrument} (${trade.type})`,
        date: new Date().toISOString(),
        category: 'Reminder',
        read: false
      };
      setNotifications(prev => [notif, ...prev]);
    }
  };

  const handleEditTrade = (updated: Trade) => {
    const capitalUsed = updated.quantity * updated.entryPrice;
    const finalUpdated = {
      ...updated,
      capitalUsed: Number(capitalUsed.toFixed(2))
    };
    setTrades(prev => prev.map(t => t.id === finalUpdated.id ? finalUpdated : t));
    triggerToast(`Trade ${finalUpdated.instrument} updated.`, 'success');
  };

  const handleDeleteTrade = (id: string) => {
    const tradeToDelete = trades.find(t => t.id === id);
    if (!tradeToDelete) return;

    // Push delete state to undo stack
    setUndoStack(prev => [...prev, { type: 'trade', payload: tradeToDelete }]);
    setTrades(prev => prev.filter(t => t.id !== id));

    triggerToast(`Deleted trade ${tradeToDelete.instrument}`, 'info', () => {
      // Revert action callback
      setTrades(prev => [tradeToDelete, ...prev]);
      triggerToast(`Restored trade ${tradeToDelete.instrument} to journal ledger.`, 'success');
    });
  };

  // --- INVESTMENTS OPERATIONS ---
  const handleAddInvestment = (newInv: Omit<Investment, 'id' | 'investedAmount' | 'currentValue' | 'profitAndLoss'>) => {
    const inv: Investment = {
      ...newInv,
      id: Math.random().toString(),
      investedAmount: newInv.quantity * newInv.averagePrice,
      currentValue: newInv.quantity * newInv.currentPrice,
      profitAndLoss: (newInv.currentPrice - newInv.averagePrice) * newInv.quantity
    };

    setInvestments(prev => [inv, ...prev]);
    triggerToast(`Added ${inv.assetName} holding context.`, 'success');
  };

  const handleEditInvestment = (updated: Investment) => {
    setInvestments(prev => prev.map(i => i.id === updated.id ? updated : i));
    triggerToast(`Holding ${updated.assetName} updated.`, 'success');
  };

  const handleDeleteInvestment = (id: string) => {
    const item = investments.find(i => i.id === id);
    if (!item) return;

    setUndoStack(prev => [...prev, { type: 'investment', payload: item }]);
    setInvestments(prev => prev.filter(i => i.id !== id));

    triggerToast(`Removed holding ${item.assetName}`, 'info', () => {
      setInvestments(prev => [item, ...prev]);
      triggerToast(`Restored holding ${item.assetName} successfully.`, 'success');
    });
  };

  // --- GOAL OPERATIONS ---
  const handleAddGoal = (newGoal: Omit<Goal, 'id' | 'contributions'>) => {
    const goal: Goal = {
      ...newGoal,
      id: Math.random().toString(),
      contributions: []
    };
    setGoals(prev => [goal, ...prev]);
    triggerToast(`Target goal ${goal.name} registered.`, 'success');
  };

  const handleEditGoal = (updated: Goal) => {
    setGoals(prev => prev.map(g => g.id === updated.id ? updated : g));
    triggerToast(`Goal ${updated.name} updated.`, 'success');
  };

  const handleDeleteGoal = (id: string) => {
    const item = goals.find(g => g.id === id);
    if (!item) return;

    setUndoStack(prev => [...prev, { type: 'goal', payload: item }]);
    setGoals(prev => prev.filter(g => g.id !== id));

    triggerToast(`Deleted goal milestone ${item.name}`, 'info', () => {
      setGoals(prev => [item, ...prev]);
      triggerToast(`Restored goal ${item.name}.`, 'success');
    });
  };

  const handleAddGoalContribution = (goalId: string, amount: number, notes?: string) => {
    // Add contribution block directly (unlimited money support, independent of cash/investment)
    const con: GoalContribution = {
      id: Math.random().toString(),
      date: new Date().toISOString().split('T')[0],
      amount,
      notes: notes || 'Top up saving'
    };

    setGoals(prev => prev.map(g => {
      if (g.id === goalId) {
        return {
          ...g,
          currentAmount: g.currentAmount + amount,
          contributions: [con, ...g.contributions]
        };
      }
      return g;
    }));

    triggerToast(`Contributed ₹${amount.toLocaleString()} successfully.`, 'success');
  };

  // --- BACKUP & SYNC PARAMETERS ---
  const handleExportBackup = () => {
    const payload = {
      trades,
      investments,
      goals,
      settings,
      cashBalance,
      exportVersion: 'RupeeOS-V1',
      exportedAt: new Date().toISOString()
    };

    const str = JSON.stringify(payload, null, 2);
    const blob = new Blob([str], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `RupeeOS_Ledger_Backup_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    triggerToast('Ledger backup JSON download triggered successfully!', 'success');
  };

  const handleImportBackup = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const parsed = JSON.parse(e.target?.result as string);
        if (parsed.exportVersion === 'RupeeOS-V1') {
          if (parsed.trades) setTrades(parsed.trades);
          if (parsed.investments) setInvestments(parsed.investments);
          if (parsed.goals) setGoals(parsed.goals);
          if (parsed.settings) setSettings(parsed.settings);
          if (parsed.cashBalance) setCashBalance(Number(parsed.cashBalance));
          
          triggerToast('Ledger database loaded successfully from JSON backup.', 'success');
        } else {
          triggerToast('Invalid backup file structure.', 'error');
        }
      } catch (err) {
        triggerToast('Failed to parse ledger backup. File may be corrupted.', 'error');
      }
    };
    reader.readAsText(file);
  };

  const handleResetLedger = () => {
    localStorage.clear();
    setTrades(INITIAL_TRADES);
    setInvestments(INITIAL_INVESTMENTS);
    setGoals(INITIAL_GOALS);
    setNotifications(INITIAL_NOTIFICATIONS);
    setCashBalance(0);
    setSettings({
      theme: 'light',
      currency: '₹',
      dateFormat: 'DD/MM/YYYY',
      notificationsEnabled: true
    });
    triggerToast('Ledger states reset to a clean slate.', 'success');
  };

  // --- COMMAND PALETTE (⌘K) ITEMS ---
  const commandsList = [
    { label: '🧭 Navigate: Dashboard overview', action: () => { setActiveTab('dashboard'); setShowCommandPalette(false); } },
    { label: '📊 Navigate: Trading Journal log', action: () => { setActiveTab('journal'); setShowCommandPalette(false); } },
    { label: '💼 Navigate: Investment holdings', action: () => { setActiveTab('portfolio'); setShowCommandPalette(false); } },
    { label: '🎯 Navigate: Goal Milestones', action: () => { setActiveTab('goals'); setShowCommandPalette(false); } },
    { label: '⚙️ Navigate: System settings', action: () => { setActiveTab('settings'); setShowCommandPalette(false); } },
    { label: '🔄 Run Ledger Factory reset', action: () => { handleResetLedger(); setShowCommandPalette(false); } },
    { label: '⬇️ Download Ledger JSON Backup', action: () => { handleExportBackup(); setShowCommandPalette(false); } }
  ];

  const filteredCommands = commandsList.filter(c =>
    c.label.toLowerCase().includes(commandSearch.toLowerCase())
  );

  if (!isLoggedIn) {
    return (
      <>
        <Login onLoginSuccess={handleLogin} defaultEmail={userEmail} />
        {/* --- FLOATING PREMIUM TOAST NOTIFICATION DRAWER --- */}
        <div className="fixed bottom-6 right-6 z-50 space-y-3 max-w-sm w-full pointer-events-none" id="toasts-portal">
          <AnimatePresence>
            {toasts.map((t) => (
              <motion.div
                key={t.id}
                initial={{ opacity: 0, y: 15, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, scale: 0.92, transition: { duration: 0.15 } }}
                className="p-4 bg-zinc-950 border border-zinc-850 rounded-lg shadow-xl pointer-events-auto flex gap-3 text-xs text-zinc-100"
              >
                <div className="text-sm">
                  {t.type === 'success' ? <CheckCircle className="text-emerald-500" size={16} /> : <AlertTriangle className="text-rose-500" size={16} />}
                </div>
                <div className="flex-1">
                  <p className="font-semibold text-zinc-50 leading-relaxed">{t.message}</p>
                </div>
                <button
                  onClick={() => setToasts(prev => prev.filter(item => item.id !== t.id))}
                  className="text-zinc-500 hover:text-zinc-300 self-start"
                >
                  <X size={14} />
                </button>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 dark:bg-zinc-950 dark:text-zinc-50 font-sans transition-colors duration-200 antialiased flex" id="app-root">
      
      {/* Sidebar navigation */}
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        healthScore={healthScore}
      />

      {/* Main container */}
      <div className="flex-1 flex flex-col min-w-0" id="main-content-area">
        
        {/* Top Navbar */}
        <Navbar
          activeTab={activeTab}
          settings={settings}
          setSettings={setSettings}
          notifications={notifications}
          setNotifications={setNotifications}
          onOpenCommandPalette={() => setShowCommandPalette(true)}
          onQuickAdd={(type) => {
            setActiveTab(type === 'trade' ? 'journal' : type === 'investment' ? 'portfolio' : 'goals');
          }}
          userEmail={userEmail}
          onSignOut={handleSignOut}
        />

        {/* View render area */}
        <main className="flex-1 p-6 overflow-y-auto max-w-7xl w-full mx-auto" id="router-viewport">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.15 }}
              className="h-full"
            >
              {activeTab === 'dashboard' && (
                <Dashboard
                  trades={trades}
                  investments={investments}
                  goals={goals}
                  cashBalance={cashBalance}
                  onNavigateToTab={(tab) => setActiveTab(tab)}
                  onOpenQuickAdd={(type) => {
                    setActiveTab(type === 'trade' ? 'journal' : type === 'investment' ? 'portfolio' : 'goals');
                  }}
                />
              )}

              {activeTab === 'journal' && (
                <TradingJournal
                  trades={trades}
                  onAddTrade={handleAddTrade}
                  onEditTrade={handleEditTrade}
                  onDeleteTrade={handleDeleteTrade}
                />
              )}

              {activeTab === 'portfolio' && (
                <InvestmentPortfolio
                  investments={investments}
                  onAddInvestment={handleAddInvestment}
                  onEditInvestment={handleEditInvestment}
                  onDeleteInvestment={handleDeleteInvestment}
                />
              )}

              {activeTab === 'goals' && (
                <Goals
                  goals={goals}
                  onAddGoal={handleAddGoal}
                  onEditGoal={handleEditGoal}
                  onDeleteGoal={handleDeleteGoal}
                  onAddContribution={handleAddGoalContribution}
                />
              )}

              {activeTab === 'settings' && (
                <Settings
                  settings={settings}
                  setSettings={setSettings}
                  cashBalance={cashBalance}
                  setCashBalance={setCashBalance}
                  onExportBackup={handleExportBackup}
                  onImportBackup={handleImportBackup}
                  onResetLedger={handleResetLedger}
                  onSuccessToast={(msg) => triggerToast(msg, 'success')}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* --- FLOATING PREMIUM TOAST NOTIFICATION DRAWER --- */}
      <div className="fixed bottom-6 right-6 z-50 space-y-3 max-w-sm w-full pointer-events-none" id="toasts-portal">
        <AnimatePresence>
          {toasts.map((t) => (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, y: 15, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, scale: 0.92, transition: { duration: 0.15 } }}
              className="p-4 bg-zinc-950 border border-zinc-850 rounded-lg shadow-xl pointer-events-auto flex gap-3 text-xs text-zinc-100"
            >
              <div className="text-sm">
                {t.type === 'success' ? <CheckCircle className="text-emerald-500" size={16} /> : <AlertTriangle className="text-rose-500" size={16} />}
              </div>
              <div className="flex-1">
                <p className="font-semibold text-zinc-50 leading-relaxed">{t.message}</p>
                {t.undoAction && (
                  <button
                    onClick={() => {
                      t.undoAction?.();
                      setToasts(prev => prev.filter(item => item.id !== t.id));
                    }}
                    className="mt-2 flex items-center gap-1 text-indigo-400 font-bold hover:underline bg-transparent border-none p-0 cursor-pointer text-[10px] uppercase tracking-wider"
                  >
                    <RotateCcw size={10} /> Undo Action
                  </button>
                )}
              </div>
              <button
                onClick={() => setToasts(prev => prev.filter(item => item.id !== t.id))}
                className="text-zinc-500 hover:text-zinc-300 self-start"
              >
                <X size={14} />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* --- COMMAND PALETTE MODAL (⌘K) --- */}
      <AnimatePresence>
        {showCommandPalette && (
          <div className="fixed inset-0 z-50 flex items-start justify-center pt-24 p-4" id="command-palette-backdrop">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
              onClick={() => setShowCommandPalette(false)}
            />

            {/* Modal Body */}
            <motion.div
              initial={{ opacity: 0, y: -15, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -15, scale: 0.98 }}
              className="relative w-full max-w-lg bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 rounded-lg shadow-2xl overflow-hidden text-xs"
            >
              {/* Search Bar */}
              <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-100 dark:border-zinc-800">
                <Search size={16} className="text-slate-400 dark:text-zinc-500" />
                <input
                  type="text"
                  placeholder="Type a directory navigation command or trigger action..."
                  value={commandSearch}
                  onChange={(e) => {
                    setCommandSearch(e.target.value);
                    setCommandCursor(0);
                  }}
                  className="flex-1 bg-transparent border-none text-slate-900 dark:text-zinc-50 focus:outline-none text-sm placeholder-slate-400 font-medium"
                  autoFocus
                />
                <kbd className="px-2 py-0.5 border rounded text-[10px] bg-slate-50 dark:bg-zinc-800 border-slate-200 dark:border-zinc-700 text-slate-400 dark:text-zinc-500">ESC</kbd>
              </div>

              {/* Items List */}
              <div className="max-h-64 overflow-y-auto p-2 space-y-0.5">
                {filteredCommands.length === 0 ? (
                  <div className="py-4 text-center text-slate-400 italic">No commands or actions match.</div>
                ) : (
                  filteredCommands.map((cmd, idx) => (
                    <button
                      key={cmd.label}
                      onClick={cmd.action}
                      className="w-full text-left p-2.5 rounded-md hover:bg-slate-50 dark:hover:bg-zinc-800/60 text-slate-800 dark:text-zinc-200 font-medium flex items-center justify-between group transition-colors"
                    >
                      <span>{cmd.label}</span>
                      <span className="opacity-0 group-hover:opacity-100 text-[10px] text-indigo-600 dark:text-indigo-400 font-bold transition-opacity font-mono uppercase tracking-widest">Execute ↵</span>
                    </button>
                  ))
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
