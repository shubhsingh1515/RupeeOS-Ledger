/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import {
  Search,
  Filter,
  Plus,
  ArrowUpDown,
  Download,
  X,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  TrendingDown,
  Info,
  SlidersHorizontal,
  CheckCircle2,
  BookOpen,
  AlertTriangle,
  Receipt,
  Edit2,
  Trash,
  Coins,
  Percent
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  LineChart,
  Line,
  ReferenceLine,
  BarChart,
  Bar,
  Cell
} from 'recharts';
import { Trade, MarketType, TradeType, TradeDirection, TradeStatus } from '../types';

interface TradingJournalProps {
  trades: Trade[];
  onAddTrade: (t: Omit<Trade, 'id' | 'profitAndLoss'> & { profitAndLoss?: number }) => void;
  onEditTrade: (t: Trade) => void;
  onDeleteTrade: (id: string) => void;
}

// Highly accurate Indian Stock Trading Taxes & Charges (aligned with INDmoney / Groww / Zerodha)
export interface IndianChargesBreakdown {
  brokerage: number;
  stt: number;
  txnCharge: number;
  sebiFee: number;
  stampDuty: number;
  gst: number;
  total: number;
}

export function calculateIndianCharges(
  qty: number,
  buyPrice: number,
  sellPrice: number | undefined,
  isClosed: boolean,
  isDelivery: boolean = false // Intraday vs Delivery
): IndianChargesBreakdown {
  const buyValue = qty * buyPrice;
  const sellValue = sellPrice && isClosed ? qty * sellPrice : 0;
  const totalTurnover = buyValue + sellValue;

  // 1. Brokerage: min(₹20, 0.05% of trade value) per leg
  const buyBrokerage = Math.min(20, 0.0005 * buyValue);
  const sellBrokerage = isClosed ? Math.min(20, 0.0005 * sellValue) : 0;
  const brokerage = buyBrokerage + sellBrokerage;

  // 2. STT (Securities Transaction Tax)
  // Intraday: 0.025% on Sell side only
  // Delivery: 0.1% on both Buy & Sell sides
  let stt = 0;
  if (isDelivery) {
    stt += 0.001 * buyValue;
    if (isClosed) {
      stt += 0.001 * sellValue;
    }
  } else {
    if (isClosed) {
      stt += 0.00025 * sellValue;
    }
  }

  // 3. Exchange Transaction Charges (NSE standard: 0.00322% of total turnover)
  const txnCharge = 0.0000322 * totalTurnover;

  // 4. SEBI Turnover Fees: 0.0001% of total turnover (₹10 per crore)
  const sebiFee = 0.000001 * totalTurnover;

  // 5. Stamp Duty: Intraday 0.003% / Delivery 0.015% on Buy side only
  const stampDuty = isDelivery ? 0.00015 * buyValue : 0.00003 * buyValue;

  // 6. GST: 18% of (Brokerage + Exchange Txn Charges + SEBI fee)
  const gst = 0.18 * (brokerage + txnCharge + sebiFee);

  const total = brokerage + stt + txnCharge + sebiFee + stampDuty + gst;

  return {
    brokerage: Number(brokerage.toFixed(2)),
    stt: Number(stt.toFixed(2)),
    txnCharge: Number(txnCharge.toFixed(2)),
    sebiFee: Number(sebiFee.toFixed(2)),
    stampDuty: Number(stampDuty.toFixed(2)),
    gst: Number(gst.toFixed(2)),
    total: Number(total.toFixed(2))
  };
}

export default function TradingJournal({
  trades,
  onAddTrade,
  onEditTrade,
  onDeleteTrade
}: TradingJournalProps) {
  const [journalSubTab, setJournalSubTab] = useState<'all' | 'open' | 'analytics' | 'capital' | 'diaries'>('all');
  
  // Trade diaries state variables
  const [selectedDiaryTradeId, setSelectedDiaryTradeId] = useState<string | null>(null);
  const [diarySetup, setDiarySetup] = useState('');
  const [diaryNotes, setDiaryNotes] = useState('');
  const [diaryEmotionBefore, setDiaryEmotionBefore] = useState('');
  const [diaryEmotionAfter, setDiaryEmotionAfter] = useState('');
  const [diaryMistakes, setDiaryMistakes] = useState('');
  const [diaryLessons, setDiaryLessons] = useState('');
  const [diaryTags, setDiaryTags] = useState<string[]>([]);
  const [newDiaryTag, setNewDiaryTag] = useState('');

  // Sync selected trade info to local state inputs
  React.useEffect(() => {
    if (selectedDiaryTradeId) {
      const selectedT = trades.find(t => t.id === selectedDiaryTradeId);
      if (selectedT) {
        setDiarySetup(selectedT.setup || '');
        setDiaryNotes(selectedT.notes || '');
        setDiaryEmotionBefore(selectedT.emotionBefore || '');
        setDiaryEmotionAfter(selectedT.emotionAfter || '');
        setDiaryMistakes(selectedT.mistakes || '');
        setDiaryLessons(selectedT.lessonsLearned || '');
        setDiaryTags(selectedT.tags || []);
      }
    } else if (trades.length > 0) {
      setSelectedDiaryTradeId(trades[0].id);
    }
  }, [selectedDiaryTradeId]);

  const handleSaveDiary = () => {
    if (!selectedDiaryTradeId) return;
    const originalTrade = trades.find(t => t.id === selectedDiaryTradeId);
    if (!originalTrade) return;

    const updatedTrade: Trade = {
      ...originalTrade,
      setup: diarySetup,
      notes: diaryNotes,
      emotionBefore: diaryEmotionBefore,
      emotionAfter: diaryEmotionAfter,
      mistakes: diaryMistakes,
      lessonsLearned: diaryLessons,
      tags: diaryTags
    };

    onEditTrade(updatedTrade);
  };

  const [tradingCapital, setTradingCapital] = useState<number>(() => {
    const saved = localStorage.getItem('rupeeos_trading_capital');
    return saved ? Number(saved) : 40000;
  });
  const [isEditingCapital, setIsEditingCapital] = useState(false);
  const [tempCapital, setTempCapital] = useState(String(tradingCapital));

  const handleSaveCapital = () => {
    const num = Number(tempCapital);
    if (!isNaN(num) && num > 0) {
      setTradingCapital(num);
      localStorage.setItem('rupeeos_trading_capital', String(num));
      setIsEditingCapital(false);
    }
  };
  
  // Search & Filters
  const [search, setSearch] = useState('');
  const [chargesTypeFilter, setChargesTypeFilter] = useState<'All' | 'Intraday' | 'Delivery'>('All');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [monthFilter, setMonthFilter] = useState<string>('All');
  const [sortField, setSortField] = useState<keyof Trade>('date');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  
  // Pagination
  const [page, setPage] = useState(1);
  const itemsPerPage = 8;

  // Drawer & Modals
  const [drawerTrade, setDrawerTrade] = useState<Trade | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingTrade, setEditingTrade] = useState<Trade | null>(null);
  const [showCelebrationModal, setShowCelebrationModal] = useState(false);

  // Simplified Add Trade form state
  const [newTrade, setNewTrade] = useState({
    date: new Date().toISOString().split('T')[0],
    instrument: '',
    quantity: 1,
    entryPrice: 0,
    exitPrice: '' as string | number, // can be blank
    isDelivery: false // Intraday charges by default, toggleable to Delivery
  });

  // Derived calculations for a single trade row
  const getTradeDetails = (t: Trade) => {
    const isDelivery = t.type === TradeType.Swing || t.type === TradeType.Positional;
    const isClosed = t.status === TradeStatus.Closed;
    const currentPrice = t.currentPrice !== undefined ? t.currentPrice : t.entryPrice;
    
    const grossPnl = isClosed
      ? (t.direction === TradeDirection.Sell ? (t.entryPrice - (t.exitPrice || 0)) * t.quantity : ((t.exitPrice || 0) - t.entryPrice) * t.quantity)
      : (t.direction === TradeDirection.Sell ? (t.entryPrice - currentPrice) * t.quantity : (currentPrice - t.entryPrice) * t.quantity);
    
    // Compute actual charges using INDmoney formula
    const chargesBreakdown = calculateIndianCharges(
      t.quantity,
      t.entryPrice,
      isClosed ? t.exitPrice : currentPrice,
      isClosed,
      isDelivery
    );

    return {
      grossPnl,
      charges: chargesBreakdown,
      netPnl: grossPnl - chargesBreakdown.total
    };
  };

  const accountMetrics = useMemo(() => {
    const closed = trades
      .filter(t => t.status === TradeStatus.Closed)
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    
    const open = trades.filter(t => t.status === TradeStatus.Open);
    
    let openCapitalUsed = 0;
    let openUnrealizedPnL = 0;
    
    open.forEach(t => {
      openCapitalUsed += t.quantity * t.entryPrice;
      const currentPrice = t.currentPrice !== undefined ? t.currentPrice : t.entryPrice;
      const gross = (currentPrice - t.entryPrice) * t.quantity;
      const tDetails = getTradeDetails(t);
      openUnrealizedPnL += tDetails.netPnl;
    });

    const totalClosedPnL = closed.reduce((sum, t) => sum + getTradeDetails(t).netPnl, 0);
    const currentEquity = tradingCapital + totalClosedPnL + openUnrealizedPnL;

    const equityCurve: { date: string; equity: number; peak: number; drawdown: number; label: string }[] = [];
    
    let runningEquity = tradingCapital;
    let runningPeak = tradingCapital;
    
    equityCurve.push({
      date: 'Start',
      equity: runningEquity,
      peak: runningPeak,
      drawdown: 0,
      label: 'Added Capital'
    });

    closed.forEach((t) => {
      runningEquity += getTradeDetails(t).netPnl;
      if (runningEquity > runningPeak) {
        runningPeak = runningEquity;
      }
      const dd = ((runningPeak - runningEquity) / runningPeak) * 100;
      equityCurve.push({
        date: t.date,
        equity: runningEquity,
        peak: runningPeak,
        drawdown: Number(dd.toFixed(2)),
        label: `Closed: ${t.instrument}`
      });
    });

    const finalEquity = currentEquity;
    if (finalEquity > runningPeak) {
      runningPeak = finalEquity;
    }
    const finalDD = ((runningPeak - finalEquity) / runningPeak) * 100;
    
    equityCurve.push({
      date: 'Current',
      equity: finalEquity,
      peak: runningPeak,
      drawdown: Number(finalDD.toFixed(2)),
      label: 'With Open Positions'
    });

    const maxDrawdown = Math.max(...equityCurve.map(pt => pt.drawdown), 0);
    const activeDrawdown = finalDD;

    const totalReturnPnL = totalClosedPnL + openUnrealizedPnL;
    const returnPercent = (totalReturnPnL / tradingCapital) * 100;

    return {
      openCapitalUsed,
      openUnrealizedPnL,
      totalClosedPnL,
      currentEquity,
      equityCurve,
      maxDrawdown,
      activeDrawdown,
      totalReturnPnL,
      returnPercent,
      openCount: open.length
    };
  }, [trades, tradingCapital]);

  // Month-by-month return on overall capital (aligned with Groww & INDmoney analytics)
  const monthlyMetrics = useMemo(() => {
    const monthlyData: Record<string, {
      year: number;
      month: number;
      monthName: string;
      label: string;
      grossPnl: number;
      netPnl: number;
      tradesCount: number;
    }> = {};

    trades.forEach((t) => {
      try {
        const dateObj = new Date(t.date);
        if (isNaN(dateObj.getTime())) return;

        const year = dateObj.getFullYear();
        const month = dateObj.getMonth(); // 0-11
        const monthName = dateObj.toLocaleString('en-US', { month: 'long' });
        const key = `${year}-${String(month + 1).padStart(2, '0')}`;
        
        const details = getTradeDetails(t);

        if (!monthlyData[key]) {
          monthlyData[key] = {
            year,
            month,
            monthName,
            label: `${monthName.substring(0, 3)} '${String(year).substring(2)}`,
            grossPnl: 0,
            netPnl: 0,
            tradesCount: 0
          };
        }

        monthlyData[key].grossPnl += details.grossPnl;
        monthlyData[key].netPnl += details.netPnl;
        monthlyData[key].tradesCount += 1;
      } catch (err) {
        // ignore
      }
    });

    // Sort chronologically
    const sortedKeys = Object.keys(monthlyData).sort();
    
    // We compute percentage returns on overall capital (tradingCapital)
    const dataList = sortedKeys.map((key) => {
      const monthObj = monthlyData[key];
      const returnPercent = tradingCapital > 0 ? (monthObj.netPnl / tradingCapital) * 100 : 0;
      const hitTarget = returnPercent >= 4.0;
      return {
        ...monthObj,
        returnPercent,
        hitTarget
      };
    });

    // Is there any month that hit the 4% target?
    const targetAchievedMonths = dataList.filter(item => item.hitTarget);
    const anyMonthHitTarget = targetAchievedMonths.length > 0;

    return {
      dataList,
      anyMonthHitTarget,
      targetAchievedMonths
    };
  }, [trades, tradingCapital]);



  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 2
    }).format(val);
  };

  const getPAndLColor = (val: number) => {
    return val > 0 ? 'text-emerald-500 dark:text-emerald-400' : val < 0 ? 'text-rose-500 dark:text-rose-400' : 'text-slate-400';
  };

  const handleSort = (field: keyof Trade) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('desc');
    }
  };

  // Filter & Search Implementation
  const filteredTrades = useMemo(() => {
    return trades
      .filter((t) => {
        const matchesSearch = t.instrument.toLowerCase().includes(search.toLowerCase());
        const isDelivery = t.type === TradeType.Swing || t.type === TradeType.Positional;
        const matchesChargesType =
          chargesTypeFilter === 'All' ||
          (chargesTypeFilter === 'Delivery' && isDelivery) ||
          (chargesTypeFilter === 'Intraday' && !isDelivery);
        
        const matchesStatus = statusFilter === 'All' || t.status === statusFilter;

        let matchesMonth = true;
        if (monthFilter !== 'All') {
          try {
            const dateObj = new Date(t.date);
            if (!isNaN(dateObj.getTime())) {
              const monthName = dateObj.toLocaleString('en-US', { month: 'long' });
              matchesMonth = monthName === monthFilter;
            } else {
              matchesMonth = false;
            }
          } catch (e) {
            matchesMonth = false;
          }
        }

        if (journalSubTab === 'open') {
          return matchesSearch && matchesChargesType && matchesMonth && t.status === TradeStatus.Open;
        }

        return matchesSearch && matchesChargesType && matchesMonth && matchesStatus;
      })
      .sort((a, b) => {
        let valA = a[sortField];
        let valB = b[sortField];

        if (valA === undefined) return 1;
        if (valB === undefined) return -1;

        if (typeof valA === 'string') {
          return sortOrder === 'asc' 
            ? valA.localeCompare(valB as string) 
            : (valB as string).localeCompare(valA);
        } else {
          return sortOrder === 'asc' 
            ? (valA as number) - (valB as number) 
            : (valB as number) - (valA as number);
        }
      });
  }, [trades, search, chargesTypeFilter, statusFilter, monthFilter, sortField, sortOrder, journalSubTab]);

  const paginatedTrades = useMemo(() => {
    const start = (page - 1) * itemsPerPage;
    return filteredTrades.slice(start, start + itemsPerPage);
  }, [filteredTrades, page]);

  const totalPages = Math.ceil(filteredTrades.length / itemsPerPage) || 1;

  // Add Submit
  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTrade.instrument) return;

    const parsedExitPrice = newTrade.exitPrice !== '' ? Number(newTrade.exitPrice) : undefined;
    const isClosed = parsedExitPrice !== undefined && parsedExitPrice > 0;
    const status = isClosed ? TradeStatus.Closed : TradeStatus.Open;
    const tradeType = newTrade.isDelivery ? TradeType.Swing : TradeType.Intraday;

    // Calculate Indian stock taxes
    const charges = calculateIndianCharges(
      newTrade.quantity,
      newTrade.entryPrice,
      parsedExitPrice,
      isClosed,
      newTrade.isDelivery
    );

    const grossPnl = isClosed ? (parsedExitPrice - newTrade.entryPrice) * newTrade.quantity : 0;
    const netPnl = isClosed ? grossPnl - charges.total : -charges.total;
    const capitalUsed = Number(newTrade.quantity) * Number(newTrade.entryPrice);

    onAddTrade({
      date: newTrade.date,
      broker: 'INDmoney',
      market: MarketType.NSE,
      instrument: newTrade.instrument.toUpperCase().trim(),
      type: tradeType,
      direction: TradeDirection.Buy,
      quantity: Number(newTrade.quantity),
      entryPrice: Number(newTrade.entryPrice),
      currentPrice: Number(newTrade.entryPrice), // default to entry price
      exitPrice: isClosed ? parsedExitPrice : undefined,
      status: status,
      fees: charges.total,
      profitAndLoss: Number(netPnl.toFixed(2)),
      capitalUsed: Number(capitalUsed.toFixed(2)),
      setup: newTrade.isDelivery ? 'Delivery / Swing' : 'Intraday Trade',
      tags: [],
      notes: ''
    });

    setShowAddModal(false);
    setNewTrade({
      date: new Date().toISOString().split('T')[0],
      instrument: '',
      quantity: 1,
      entryPrice: 0,
      exitPrice: '',
      isDelivery: false
    });
  };

  // Edit Submit
  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTrade) return;

    const hasExitPrice = editingTrade.exitPrice !== undefined && editingTrade.exitPrice !== null && editingTrade.exitPrice !== '';
    const parsedExit = hasExitPrice ? Number(editingTrade.exitPrice) : undefined;
    const isClosed = parsedExit !== undefined && parsedExit > 0;
    const status = isClosed ? TradeStatus.Closed : TradeStatus.Open;

    const isDelivery = editingTrade.type === TradeType.Swing || editingTrade.type === TradeType.Positional;

    const currentPrice = editingTrade.currentPrice !== undefined ? editingTrade.currentPrice : editingTrade.entryPrice;

    const charges = calculateIndianCharges(
      editingTrade.quantity,
      editingTrade.entryPrice,
      isClosed ? parsedExit : currentPrice,
      isClosed,
      isDelivery
    );

    const grossPnl = isClosed 
      ? (parsedExit - editingTrade.entryPrice) * editingTrade.quantity 
      : (currentPrice - editingTrade.entryPrice) * editingTrade.quantity;
    const netPnl = grossPnl - charges.total;
    const capitalUsed = Number(editingTrade.quantity) * Number(editingTrade.entryPrice);

    const updated: Trade = {
      ...editingTrade,
      instrument: editingTrade.instrument.toUpperCase().trim(),
      quantity: Number(editingTrade.quantity),
      entryPrice: Number(editingTrade.entryPrice),
      currentPrice: isClosed ? undefined : currentPrice,
      exitPrice: isClosed ? parsedExit : undefined,
      status: status,
      fees: charges.total,
      capitalUsed: Number(capitalUsed.toFixed(2)),
      profitAndLoss: Number(netPnl.toFixed(2))
    };

    onEditTrade(updated);
    setShowEditModal(false);
    if (drawerTrade?.id === editingTrade.id) {
      setDrawerTrade(updated);
    }
  };

  const exportCSV = () => {
    const headers = 'ID,Date,Instrument,Type,Qty,Avg Buy,Avg Sell,Gross P&L,Charges,Net P&L,Status\n';
    const rows = trades.map(t => {
      const details = getTradeDetails(t);
      return `"${t.id}","${t.date}","${t.instrument}","${t.type}",${t.quantity},${t.entryPrice},${t.exitPrice || ''},${details.grossPnl.toFixed(2)},${details.charges.total.toFixed(2)},${details.netPnl.toFixed(2)},"${t.status}"`;
    }).join('\n');
    
    const blob = new Blob([headers + rows], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.setAttribute('href', url);
    a.setAttribute('download', `RupeeOS_Trading_Journal_${new Date().toISOString().split('T')[0]}.csv`);
    a.click();
  };

  // Unified Analytics Metrics using INDmoney correct taxes
  const closedTrades = useMemo(() => trades.filter(t => t.status === TradeStatus.Closed), [trades]);
  const winTrades = useMemo(() => closedTrades.filter(t => getTradeDetails(t).netPnl > 0), [closedTrades]);
  const lossTrades = useMemo(() => closedTrades.filter(t => getTradeDetails(t).netPnl < 0), [closedTrades]);

  const totalClosedNetPnL = useMemo(() => closedTrades.reduce((acc, t) => acc + getTradeDetails(t).netPnl, 0), [closedTrades]);
  const totalClosedGrossPnL = useMemo(() => closedTrades.reduce((acc, t) => acc + getTradeDetails(t).grossPnl, 0), [closedTrades]);
  const totalClosedCharges = useMemo(() => closedTrades.reduce((acc, t) => acc + getTradeDetails(t).charges.total, 0), [closedTrades]);

  const averageWin = useMemo(() => winTrades.length > 0 ? winTrades.reduce((acc, t) => acc + getTradeDetails(t).netPnl, 0) / winTrades.length : 0, [winTrades]);
  const averageLoss = useMemo(() => lossTrades.length > 0 ? Math.abs(lossTrades.reduce((acc, t) => acc + getTradeDetails(t).netPnl, 0)) / lossTrades.length : 0, [lossTrades]);

  const openTrades = useMemo(() => trades.filter(t => t.status === TradeStatus.Open), [trades]);
  const unrealizedCharges = useMemo(() => openTrades.reduce((acc, t) => acc + getTradeDetails(t).charges.total, 0), [openTrades]);

  return (
    <div className="space-y-6" id="trading-journal-view">
      
      {/* TRADING CAPITAL & DRAWDOWN ANALYTICS OVERVIEW STRIP */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" id="trading-account-capital-strip">
        {/* Card 1: Trading Capital & Equity */}
        <div className="p-4 bg-white dark:bg-zinc-900 border border-slate-100 dark:border-zinc-800 rounded-2xl shadow-sm relative overflow-hidden group">
          <div className="flex justify-between items-start">
            <span className="text-[10px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider font-mono">Net Account Value</span>
            <Coins size={14} className="text-indigo-500" />
          </div>
          <div className="mt-1 flex items-baseline gap-1.5">
            <h4 className="text-xl font-extrabold text-slate-900 dark:text-zinc-50 font-display">
              {formatCurrency(accountMetrics.currentEquity)}
            </h4>
          </div>
          <div className="text-[10px] text-slate-500 mt-1 flex items-center justify-between">
            <span>Capital Added: <strong>{formatCurrency(tradingCapital)}</strong></span>
            <button 
              onClick={() => {
                setTempCapital(String(tradingCapital));
                setIsEditingCapital(true);
              }}
              className="text-indigo-600 dark:text-indigo-400 hover:underline font-bold"
            >
              Modify
            </button>
          </div>
          {isEditingCapital && (
            <div className="absolute inset-0 bg-white/95 dark:bg-zinc-900/95 p-3 flex flex-col justify-between z-10 animate-in fade-in duration-150">
              <span className="text-[9px] font-bold text-slate-400 uppercase font-mono">Update Added Capital</span>
              <div className="flex gap-2 mt-1">
                <input
                  type="number"
                  value={tempCapital}
                  onChange={(e) => setTempCapital(e.target.value)}
                  className="flex-1 px-2 py-1 text-xs border rounded-lg bg-slate-50 dark:bg-zinc-950 font-mono focus:outline-none"
                  autoFocus
                />
                <button 
                  onClick={handleSaveCapital}
                  className="px-2.5 py-1 bg-indigo-600 text-white font-bold text-[10px] rounded-lg hover:bg-indigo-700"
                >
                  Save
                </button>
                <button 
                  onClick={() => setIsEditingCapital(false)}
                  className="px-2.5 py-1 bg-slate-100 dark:bg-zinc-800 text-slate-500 text-[10px] rounded-lg hover:bg-slate-200"
                >
                  ✕
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Card 2: Active Open Positions */}
        <div className="p-4 bg-white dark:bg-zinc-900 border border-slate-100 dark:border-zinc-800 rounded-2xl shadow-sm">
          <div className="flex justify-between items-start">
            <span className="text-[10px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider font-mono">Active Positions</span>
            <span className="flex h-2 w-2 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
          </div>
          <h4 className="text-xl font-extrabold text-slate-900 dark:text-zinc-50 font-display mt-1">
            {accountMetrics.openCount} Open Trades
          </h4>
          <p className="text-[10px] text-slate-500 mt-1">
            Used: <strong>{formatCurrency(accountMetrics.openCapitalUsed)}</strong> | Free: <strong>{formatCurrency(Math.max(0, tradingCapital - accountMetrics.openCapitalUsed))}</strong>
          </p>
        </div>

        {/* Card 3: Unrealized & Total Return */}
        <div className="p-4 bg-white dark:bg-zinc-900 border border-slate-100 dark:border-zinc-800 rounded-2xl shadow-sm">
          <span className="text-[10px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider font-mono block">Unrealized Return</span>
          <h4 className={`text-xl font-extrabold font-display mt-1 ${getPAndLColor(accountMetrics.openUnrealizedPnL)}`}>
            {accountMetrics.openUnrealizedPnL >= 0 ? '+' : ''}{formatCurrency(accountMetrics.openUnrealizedPnL)}
          </h4>
          <div className="text-[10px] text-slate-500 mt-1 flex justify-between">
            <span>ROI Rate: <strong className={getPAndLColor(accountMetrics.returnPercent)}>{accountMetrics.returnPercent >= 0 ? '+' : ''}{accountMetrics.returnPercent.toFixed(2)}%</strong></span>
            <span>Realized: <strong>{formatCurrency(accountMetrics.totalClosedPnL)}</strong></span>
          </div>
        </div>

        {/* Card 4: Account Drawdown */}
        <div className="p-4 bg-white dark:bg-zinc-900 border border-slate-100 dark:border-zinc-800 rounded-2xl shadow-sm">
          <span className="text-[10px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider font-mono block">Current Drawdown</span>
          <h4 className={`text-xl font-extrabold font-display mt-1 ${accountMetrics.activeDrawdown > 0 ? 'text-rose-500 dark:text-rose-400 animate-pulse' : 'text-emerald-500'}`}>
            {accountMetrics.activeDrawdown.toFixed(2)}%
          </h4>
          <p className="text-[10px] text-slate-500 mt-1">
            Max Peak-to-Trough Drawdown: <strong className="text-rose-500">{accountMetrics.maxDrawdown.toFixed(2)}%</strong>
          </p>
        </div>
      </div>

      {/* Sub Menu / Filter bar */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white dark:bg-zinc-900 border border-slate-100 dark:border-zinc-800 p-4 rounded-2xl shadow-sm">
        <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-zinc-800 rounded-xl shrink-0 overflow-x-auto max-w-full">
          <button
            onClick={() => setJournalSubTab('all')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold tracking-tight transition-all ${journalSubTab === 'all' ? 'bg-white text-slate-900 shadow-sm dark:bg-zinc-950 dark:text-zinc-50' : 'text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-200'}`}
          >
            📋 All Positions
          </button>
          <button
            onClick={() => setJournalSubTab('open')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold tracking-tight transition-all flex items-center gap-1 ${journalSubTab === 'open' ? 'bg-white text-slate-900 shadow-sm dark:bg-zinc-950 dark:text-zinc-50' : 'text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-200'}`}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-pulse" />
            Active ({openTrades.length} Open)
          </button>
          <button
            onClick={() => setJournalSubTab('analytics')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold tracking-tight transition-all ${journalSubTab === 'analytics' ? 'bg-white text-slate-900 shadow-sm dark:bg-zinc-950 dark:text-zinc-50' : 'text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-200'}`}
          >
            📊 Analytics & Taxes
          </button>
          <button
            onClick={() => setJournalSubTab('capital')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold tracking-tight transition-all flex items-center gap-1 ${journalSubTab === 'capital' ? 'bg-white text-slate-900 shadow-sm dark:bg-zinc-950 dark:text-zinc-50' : 'text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-200'}`}
          >
            📉 Capital & Drawdown
          </button>
          <button
            onClick={() => setJournalSubTab('diaries')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold tracking-tight transition-all flex items-center gap-1 ${journalSubTab === 'diaries' ? 'bg-white text-slate-900 shadow-sm dark:bg-zinc-950 dark:text-zinc-50' : 'text-slate-500 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-zinc-200'}`}
          >
            💭 Trade Diaries
          </button>
        </div>

        <div className="flex items-center gap-2.5 w-full sm:w-auto">
          {journalSubTab !== 'analytics' && journalSubTab !== 'diaries' && (
            <button
              onClick={exportCSV}
              className="flex items-center gap-2 px-3 py-2 text-xs font-semibold text-slate-700 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800 rounded-xl border border-slate-200 dark:border-zinc-800 shadow-sm shrink-0 transition-colors"
            >
              <Download size={14} /> Export CSV
            </button>
          )}
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-2 px-4 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-sm tracking-tight shrink-0 transition-all active:scale-95"
          >
            <Plus size={14} /> Add Trade Log
          </button>
        </div>
      </div>

      {/* Analytics Matrix tab */}
      {journalSubTab === 'analytics' ? (
        <div className="space-y-6">
          {/* Target 4% Monthly Goal Celebration Banner */}
          {monthlyMetrics.anyMonthHitTarget && (
            <div className="p-4 bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900/50 rounded-2xl shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4 animate-in fade-in duration-300">
              <div className="flex items-center gap-3">
                <div className="p-2.5 bg-emerald-500 text-white rounded-xl shadow-md shrink-0">
                  <CheckCircle2 size={20} />
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 dark:text-zinc-50 text-xs sm:text-sm font-display">Target Achieved! Monthly Goal Cleared 🚀</h4>
                  <p className="text-[10px] text-slate-500 dark:text-zinc-400 mt-0.5">
                    You achieved your target of <strong className="text-emerald-600 dark:text-emerald-400 font-bold">4% or more return</strong> on overall capital in:{' '}
                    <span className="font-extrabold font-mono text-emerald-600 dark:text-emerald-400">
                      {monthlyMetrics.targetAchievedMonths.map(m => `${m.monthName} ${m.year} (${m.returnPercent.toFixed(1)}%)`).join(', ')}
                    </span>
                  </p>
                </div>
              </div>
              <button 
                onClick={() => setShowCelebrationModal(true)}
                className="px-4 py-2 bg-emerald-500 hover:bg-emerald-600 active:scale-95 text-white font-extrabold text-[11px] rounded-xl tracking-wide uppercase shadow transition-all shrink-0 flex items-center gap-1.5"
              >
                🎉 This month you achieved goal of 4%
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 bg-white dark:bg-zinc-900 border border-slate-100 dark:border-zinc-800 rounded-2xl shadow-sm">
              <span className="text-[10px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider font-mono">Win Rate</span>
              <h4 className="text-2xl font-extrabold text-slate-900 dark:text-zinc-50 font-display mt-1">
                {closedTrades.length > 0 ? Math.round((winTrades.length / closedTrades.length) * 100) : 0}%
              </h4>
              <p className="text-[10px] text-slate-500 mt-1">{winTrades.length} Win / {closedTrades.length} Trades</p>
            </div>

            <div className="p-4 bg-white dark:bg-zinc-900 border border-slate-100 dark:border-zinc-800 rounded-2xl shadow-sm">
              <span className="text-[10px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider font-mono">Net Realized P&L</span>
              <h4 className={`text-2xl font-extrabold font-display mt-1 ${getPAndLColor(totalClosedNetPnL)}`}>
                {totalClosedNetPnL >= 0 ? '+' : ''}{formatCurrency(totalClosedNetPnL)}
              </h4>
              <p className="text-[10px] text-slate-500 mt-1">Gross: {formatCurrency(totalClosedGrossPnL)}</p>
            </div>

            <div className="p-4 bg-white dark:bg-zinc-900 border border-slate-100 dark:border-zinc-800 rounded-2xl shadow-sm">
              <span className="text-[10px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider font-mono">Taxes & Charges Paid</span>
              <h4 className="text-2xl font-extrabold text-rose-500 dark:text-rose-400 font-display mt-1">
                {formatCurrency(totalClosedCharges)}
              </h4>
              <p className="text-[10px] text-slate-500 mt-1">Realized govt taxes & fees</p>
            </div>

            <div className="p-4 bg-white dark:bg-zinc-900 border border-slate-100 dark:border-zinc-800 rounded-2xl shadow-sm">
              <span className="text-[10px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider font-mono">Unrealized Charges</span>
              <h4 className="text-2xl font-extrabold text-slate-500 font-display mt-1">
                {formatCurrency(unrealizedCharges)}
              </h4>
              <p className="text-[10px] text-slate-500 mt-1">From {openTrades.length} active positions</p>
            </div>
          </div>

          {/* Month by Month Capital Return Chart Card */}
          <div className="p-5 bg-white dark:bg-zinc-900 border border-slate-100 dark:border-zinc-800 rounded-2xl shadow-sm space-y-5">
            <div className="flex justify-between items-center">
              <div>
                <h3 className="font-semibold text-slate-900 dark:text-zinc-100 font-display text-sm">Month-by-Month Return Chart (Overall Capital)</h3>
                <p className="text-[10px] text-slate-500 font-mono">Net return % and actual amount relative to overall trading capital ({formatCurrency(tradingCapital)})</p>
              </div>
              <div className="flex gap-3">
                <span className="flex items-center gap-1 text-[9px] text-slate-400 font-bold font-mono">
                  <span className="w-2.5 h-2.5 bg-emerald-500 rounded" />
                  Positive %
                </span>
                <span className="flex items-center gap-1 text-[9px] text-slate-400 font-bold font-mono">
                  <span className="w-2.5 h-2.5 bg-rose-500 rounded" />
                  Negative %
                </span>
              </div>
            </div>

            {monthlyMetrics.dataList.length === 0 ? (
              <div className="text-center py-12 text-slate-400 italic text-xs">
                No monthly data available yet. Add closed trade logs to track performance by month.
              </div>
            ) : (
              <>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={monthlyMetrics.dataList} margin={{ top: 15, right: 10, left: 10, bottom: 5 }}>
                      <XAxis 
                        dataKey="label" 
                        stroke="#888888" 
                        fontSize={9} 
                        tickLine={false} 
                        axisLine={false}
                      />
                      <YAxis 
                        stroke="#888888" 
                        fontSize={9} 
                        tickLine={false} 
                        axisLine={false}
                        tickFormatter={(val) => `${val >= 0 ? '+' : ''}${val}%`}
                      />
                      <Tooltip 
                        content={({ active, payload }: any) => {
                          if (active && payload && payload.length) {
                            const data = payload[0].payload;
                            return (
                              <div className="bg-slate-950 text-white border border-zinc-800 p-3 rounded-xl shadow-lg font-mono text-[10px] space-y-1">
                                <p className="font-bold text-slate-300">{data.monthName} {data.year}</p>
                                <p className={`font-bold ${data.netPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                                  Net P&L: {data.netPnl >= 0 ? '+' : ''}{formatCurrency(data.netPnl)}
                                </p>
                                <p className={`font-bold ${data.returnPercent >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                                  Return on Capital: {data.returnPercent >= 0 ? '+' : ''}{data.returnPercent.toFixed(2)}%
                                </p>
                                <p className="text-slate-400">Total Trades: {data.tradesCount}</p>
                                <p className="text-slate-400">Target 4% Goal: {data.hitTarget ? '✅ ACHIEVED' : '❌ NOT REACHED'}</p>
                              </div>
                            );
                          }
                          return null;
                        }}
                      />
                      <ReferenceLine y={0} stroke="#94a3b8" strokeWidth={1} />
                      <ReferenceLine y={4} stroke="#10b981" strokeDasharray="3 3" strokeWidth={1.5} label={{ value: 'Target 4%', fill: '#10b981', fontSize: 8, position: 'insideTopLeft' }} />
                      <Bar dataKey="returnPercent" radius={[4, 4, 0, 0]}>
                        {monthlyMetrics.dataList.map((entry, index) => (
                          <Cell 
                            key={`cell-${index}`} 
                            fill={entry.returnPercent >= 4.0 ? '#059669' : entry.returnPercent >= 0 ? '#10b981' : '#f43f5e'} 
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                {/* Grid ledger breakdown of months */}
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                  {monthlyMetrics.dataList.map((m) => (
                    <div 
                      key={`${m.year}-${m.month}`}
                      className={`p-3 rounded-xl border ${
                        m.hitTarget 
                          ? 'bg-emerald-50/40 dark:bg-emerald-950/10 border-emerald-200 dark:border-emerald-900/40' 
                          : m.netPnl >= 0
                          ? 'bg-slate-50/50 dark:bg-zinc-900/30 border-slate-100 dark:border-zinc-800'
                          : 'bg-rose-50/30 dark:bg-rose-950/10 border-rose-100 dark:border-rose-900/20'
                      }`}
                    >
                      <div className="flex justify-between items-start">
                        <div>
                          <h4 className="font-bold text-slate-800 dark:text-zinc-200 text-[11px]">{m.monthName} {m.year}</h4>
                          <p className="text-[9px] text-slate-400 font-mono mt-0.5">{m.tradesCount} trades taken</p>
                        </div>
                        <span className={`text-[10px] font-black font-mono px-2 py-0.5 rounded ${
                          m.netPnl >= 0 ? 'bg-emerald-100/60 text-emerald-700 dark:bg-emerald-950/30 dark:text-emerald-400' : 'bg-rose-100/60 text-rose-700 dark:bg-rose-950/30 dark:text-rose-400'
                        }`}>
                          {m.returnPercent >= 0 ? '+' : ''}{m.returnPercent.toFixed(1)}%
                        </span>
                      </div>
                      
                      <div className="mt-2 flex justify-between items-center text-[10px] font-mono pt-1.5 border-t border-dashed border-slate-100 dark:border-zinc-800/50">
                        <span className="text-slate-400">Net Return:</span>
                        <span className={`font-bold ${getPAndLColor(m.netPnl)}`}>
                          {m.netPnl >= 0 ? '+' : ''}{formatCurrency(m.netPnl)}
                        </span>
                      </div>

                      {m.hitTarget && (
                        <div className="mt-2 text-center py-1 bg-emerald-500 text-white rounded-lg text-[8px] font-bold tracking-wide uppercase">
                          🎯 4% TARGET REACHED!
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="p-5 bg-white dark:bg-zinc-900 border border-slate-100 dark:border-zinc-800 rounded-2xl shadow-sm space-y-4">
              <h3 className="font-semibold text-slate-900 dark:text-zinc-100 font-display text-sm">Profit Metrics</h3>
              <div className="grid grid-cols-2 gap-4 divide-x divide-slate-100 dark:divide-zinc-800">
                <div className="space-y-3">
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 dark:text-zinc-500 font-mono uppercase">Average Net Win</span>
                    <h5 className="text-base font-bold text-emerald-500 mt-0.5">+{formatCurrency(averageWin)}</h5>
                  </div>
                </div>
                <div className="space-y-3 pl-4">
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 dark:text-zinc-500 font-mono uppercase">Average Net Loss</span>
                    <h5 className="text-base font-bold text-rose-500 mt-0.5">-{formatCurrency(averageLoss)}</h5>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-5 bg-white dark:bg-zinc-900 border border-slate-100 dark:border-zinc-800 rounded-2xl shadow-sm space-y-4">
              <h3 className="font-semibold text-slate-900 dark:text-zinc-100 font-display text-sm flex items-center gap-1.5">
                <Info size={15} className="text-indigo-500" />
                INDmoney Stock Charges Policy Note
              </h3>
              <div className="text-xs text-slate-500 dark:text-zinc-400 space-y-2 leading-relaxed">
                <p>This journal implements exact Government taxes and platform transaction fees levied on stock trades:</p>
                <ul className="list-disc pl-5 space-y-1">
                  <li><strong>Brokerage:</strong> Max ₹20 per trade or 0.05% of turnover per leg</li>
                  <li><strong>STT (Securities Transaction Tax):</strong> Intraday is 0.025% on sell side; Delivery/Swing is 0.1% on buy and sell</li>
                  <li><strong>Stamp Duty:</strong> Intraday 0.003% / Delivery 0.015% on buy side only</li>
                  <li><strong>Exchange Txn fee:</strong> 0.00322% on total turnover</li>
                  <li><strong>GST:</strong> 18% on (Brokerage + Exchange Txn fee + SEBI fee)</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      ) : journalSubTab === 'diaries' ? (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6" id="trade-diaries-panel">
          
          {/* Left: Trade Selector List */}
          <div className="md:col-span-4 bg-white dark:bg-zinc-900 border border-slate-100 dark:border-zinc-800 rounded-2xl shadow-sm flex flex-col h-[700px] overflow-hidden">
            <div className="p-4 border-b border-slate-100 dark:border-zinc-800 space-y-3 shrink-0">
              <span className="text-[10px] font-bold text-slate-400 font-mono uppercase block">Recorded Trade Logs</span>
              <div className="relative">
                <Search className="absolute left-3 top-2.5 text-slate-400" size={14} />
                <input
                  type="text"
                  placeholder="Filter by instrument..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500 text-slate-800 dark:text-zinc-200 font-medium"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-2">
              {trades.filter(t => t.instrument.toLowerCase().includes(search.toLowerCase())).length === 0 ? (
                <div className="py-12 text-center text-slate-400 italic text-xs">No matching trades found.</div>
              ) : (
                trades
                  .filter(t => t.instrument.toLowerCase().includes(search.toLowerCase()))
                  .map((t) => {
                    const details = getTradeDetails(t);
                    const isSelected = t.id === selectedDiaryTradeId;
                    const hasDiary = t.notes || t.emotionBefore || t.emotionAfter || t.mistakes || t.lessonsLearned || t.setup;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setSelectedDiaryTradeId(t.id)}
                        className={`w-full text-left p-3.5 rounded-xl transition-all border ${
                          isSelected 
                            ? 'bg-indigo-50/70 border-indigo-200/50 dark:bg-indigo-950/20 dark:border-indigo-900/50' 
                            : 'hover:bg-slate-50 border-slate-50 dark:hover:bg-zinc-850/50 dark:border-transparent'
                        }`}
                      >
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="font-extrabold text-xs text-slate-900 dark:text-zinc-100 truncate">
                              {t.instrument}
                            </span>
                            <span className={`px-2 py-0.5 rounded text-[8px] font-extrabold uppercase tracking-wider ${
                              t.status === 'Open' 
                                ? 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/30 dark:text-indigo-400 border border-indigo-100/50' 
                                : 'bg-slate-100 text-slate-500 dark:bg-zinc-800 dark:text-zinc-400'
                            }`}>
                              {t.status}
                            </span>
                          </div>
                          
                          <div className="flex justify-between text-[10px] text-slate-400 font-mono">
                            <span>{t.date}</span>
                            <span className="font-semibold text-slate-600 dark:text-zinc-300">Qty: {t.quantity}</span>
                          </div>

                          <div className="flex justify-between items-center pt-1 border-t border-dashed border-slate-100 dark:border-zinc-800/60">
                            <span className="text-[10px] text-slate-400 font-mono">{formatCurrency(t.entryPrice)}</span>
                            <span className={`text-[11px] font-bold font-mono ${getPAndLColor(details.netPnl)}`}>
                              {details.netPnl >= 0 ? '+' : ''}{formatCurrency(details.netPnl)}
                            </span>
                          </div>

                          <div className="pt-2 flex justify-between items-center text-[9px]">
                            <span className="text-slate-400 font-medium flex items-center gap-1">
                              {hasDiary ? '✍️ Thoughts Drafted' : '📝 Thoughts Missing'}
                            </span>
                            {hasDiary && (
                              <span className="px-1.5 py-0.5 bg-emerald-50 text-emerald-600 dark:bg-emerald-950/30 dark:text-emerald-400 font-extrabold rounded-full text-[8px] uppercase">
                                Saved
                              </span>
                            )}
                          </div>
                        </div>
                      </button>
                    );
                  })
              )}
            </div>
          </div>

          {/* Right: Thought & Diary Console */}
          <div className="md:col-span-8 bg-white dark:bg-zinc-900 border border-slate-100 dark:border-zinc-800 rounded-2xl shadow-sm flex flex-col h-[700px] overflow-hidden">
            {selectedDiaryTradeId && trades.find(t => t.id === selectedDiaryTradeId) ? (() => {
              const selectedT = trades.find(t => t.id === selectedDiaryTradeId)!;
              const details = getTradeDetails(selectedT);
              const isClosed = selectedT.status === 'Closed';
              
              return (
                <div className="flex flex-col h-full overflow-hidden">
                  
                  {/* Summary Bar */}
                  <div className="p-4 border-b border-slate-100 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-900/10 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 shrink-0">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded font-mono text-[9px] font-bold bg-slate-100 text-slate-600 dark:bg-zinc-850 dark:text-zinc-400">
                          {selectedT.type}
                        </span>
                        <h3 className="font-extrabold text-sm text-slate-900 dark:text-zinc-50 font-display">
                          {selectedT.instrument}
                        </h3>
                      </div>
                      <p className="text-[10px] text-slate-400 mt-0.5">
                        {selectedT.date} • Quantity: {selectedT.quantity} • Buy: {formatCurrency(selectedT.entryPrice)} 
                        {isClosed && ` • Sell: ${formatCurrency(selectedT.exitPrice || 0)}`}
                      </p>
                    </div>

                    <div className="text-right">
                      <span className="text-[10px] font-bold text-slate-400 uppercase font-mono block">Trade Outcome</span>
                      <span className={`text-sm font-black font-mono ${getPAndLColor(details.netPnl)}`}>
                        {details.netPnl >= 0 ? '+' : ''}{formatCurrency(details.netPnl)}
                      </span>
                    </div>
                  </div>

                  {/* Editor Scroll Body */}
                  <div className="flex-1 overflow-y-auto p-6 space-y-6">
                    
                    {/* Setup / Strategy */}
                    <div className="space-y-2">
                      <label className="block text-slate-500 font-extrabold text-[10px] uppercase tracking-wider font-mono">
                        Trade Setup or Strategy Trigger
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. VWAP Pullback, Support Breakout, Moving Average Crossover"
                        value={diarySetup}
                        onChange={(e) => setDiarySetup(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-200 dark:border-zinc-800 rounded-xl bg-white dark:bg-zinc-950 focus:outline-none text-xs text-slate-800 dark:text-zinc-100 font-semibold"
                      />
                      <div className="flex flex-wrap gap-1.5">
                        {['Support/Resistance', 'VWAP Pullback', 'Breakout Play', 'Volume Spike', 'FOMO Chase', 'Trend Following'].map(preset => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => setDiarySetup(preset)}
                            className="px-2.5 py-1 text-[9px] font-bold bg-slate-50 dark:bg-zinc-800 hover:bg-slate-100 dark:hover:bg-zinc-750 text-slate-600 dark:text-zinc-300 rounded-lg border dark:border-zinc-850 transition-all"
                          >
                            + {preset}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Entry Thoughts */}
                    <div className="space-y-2">
                      <label className="block text-slate-500 font-extrabold text-[10px] uppercase tracking-wider font-mono">
                        Entry Thought Process & Thoughts Diary
                      </label>
                      <textarea
                        rows={4}
                        placeholder="Why did I decide to buy here? What was my thesis? What did the charts, volume, or news show? Am I chasing or following a setup?"
                        value={diaryNotes}
                        onChange={(e) => setDiaryNotes(e.target.value)}
                        className="w-full px-3 py-2.5 border border-slate-200 dark:border-zinc-800 rounded-xl bg-white dark:bg-zinc-950 focus:outline-none text-xs text-slate-800 dark:text-zinc-100 leading-relaxed font-sans font-medium"
                      />
                    </div>

                    {/* Psychological / Emotions Selector */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                      <div className="space-y-2">
                        <label className="block text-slate-500 font-extrabold text-[10px] uppercase tracking-wider font-mono">
                          Emotion Before Entry (Mindset)
                        </label>
                        <div className="grid grid-cols-5 gap-1.5">
                          {[
                            { emoji: '😌', label: 'Calm', value: 'Calm' },
                            { emoji: '🤑', label: 'Greedy', value: 'Greedy' },
                            { emoji: '😰', label: 'Fearful', value: 'Fearful' },
                            { emoji: '⏳', label: 'Anxious', value: 'Anxious' },
                            { emoji: '😡', label: 'Revenge', value: 'Revenge' },
                          ].map(item => (
                            <button
                              key={item.value}
                              type="button"
                              onClick={() => setDiaryEmotionBefore(item.value)}
                              className={`py-2 rounded-xl border flex flex-col items-center justify-center gap-1.5 transition-all ${
                                diaryEmotionBefore === item.value 
                                  ? 'bg-indigo-50 border-indigo-300 text-indigo-700 dark:bg-indigo-950/30 dark:border-indigo-800 dark:text-indigo-400' 
                                  : 'border-slate-100 dark:border-zinc-800 hover:bg-slate-50 dark:hover:bg-zinc-850 bg-white dark:bg-zinc-950 text-slate-500'
                              }`}
                            >
                              <span className="text-lg">{item.emoji}</span>
                              <span className="text-[8px] font-extrabold">{item.label}</span>
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-2">
                        <label className="block text-slate-500 font-extrabold text-[10px] uppercase tracking-wider font-mono">
                          Emotion After Exit (Feedback)
                        </label>
                        <div className="grid grid-cols-5 gap-1.5">
                          {[
                            { emoji: '🥳', label: 'Happy', value: 'Happy' },
                            { emoji: '😌', label: 'Satisfied', value: 'Satisfied' },
                            { emoji: '😩', label: 'Regret', value: 'Regret' },
                            { emoji: '😤', label: 'Angry', value: 'Angry' },
                            { emoji: '🤷', label: 'Neutral', value: 'Neutral' },
                          ].map(item => (
                            <button
                              key={item.value}
                              type="button"
                              onClick={() => setDiaryEmotionAfter(item.value)}
                              className={`py-2 rounded-xl border flex flex-col items-center justify-center gap-1.5 transition-all ${
                                diaryEmotionAfter === item.value 
                                  ? 'bg-indigo-50 border-indigo-300 text-indigo-700 dark:bg-indigo-950/30 dark:border-indigo-800 dark:text-indigo-400' 
                                  : 'border-slate-100 dark:border-zinc-800 hover:bg-slate-50 dark:hover:bg-zinc-850 bg-white dark:bg-zinc-950 text-slate-500'
                              }`}
                            >
                              <span className="text-lg">{item.emoji}</span>
                              <span className="text-[8px] font-extrabold">{item.label}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Mistakes log */}
                    <div className="space-y-2">
                      <label className="block text-slate-500 font-extrabold text-[10px] uppercase tracking-wider font-mono">
                        Committed Mistakes (Anti-Patterns)
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Over-leveraged, Chased breakout, Closed early"
                        value={diaryMistakes}
                        onChange={(e) => setDiaryMistakes(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-200 dark:border-zinc-800 rounded-xl bg-white dark:bg-zinc-950 focus:outline-none text-xs text-slate-800 dark:text-zinc-100 font-semibold"
                      />
                      <div className="flex flex-wrap gap-1.5">
                        {['None (Followed Plan)', 'Chased Entry (FOMO)', 'Oversized Risk', 'Moved Stop-Loss', 'Exited Prematurely', 'Emotional Trade'].map(preset => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => setDiaryMistakes(preset)}
                            className="px-2.5 py-1 text-[9px] font-bold bg-slate-50 dark:bg-zinc-800 hover:bg-slate-100 dark:hover:bg-zinc-750 text-slate-600 dark:text-zinc-300 rounded-lg border dark:border-zinc-850 transition-all"
                          >
                            🚫 {preset}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Lessons Learned */}
                    <div className="space-y-2">
                      <label className="block text-slate-500 font-extrabold text-[10px] uppercase tracking-wider font-mono">
                        Key Lessons Learned & Takeaways
                      </label>
                      <textarea
                        rows={2}
                        placeholder="What did this trade teach me? What rules must I follow in the future?"
                        value={diaryLessons}
                        onChange={(e) => setDiaryLessons(e.target.value)}
                        className="w-full px-3 py-2.5 border border-slate-200 dark:border-zinc-800 rounded-xl bg-white dark:bg-zinc-950 focus:outline-none text-xs text-slate-800 dark:text-zinc-100 leading-relaxed font-sans font-medium"
                      />
                    </div>

                    {/* Tags Manager */}
                    <div className="space-y-2">
                      <label className="block text-slate-500 font-extrabold text-[10px] uppercase tracking-wider font-mono">
                        Interactive Trade Tags
                      </label>
                      <div className="flex flex-wrap gap-1.5 items-center bg-slate-50/50 dark:bg-zinc-950 p-3 rounded-xl border border-slate-100 dark:border-zinc-850">
                        {diaryTags.map(tag => (
                          <span
                            key={tag}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 font-mono text-[9px] font-bold border border-indigo-100/50 dark:border-indigo-900/30"
                          >
                            #{tag}
                            <button
                              type="button"
                              onClick={() => setDiaryTags(diaryTags.filter(item => item !== tag))}
                              className="text-indigo-400 hover:text-indigo-600 focus:outline-none"
                            >
                              ✕
                            </button>
                          </span>
                        ))}
                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            placeholder="Add tag..."
                            value={newDiaryTag}
                            onChange={(e) => setNewDiaryTag(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                if (newDiaryTag.trim() && !diaryTags.includes(newDiaryTag.trim())) {
                                  setDiaryTags([...diaryTags, newDiaryTag.trim()]);
                                  setNewDiaryTag('');
                                }
                              }
                            }}
                            className="bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-lg px-2.5 py-1 text-[10px] focus:outline-none text-slate-800 dark:text-zinc-200 font-medium"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              if (newDiaryTag.trim() && !diaryTags.includes(newDiaryTag.trim())) {
                                setDiaryTags([...diaryTags, newDiaryTag.trim()]);
                                setNewDiaryTag('');
                              }
                            }}
                            className="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold rounded-lg text-[9px] uppercase tracking-wider"
                          >
                            Add
                          </button>
                        </div>
                      </div>
                    </div>

                  </div>

                  {/* Save Footer Bar */}
                  <div className="p-4 border-t border-slate-100 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-900/20 flex justify-end gap-3 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setDiarySetup(selectedT.setup || '');
                        setDiaryNotes(selectedT.notes || '');
                        setDiaryEmotionBefore(selectedT.emotionBefore || '');
                        setDiaryEmotionAfter(selectedT.emotionAfter || '');
                        setDiaryMistakes(selectedT.mistakes || '');
                        setDiaryLessons(selectedT.lessonsLearned || '');
                        setDiaryTags(selectedT.tags || []);
                      }}
                      className="px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-750 rounded-xl text-xs font-bold text-slate-600 dark:text-zinc-300 transition-colors"
                    >
                      Reset Draft
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        handleSaveDiary();
                      }}
                      className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-sm transition-all active:scale-95 flex items-center gap-1.5"
                    >
                      <CheckCircle2 size={13} />
                      Save Diary Entry
                    </button>
                  </div>

                </div>
              );
            })() : (
              <div className="flex flex-col items-center justify-center h-full text-slate-400 p-8 space-y-3">
                <BookOpen size={48} className="text-slate-300 dark:text-zinc-800" />
                <p className="text-xs font-bold text-slate-500">Select a trade entry from the left list to start journaling your thoughts.</p>
              </div>
            )}
          </div>

        </div>
      ) : journalSubTab === 'capital' ? (
        <div className="space-y-6">
          {/* CHARTS CONTAINER */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            
            {/* Account Equity Curve */}
            <div className="p-5 bg-white dark:bg-zinc-900 border border-slate-100 dark:border-zinc-800 rounded-2xl shadow-sm space-y-4">
              <div className="flex justify-between items-center">
                <div>
                  <h3 className="font-semibold text-slate-900 dark:text-zinc-100 font-display text-sm">Account Equity Growth Curve</h3>
                  <p className="text-[10px] text-slate-500 font-mono">Added Capital ({formatCurrency(tradingCapital)}) + Realized/Unrealized P&L</p>
                </div>
                <div className="text-right">
                  <span className="text-[10px] text-slate-400 uppercase tracking-wider font-mono block">Current Equity</span>
                  <span className="text-xs font-bold font-mono text-indigo-600 dark:text-indigo-400">{formatCurrency(accountMetrics.currentEquity)}</span>
                </div>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={accountMetrics.equityCurve} margin={{ top: 10, right: 10, left: 10, bottom: 5 }}>
                    <XAxis 
                      dataKey="date" 
                      stroke="#888888" 
                      fontSize={9} 
                      tickLine={false} 
                      axisLine={false}
                    />
                    <YAxis 
                      stroke="#888888" 
                      fontSize={9} 
                      tickLine={false} 
                      axisLine={false}
                      domain={['dataMin - 1000', 'dataMax + 1000']}
                      tickFormatter={(val) => `₹${Math.round(val)}`}
                    />
                    <Tooltip 
                      content={({ active, payload }: any) => {
                        if (active && payload && payload.length) {
                          const data = payload[0].payload;
                          return (
                            <div className="bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 p-3 rounded-xl shadow-lg font-mono text-[10px] space-y-1">
                              <p className="font-bold text-slate-800 dark:text-zinc-100">{data.date}</p>
                              <p className="text-indigo-600 dark:text-indigo-400 font-semibold">Net Account: ₹{data.equity.toFixed(2)}</p>
                              {data.drawdown > 0 && (
                                <p className="text-rose-500 font-semibold">Drawdown: -{data.drawdown}%</p>
                              )}
                              <p className="text-slate-400 italic text-[9px]">{data.label}</p>
                            </div>
                          );
                        }
                        return null;
                      }}
                    />
                    <Line 
                      type="monotone" 
                      dataKey="equity" 
                      stroke="#4f46e5" 
                      strokeWidth={3} 
                      dot={{ r: 4, strokeWidth: 2, fill: '#fff' }}
                      activeDot={{ r: 6 }} 
                    />
                    <ReferenceLine y={tradingCapital} stroke="#94a3b8" strokeDasharray="3 3" label={{ value: 'Initial Capital', fill: '#94a3b8', fontSize: 9, position: 'insideBottomLeft' }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Historical Drawdown Curve */}
            <div className="p-5 bg-white dark:bg-zinc-900 border border-slate-100 dark:border-zinc-800 rounded-2xl shadow-sm space-y-4">
              <div className="flex justify-between items-center">
                <div>
                  <h3 className="font-semibold text-slate-900 dark:text-zinc-100 font-display text-sm">Account Drawdown Curve (%)</h3>
                  <p className="text-[10px] text-slate-500 font-mono">Tracks peak-to-trough equity drop dynamically</p>
                </div>
                <div className="text-right">
                  <span className="text-[10px] text-slate-400 uppercase tracking-wider font-mono block">Max Drawdown</span>
                  <span className="text-xs font-bold font-mono text-rose-500">{accountMetrics.maxDrawdown.toFixed(2)}%</span>
                </div>
              </div>
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={accountMetrics.equityCurve} margin={{ top: 10, right: 10, left: 10, bottom: 5 }}>
                    <XAxis 
                      dataKey="date" 
                      stroke="#888888" 
                      fontSize={9} 
                      tickLine={false} 
                      axisLine={false}
                    />
                    <YAxis 
                      stroke="#888888" 
                      fontSize={9} 
                      tickLine={false} 
                      axisLine={false}
                      tickFormatter={(val) => `${val}%`}
                    />
                    <Tooltip 
                      formatter={(value: any) => [`${value}%`, 'Drawdown']}
                      labelClassName="text-slate-900 dark:text-zinc-50"
                      contentStyle={{ background: '#000', border: 'none', borderRadius: '8px', fontSize: '10px', color: '#fff' }}
                    />
                    <Area 
                      type="monotone" 
                      dataKey="drawdown" 
                      stroke="#ef4444" 
                      fillOpacity={0.1} 
                      fill="#ef4444" 
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

          </div>

          {/* SIMULATOR & ADVISORY SECTION */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            
            {/* Simulator: Edit live market prices for open positions */}
            <div className="md:col-span-2 p-5 bg-white dark:bg-zinc-900 border border-slate-100 dark:border-zinc-800 rounded-2xl shadow-sm space-y-4">
              <div>
                <h3 className="font-semibold text-slate-900 dark:text-zinc-100 font-display text-sm">Open Positions Return Simulator</h3>
                <p className="text-[10px] text-slate-500 font-mono">Bumping current prices (CMP) live recalculates return rates and drawdowns instantly across the ledger</p>
              </div>

              {openTrades.length === 0 ? (
                <div className="text-center py-8 text-slate-400 font-medium text-xs">
                  No active open positions to simulate. Log an open trade first!
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {openTrades.map((t) => {
                    const details = getTradeDetails(t);
                    const currentPrice = t.currentPrice !== undefined ? t.currentPrice : t.entryPrice;
                    const pnlPercent = ((currentPrice - t.entryPrice) / t.entryPrice) * 100;
                    
                    return (
                      <div 
                        key={t.id} 
                        className="p-4 rounded-xl border border-slate-100 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-950/20 space-y-3"
                      >
                        <div className="flex justify-between items-start">
                          <div>
                            <h4 className="font-bold text-slate-800 dark:text-zinc-200 text-xs font-mono">{t.instrument}</h4>
                            <p className="text-[10px] text-slate-500 font-mono">Qty: {t.quantity} | Buy ₹{t.entryPrice}</p>
                          </div>
                          <span className={`text-[10px] font-bold font-mono px-2 py-0.5 rounded ${getPAndLColor(details.netPnl)}`}>
                            {details.netPnl >= 0 ? '+' : ''}{details.netPnl.toFixed(2)} ({pnlPercent >= 0 ? '+' : ''}{pnlPercent.toFixed(1)}%)
                          </span>
                        </div>

                        <div className="flex items-center gap-2 pt-2 border-t border-slate-100 dark:border-zinc-800/60 justify-between">
                          <span className="text-[10px] text-slate-500 font-semibold font-mono">CMP: ₹{currentPrice}</span>
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => {
                                const nextVal = Math.max(0.1, Number((currentPrice - 5).toFixed(2)));
                                onEditTrade({ ...t, currentPrice: nextVal });
                              }}
                              className="px-2 py-1 bg-white hover:bg-slate-50 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-[10px] font-bold border border-slate-200 dark:border-zinc-700 rounded-lg shadow-sm"
                            >
                              - ₹5
                            </button>
                            <input
                              type="number"
                              step="any"
                              value={currentPrice}
                              onChange={(e) => {
                                onEditTrade({ ...t, currentPrice: Number(e.target.value) });
                              }}
                              className="w-16 px-1.5 py-0.5 text-center font-mono font-bold text-[11px] border rounded bg-white dark:bg-zinc-950 focus:outline-none"
                            />
                            <button
                              onClick={() => {
                                const nextVal = Number((currentPrice + 5).toFixed(2));
                                onEditTrade({ ...t, currentPrice: nextVal });
                              }}
                              className="px-2 py-1 bg-white hover:bg-slate-50 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-[10px] font-bold border border-slate-200 dark:border-zinc-700 rounded-lg shadow-sm"
                            >
                              + ₹5
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Risk Advisory Console */}
            <div className="p-5 bg-white dark:bg-zinc-900 border border-slate-100 dark:border-zinc-800 rounded-2xl shadow-sm space-y-4">
              <h3 className="font-semibold text-slate-900 dark:text-zinc-100 font-display text-sm">Risk Control Panel</h3>
              
              <div className="space-y-3.5">
                <div className="p-3 bg-indigo-50/50 dark:bg-indigo-950/10 rounded-xl border border-indigo-100 dark:border-indigo-900/30">
                  <span className="text-[10px] text-indigo-500 font-bold uppercase tracking-wider font-mono">Trading Capital Health</span>
                  <div className="mt-1 flex justify-between items-baseline">
                    <span className="text-xs font-bold text-slate-700 dark:text-zinc-300">Equity Level:</span>
                    <span className="text-xs font-mono font-bold text-slate-900 dark:text-zinc-100">
                      {((accountMetrics.currentEquity / tradingCapital) * 100).toFixed(1)}% of added
                    </span>
                  </div>
                </div>

                <div className="p-3 bg-rose-50/40 dark:bg-rose-950/10 rounded-xl border border-rose-100 dark:border-rose-900/30">
                  <span className="text-[10px] text-rose-500 font-bold uppercase tracking-wider font-mono">Drawdown Health Status</span>
                  <div className="mt-1">
                    {accountMetrics.activeDrawdown <= 2 ? (
                      <span className="text-xs font-bold text-emerald-500">🟢 EXCELLENT RISK CONTROL</span>
                    ) : accountMetrics.activeDrawdown <= 5 ? (
                      <span className="text-xs font-bold text-amber-500">🟡 MILD DRAWDOWN STATUS</span>
                    ) : accountMetrics.activeDrawdown <= 10 ? (
                      <span className="text-xs font-bold text-orange-500">🟠 MODERATE DRAWDOWN WARNING</span>
                    ) : (
                      <span className="text-xs font-bold text-rose-500">🔴 HIGH DRAWDOWN - DEFENSIVE MODE</span>
                    )}
                  </div>
                  <p className="text-[10px] text-slate-500 mt-1 leading-normal font-medium">
                    {accountMetrics.activeDrawdown <= 2 
                      ? "Account is in premium shape. Standard sizing and position limits apply." 
                      : accountMetrics.activeDrawdown <= 5 
                      ? "Mild capital contraction. Consider trailing stop-losses tighter." 
                      : accountMetrics.activeDrawdown <= 10 
                      ? "Warning: Reduce standard order sizes by 50% to preserve capital." 
                      : "Defense mode! Halt new entries. Liquidate lagging open trades to mitigate further drawdown."}
                  </p>
                </div>

                <div className="p-3 rounded-xl border border-slate-200 dark:border-zinc-800 text-xs">
                  <span className="text-[10px] font-bold text-slate-400 font-mono uppercase block">Capital Stats</span>
                  <div className="mt-1.5 space-y-1.5 text-[11px] text-slate-500 dark:text-zinc-400">
                    <div className="flex justify-between">
                      <span>Realized P&L:</span>
                      <strong className={getPAndLColor(accountMetrics.totalClosedPnL)}>{formatCurrency(accountMetrics.totalClosedPnL)}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span>Unrealized P&L:</span>
                      <strong className={getPAndLColor(accountMetrics.openUnrealizedPnL)}>{formatCurrency(accountMetrics.openUnrealizedPnL)}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span>Max Historical Drop:</span>
                      <strong className="text-rose-500">-{accountMetrics.maxDrawdown.toFixed(2)}%</strong>
                    </div>
                  </div>
                </div>
              </div>
            </div>

          </div>

        </div>
      ) : (
        /* Data Table view for All / Open Positions */
        <div className="space-y-4">
          
          {/* Table Filters Panel */}
          <div className="flex flex-wrap items-center gap-3 bg-slate-50/50 dark:bg-zinc-900/30 p-3 rounded-xl border border-slate-200/50 dark:border-zinc-800/80">
            <div className="flex-1 min-w-[200px] relative">
              <Search className="absolute left-3 top-2.5 text-slate-400" size={14} />
              <input
                type="text"
                placeholder="Search instrument..."
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500 text-slate-800 dark:text-zinc-200"
              />
            </div>

            <div className="flex items-center gap-2">
              <Filter size={12} className="text-slate-400" />
              
              {/* Month Filter */}
              <select
                value={monthFilter}
                onChange={(e) => { setMonthFilter(e.target.value); setPage(1); }}
                className="px-2 py-1.5 border rounded-xl bg-white dark:bg-zinc-900 border-slate-200 dark:border-zinc-800 text-xs text-slate-700 dark:text-zinc-300 focus:outline-none"
              >
                <option value="All">All Months</option>
                <option value="January">January</option>
                <option value="February">February</option>
                <option value="March">March</option>
                <option value="April">April</option>
                <option value="May">May</option>
                <option value="June">June</option>
                <option value="July">July</option>
                <option value="August">August</option>
                <option value="September">September</option>
                <option value="October">October</option>
                <option value="November">November</option>
                <option value="December">December</option>
              </select>

              {/* Charges Type Filter */}
              <select
                value={chargesTypeFilter}
                onChange={(e) => { setChargesTypeFilter(e.target.value as any); setPage(1); }}
                className="px-2 py-1.5 border rounded-xl bg-white dark:bg-zinc-900 border-slate-200 dark:border-zinc-800 text-xs text-slate-700 dark:text-zinc-300 focus:outline-none"
              >
                <option value="All">All Types</option>
                <option value="Intraday">Intraday (Low STT)</option>
                <option value="Delivery">Delivery (0.1% STT)</option>
              </select>

              {/* Status Filter */}
              {journalSubTab === 'all' && (
                <select
                  value={statusFilter}
                  onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
                  className="px-2 py-1.5 border rounded-xl bg-white dark:bg-zinc-900 border-slate-200 dark:border-zinc-800 text-xs text-slate-700 dark:text-zinc-300 focus:outline-none"
                >
                  <option value="All">All Statuses</option>
                  <option value="Open">Open (Active)</option>
                  <option value="Closed">Closed (Completed)</option>
                </select>
              )}
            </div>
          </div>

          {/* Core Trade Ledger Table */}
          <div className="bg-white dark:bg-zinc-900 border border-slate-100 dark:border-zinc-800 rounded-2xl shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-900/40 text-slate-500 font-mono text-[10px] tracking-wider uppercase">
                    <th className="p-4 cursor-pointer hover:bg-slate-100 dark:hover:bg-zinc-800" onClick={() => handleSort('date')}>
                      Date <ArrowUpDown size={10} className="inline ml-1" />
                    </th>
                    <th className="p-4 cursor-pointer hover:bg-slate-100 dark:hover:bg-zinc-800" onClick={() => handleSort('instrument')}>
                      Instrument <ArrowUpDown size={10} className="inline ml-1" />
                    </th>
                    <th className="p-4 text-right">Avg Buy (₹)</th>
                    <th className="p-4 text-center">Qty</th>
                    <th className="p-4 text-right">Avg Sell (₹)</th>
                    <th className="p-4 text-center">Status</th>
                    <th className="p-4 text-right">Gross P&L</th>
                    <th className="p-4 text-right">Taxes & Charges</th>
                    <th className="p-4 text-right">Net P&L</th>
                    <th className="p-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-zinc-800 text-xs">
                  {paginatedTrades.length === 0 ? (
                    <tr>
                      <td colSpan={10} className="p-8 text-center text-slate-400 dark:text-zinc-500">
                        No trade logs match the filters. Click "Add Trade Log" to start recording.
                      </td>
                    </tr>
                  ) : (
                    paginatedTrades.map((t) => {
                      const details = getTradeDetails(t);
                      return (
                        <tr
                          key={t.id}
                          className="hover:bg-slate-50/50 dark:hover:bg-zinc-900/50 transition-colors cursor-pointer group"
                          onClick={() => setDrawerTrade(t)}
                        >
                          <td className="p-4 font-mono text-slate-500 dark:text-zinc-400">
                            {t.date}
                          </td>
                          <td className="p-4 font-bold text-slate-900 dark:text-zinc-100">
                            {t.instrument}
                            <span className="block text-[9px] font-normal text-slate-400 font-mono mt-0.5">
                              {t.type === TradeType.Swing || t.type === TradeType.Positional ? 'Delivery' : 'Intraday'}
                            </span>
                          </td>
                          <td className="p-4 text-right font-mono text-slate-700 dark:text-zinc-300">
                            {formatCurrency(t.entryPrice)}
                          </td>
                          <td className="p-4 text-center font-mono font-medium">
                            {t.quantity}
                          </td>
                          <td className="p-4 text-right font-mono text-slate-700 dark:text-zinc-300">
                            {t.exitPrice ? formatCurrency(t.exitPrice) : (
                              <div className="text-right">
                                <span className="text-slate-400 font-normal italic text-[10px] block">Open</span>
                                <span className="text-indigo-600 dark:text-indigo-400 font-bold text-[10px]">CMP: {formatCurrency(t.currentPrice !== undefined ? t.currentPrice : t.entryPrice)}</span>
                              </div>
                            )}
                          </td>
                          <td className="p-4 text-center">
                            <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider ${t.status === 'Open' ? 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/30 dark:text-indigo-400 border border-indigo-100/50' : 'bg-slate-100 text-slate-500 dark:bg-zinc-800 dark:text-zinc-400'}`}>
                              {t.status}
                            </span>
                          </td>
                          <td className={`p-4 text-right font-semibold font-mono ${getPAndLColor(details.grossPnl)}`}>
                            {details.grossPnl >= 0 ? '+' : ''}{formatCurrency(details.grossPnl)}
                            {t.status === 'Open' && <span className="block text-[8px] font-normal text-slate-400">Unrealized</span>}
                          </td>
                          <td className="p-4 text-right font-mono text-rose-500">
                            -{formatCurrency(details.charges.total)}
                          </td>
                          <td className={`p-4 text-right font-bold font-mono ${getPAndLColor(details.netPnl)}`}>
                            {details.netPnl >= 0 ? '+' : ''}{formatCurrency(details.netPnl)}
                          </td>
                          <td className="p-4 text-right" onClick={(e) => e.stopPropagation()}>
                            <div className="flex items-center justify-end gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                              <button
                                onClick={() => { setEditingTrade(t); setShowEditModal(true); }}
                                className="p-1 text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 rounded hover:bg-slate-100 dark:hover:bg-zinc-850"
                              >
                                <Edit2 size={13} className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => onDeleteTrade(t.id)}
                                className="p-1 text-slate-400 hover:text-rose-500 rounded hover:bg-slate-100 dark:hover:bg-zinc-850"
                              >
                                <Trash size={13} className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="flex items-center justify-between p-4 border-t border-slate-100 dark:border-zinc-800 text-xs text-slate-500 dark:text-zinc-400">
              <div>
                Showing {(page - 1) * itemsPerPage + 1} to {Math.min(page * itemsPerPage, filteredTrades.length)} of {filteredTrades.length} entries
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setPage(p => Math.max(p - 1, 1))}
                  disabled={page === 1}
                  className="p-1.5 border rounded-lg bg-white dark:bg-zinc-900 border-slate-200 dark:border-zinc-800 disabled:opacity-50"
                >
                  <ChevronLeft size={14} />
                </button>
                <span className="font-mono">{page} / {totalPages}</span>
                <button
                  onClick={() => setPage(p => Math.min(p + 1, totalPages))}
                  disabled={page === totalPages}
                  className="p-1.5 border rounded-lg bg-white dark:bg-zinc-900 border-slate-200 dark:border-zinc-800 disabled:opacity-50"
                >
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* DETAILED SIDE DRAWER (RECEIPT METHOD) */}
      {drawerTrade && (() => {
        const details = getTradeDetails(drawerTrade);
        const isDelivery = drawerTrade.type === TradeType.Swing || drawerTrade.type === TradeType.Positional;
        return (
          <div className="fixed inset-0 z-50 overflow-hidden" id="trade-drawer-backdrop">
            <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setDrawerTrade(null)} />
            <div className="absolute inset-y-0 right-0 max-w-full pl-10 flex animate-in slide-in-from-right duration-300">
              <div className="w-screen max-w-md bg-white dark:bg-zinc-950 border-l border-slate-200 dark:border-zinc-800 shadow-2xl flex flex-col">
                
                {/* Header */}
                <div className="px-6 py-5 border-b border-slate-100 dark:border-zinc-800 flex items-center justify-between bg-slate-50/50 dark:bg-zinc-900/20">
                  <div>
                    <span className="px-2 py-0.5 rounded font-mono text-[9px] font-bold bg-slate-100 text-slate-600 dark:bg-zinc-800 dark:text-zinc-400">
                      {isDelivery ? 'Equity Delivery' : 'Equity Intraday'}
                    </span>
                    <h3 className="text-base font-extrabold text-slate-900 dark:text-zinc-50 font-display mt-1">
                      {drawerTrade.instrument} Ledger Receipt
                    </h3>
                  </div>
                  <button
                    onClick={() => setDrawerTrade(null)}
                    className="p-1.5 rounded-lg border hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-400"
                  >
                    <X size={16} />
                  </button>
                </div>

                {/* Body Content */}
                <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
                  
                  {/* Status & Banner */}
                  <div className="p-4 rounded-2xl border border-dashed border-slate-200 dark:border-zinc-800 bg-slate-50/40 dark:bg-zinc-900/40 space-y-3">
                    <div className="flex justify-between items-center">
                      <span className="text-[10px] font-bold text-slate-400 uppercase font-mono">Position Status</span>
                      <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider ${drawerTrade.status === 'Open' ? 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/20' : 'bg-slate-100 text-slate-500'}`}>
                        {drawerTrade.status}
                      </span>
                    </div>

                    <div className="flex justify-between items-center pt-2 border-t border-slate-100 dark:border-zinc-800/80">
                      <div>
                        <span className="text-[10px] font-bold text-slate-400 uppercase font-mono block">Net P&L (Realized)</span>
                        <h4 className={`text-xl font-black font-mono mt-0.5 ${getPAndLColor(details.netPnl)}`}>
                          {details.netPnl >= 0 ? '+' : ''}{formatCurrency(details.netPnl)}
                        </h4>
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] font-bold text-slate-400 uppercase font-mono block">Turnover</span>
                        <h5 className="text-sm font-bold text-slate-800 dark:text-zinc-200 mt-0.5">
                          {formatCurrency((drawerTrade.entryPrice * drawerTrade.quantity) + ((drawerTrade.exitPrice || 0) * drawerTrade.quantity))}
                        </h5>
                      </div>
                    </div>
                  </div>

                  {/* Receipt parameters */}
                  <div className="space-y-3 text-xs">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono block">Trade Parameters</span>
                    <div className="bg-slate-50/50 dark:bg-zinc-900/20 rounded-xl p-3 border border-slate-100 dark:border-zinc-800 space-y-2.5 font-mono text-[11px]">
                      <div className="flex justify-between">
                        <span className="text-slate-400">Trade Date</span>
                        <span className="font-semibold text-slate-800 dark:text-zinc-200">{drawerTrade.date}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Quantity Traded (Qty)</span>
                        <span className="font-semibold text-slate-800 dark:text-zinc-200">{drawerTrade.quantity}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Average Buy Price (Avg Buy)</span>
                        <span className="font-semibold text-slate-800 dark:text-zinc-200">{formatCurrency(drawerTrade.entryPrice)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Average Sell Price (Avg Sell)</span>
                        <span className="font-semibold text-slate-800 dark:text-zinc-200">
                          {drawerTrade.exitPrice ? formatCurrency(drawerTrade.exitPrice) : 'Open / Uncompleted'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Taxes & Charges Breakdown */}
                  <div className="space-y-3 text-xs">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono block flex items-center gap-1">
                      <Receipt size={12} className="text-indigo-500" />
                      Government Taxes & Fees Breakdown
                    </span>
                    <div className="border border-slate-100 dark:border-zinc-800 rounded-xl overflow-hidden font-mono text-[11px]">
                      <div className="divide-y divide-slate-100 dark:divide-zinc-850 p-3 bg-slate-50/30 dark:bg-zinc-900/20 space-y-2">
                        <div className="flex justify-between pt-1">
                          <span className="text-slate-400">Platform Brokerage</span>
                          <span className="text-slate-800 dark:text-zinc-200">{formatCurrency(details.charges.brokerage)}</span>
                        </div>
                        <div className="flex justify-between pt-1.5">
                          <span className="text-slate-400">Securities Transaction Tax (STT)</span>
                          <span className="text-slate-800 dark:text-zinc-200">{formatCurrency(details.charges.stt)}</span>
                        </div>
                        <div className="flex justify-between pt-1.5">
                          <span className="text-slate-400">Exchange Txn Charges</span>
                          <span className="text-slate-800 dark:text-zinc-200">{formatCurrency(details.charges.txnCharge)}</span>
                        </div>
                        <div className="flex justify-between pt-1.5">
                          <span className="text-slate-400">SEBI Turnover fee</span>
                          <span className="text-slate-800 dark:text-zinc-200">{formatCurrency(details.charges.sebiFee)}</span>
                        </div>
                        <div className="flex justify-between pt-1.5">
                          <span className="text-slate-400">Gov Stamp Duty</span>
                          <span className="text-slate-800 dark:text-zinc-200">{formatCurrency(details.charges.stampDuty)}</span>
                        </div>
                        <div className="flex justify-between pt-1.5">
                          <span className="text-slate-400">GST (18% on fees)</span>
                          <span className="text-slate-800 dark:text-zinc-200">{formatCurrency(details.charges.gst)}</span>
                        </div>
                      </div>
                      <div className="flex justify-between bg-slate-100/50 dark:bg-zinc-900 px-3 py-2 border-t border-slate-200 dark:border-zinc-800 text-[11px] font-bold">
                        <span className="text-slate-500 dark:text-zinc-400">Total Levied Charges</span>
                        <span className="text-rose-500 font-extrabold">{formatCurrency(details.charges.total)}</span>
                      </div>
                    </div>
                  </div>

                  {/* Summary math */}
                  <div className="space-y-2 border-t border-slate-100 dark:border-zinc-800 pt-4 text-xs font-mono text-[11px]">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Gross P&L</span>
                      <span className={getPAndLColor(details.grossPnl)}>
                        {details.grossPnl >= 0 ? '+' : ''}{formatCurrency(details.grossPnl)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Charges & Levies</span>
                      <span className="text-rose-500">-{formatCurrency(details.charges.total)}</span>
                    </div>
                    <div className="flex justify-between text-xs font-black border-t border-dashed border-slate-200 dark:border-zinc-800 pt-2 text-slate-900 dark:text-zinc-100">
                      <span>NET REALIZED PROFIT</span>
                      <span className={getPAndLColor(details.netPnl)}>
                        {details.netPnl >= 0 ? '+' : ''}{formatCurrency(details.netPnl)}
                      </span>
                    </div>
                  </div>

                  {/* Diary Entry Quick View */}
                  {(drawerTrade.setup || drawerTrade.notes || drawerTrade.emotionBefore || drawerTrade.emotionAfter || drawerTrade.mistakes || drawerTrade.lessonsLearned) && (
                    <div className="space-y-3 pt-4 border-t border-slate-100 dark:border-zinc-800">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider font-mono block">Trade Diary Record</span>
                      <div className="bg-indigo-50/20 dark:bg-zinc-950 rounded-xl p-4 border border-indigo-100/30 dark:border-zinc-800 space-y-3.5 text-xs">
                        {drawerTrade.setup && (
                          <div>
                            <span className="text-[9px] font-extrabold text-indigo-500 uppercase tracking-wider font-mono block">Setup / Strategy</span>
                            <p className="mt-1 font-semibold text-slate-800 dark:text-zinc-200">{drawerTrade.setup}</p>
                          </div>
                        )}
                        {drawerTrade.notes && (
                          <div>
                            <span className="text-[9px] font-extrabold text-indigo-500 uppercase tracking-wider font-mono block">My Thoughts & Rationale</span>
                            <p className="mt-1 text-slate-700 dark:text-zinc-300 leading-relaxed font-sans font-medium">{drawerTrade.notes}</p>
                          </div>
                        )}
                        {(drawerTrade.emotionBefore || drawerTrade.emotionAfter) && (
                          <div className="grid grid-cols-2 gap-3 pt-1">
                            {drawerTrade.emotionBefore && (
                              <div>
                                <span className="text-[9px] font-extrabold text-slate-400 uppercase font-mono block">Pre-Trade Mindset</span>
                                <span className="inline-flex items-center gap-1.5 mt-1 font-semibold text-slate-700 dark:text-zinc-300 bg-slate-100/60 dark:bg-zinc-850 px-2 py-1 rounded-lg">
                                  <span>{drawerTrade.emotionBefore === 'Calm' ? '😌' : drawerTrade.emotionBefore === 'Greedy' ? '🤑' : drawerTrade.emotionBefore === 'Fearful' ? '😰' : drawerTrade.emotionBefore === 'Anxious' ? '⏳' : drawerTrade.emotionBefore === 'Revenge' ? '😡' : '🧘'}</span>
                                  <span>{drawerTrade.emotionBefore}</span>
                                </span>
                              </div>
                            )}
                            {drawerTrade.emotionAfter && (
                              <div>
                                <span className="text-[9px] font-extrabold text-slate-400 uppercase font-mono block">Post-Trade Feedback</span>
                                <span className="inline-flex items-center gap-1.5 mt-1 font-semibold text-slate-700 dark:text-zinc-300 bg-slate-100/60 dark:bg-zinc-850 px-2 py-1 rounded-lg">
                                  <span>{drawerTrade.emotionAfter === 'Happy' ? '🥳' : drawerTrade.emotionAfter === 'Satisfied' ? '😌' : drawerTrade.emotionAfter === 'Regret' ? '😩' : drawerTrade.emotionAfter === 'Angry' ? '😤' : drawerTrade.emotionAfter === 'Neutral' ? '🤷' : '🧘'}</span>
                                  <span>{drawerTrade.emotionAfter}</span>
                                </span>
                              </div>
                            )}
                          </div>
                        )}
                        {drawerTrade.mistakes && (
                          <div className="pt-1">
                            <span className="text-[9px] font-extrabold text-rose-500 uppercase font-mono block">Mistakes Logged</span>
                            <p className="mt-1 font-semibold text-rose-600 dark:text-rose-400">⚠️ {drawerTrade.mistakes}</p>
                          </div>
                        )}
                        {drawerTrade.lessonsLearned && (
                          <div className="pt-1">
                            <span className="text-[9px] font-extrabold text-emerald-500 uppercase font-mono block">Key Lesson Takeaway</span>
                            <p className="mt-1 text-slate-700 dark:text-zinc-300 leading-relaxed font-sans">{drawerTrade.lessonsLearned}</p>
                          </div>
                        )}
                        {drawerTrade.tags && drawerTrade.tags.length > 0 && (
                          <div className="flex flex-wrap gap-1 pt-1">
                            {drawerTrade.tags.map(tag => (
                              <span key={tag} className="text-[9px] font-bold bg-indigo-50/50 text-indigo-600 dark:bg-indigo-950/40 dark:text-indigo-400 px-1.5 py-0.5 rounded font-mono">
                                #{tag}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                </div>

                {/* Footer buttons */}
                <div className="px-6 py-4 border-t border-slate-100 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-900/20 flex gap-3">
                  <button
                    onClick={() => { setEditingTrade(drawerTrade); setShowEditModal(true); }}
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 rounded-xl text-xs font-bold text-slate-700 dark:text-zinc-300 transition-colors"
                  >
                    Edit Log
                  </button>
                  <button
                    onClick={() => { onDeleteTrade(drawerTrade.id); setDrawerTrade(null); }}
                    className="flex items-center justify-center gap-2 px-4 py-2 bg-rose-50 hover:bg-rose-100 text-rose-600 dark:bg-rose-950/20 dark:hover:bg-rose-950/40 rounded-xl text-xs font-bold transition-colors"
                  >
                    Delete Log
                  </button>
                </div>

              </div>
            </div>
          </div>
        );
      })()}

      {/* ADD TRADE MODAL */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setShowAddModal(false)} />
          <div className="relative bg-white dark:bg-zinc-900 rounded-2xl shadow-xl w-full max-w-md border border-slate-200 dark:border-zinc-800 animate-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-slate-100 dark:border-zinc-800 flex justify-between items-center">
              <h3 className="text-xs font-bold text-slate-900 dark:text-zinc-50 uppercase tracking-wider font-mono">Record Trade Entry</h3>
              <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-slate-600"><X size={16} /></button>
            </div>
            
            <form onSubmit={handleCreateSubmit} className="p-6 space-y-4 text-xs">
              
              {/* Date */}
              <div>
                <label className="block text-slate-500 font-semibold mb-1">Date</label>
                <input
                  type="date"
                  required
                  value={newTrade.date}
                  onChange={(e) => setNewTrade({ ...newTrade, date: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl dark:border-zinc-800 bg-white dark:bg-zinc-950 focus:outline-none"
                />
              </div>

              {/* Instrument */}
              <div>
                <label className="block text-slate-500 font-semibold mb-1">Instrument Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. RELIANCE, TATASTEEL, INFY"
                  value={newTrade.instrument}
                  onChange={(e) => setNewTrade({ ...newTrade, instrument: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl dark:border-zinc-800 bg-white dark:bg-zinc-950 focus:outline-none font-bold"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                {/* Avg Buy */}
                <div>
                  <label className="block text-slate-500 font-semibold mb-1">Avg Buy Price (₹)</label>
                  <input
                    type="number"
                    step="any"
                    min="0.01"
                    required
                    placeholder="Enter buying price"
                    value={newTrade.entryPrice || ''}
                    onChange={(e) => setNewTrade({ ...newTrade, entryPrice: Number(e.target.value) })}
                    className="w-full px-3 py-2 border rounded-xl dark:border-zinc-800 bg-white dark:bg-zinc-950 focus:outline-none"
                  />
                </div>

                {/* Qty */}
                <div>
                  <label className="block text-slate-500 font-semibold mb-1">Quantity (Qty)</label>
                  <input
                    type="number"
                    min="1"
                    required
                    placeholder="Shares count"
                    value={newTrade.quantity || ''}
                    onChange={(e) => setNewTrade({ ...newTrade, quantity: Number(e.target.value) })}
                    className="w-full px-3 py-2 border rounded-xl dark:border-zinc-800 bg-white dark:bg-zinc-950 focus:outline-none"
                  />
                </div>
              </div>

              {/* Toggle Intraday vs Delivery charges structure */}
              <div>
                <label className="block text-slate-500 font-semibold mb-1.5">Brokerage Charges Type</label>
                <div className="grid grid-cols-2 gap-2 bg-slate-50 dark:bg-zinc-950 p-1 rounded-xl border dark:border-zinc-800">
                  <button
                    type="button"
                    onClick={() => setNewTrade({ ...newTrade, isDelivery: false })}
                    className={`py-1.5 rounded-lg font-bold text-[11px] transition-all ${!newTrade.isDelivery ? 'bg-white dark:bg-zinc-800 text-slate-900 dark:text-zinc-100 shadow-sm' : 'text-slate-500'}`}
                  >
                    Intraday (Low STT)
                  </button>
                  <button
                    type="button"
                    onClick={() => setNewTrade({ ...newTrade, isDelivery: true })}
                    className={`py-1.5 rounded-lg font-bold text-[11px] transition-all ${newTrade.isDelivery ? 'bg-white dark:bg-zinc-800 text-slate-900 dark:text-zinc-100 shadow-sm' : 'text-slate-500'}`}
                  >
                    Delivery / Swing
                  </button>
                </div>
              </div>

              {/* Avg Sell */}
              <div>
                <label className="block text-slate-500 font-semibold mb-1 flex justify-between">
                  <span>Avg Sell Price (₹)</span>
                  <span className="text-[10px] text-slate-400 font-normal italic">Leave blank if Open</span>
                </label>
                <input
                  type="number"
                  step="any"
                  placeholder="Enter selling price to close trade"
                  value={newTrade.exitPrice}
                  onChange={(e) => setNewTrade({ ...newTrade, exitPrice: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl dark:border-zinc-800 bg-white dark:bg-zinc-950 focus:outline-none"
                />
              </div>

              {/* Live Interactive Status indicator */}
              <div>
                <label className="block text-slate-500 font-semibold mb-1">Position Status</label>
                <div className="px-3 py-2 border rounded-xl dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950/45 text-slate-800 dark:text-zinc-200 font-bold font-mono text-[11px]">
                  {newTrade.exitPrice && Number(newTrade.exitPrice) > 0 ? (
                    <span className="text-emerald-500 flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-500" />
                      Closed (Trade Completed)
                    </span>
                  ) : (
                    <span className="text-indigo-500 flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse" />
                      Open Position (Awaiting Sell)
                    </span>
                  )}
                </div>
              </div>

              <div className="pt-4 flex gap-3 border-t border-slate-100 dark:border-zinc-800">
                <button type="button" onClick={() => setShowAddModal(false)} className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 rounded-xl text-xs font-bold text-slate-700 dark:text-zinc-300">Cancel</button>
                <button type="submit" className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-sm">Save Trade</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT TRADE MODAL */}
      {showEditModal && editingTrade && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setShowEditModal(false)} />
          <div className="relative bg-white dark:bg-zinc-900 rounded-2xl shadow-xl w-full max-w-md border border-slate-200 dark:border-zinc-800 animate-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-slate-100 dark:border-zinc-800 flex justify-between items-center">
              <h3 className="text-xs font-bold text-slate-900 dark:text-zinc-50 uppercase tracking-wider font-mono">Edit Trade Log</h3>
              <button onClick={() => setShowEditModal(false)} className="text-slate-400 hover:text-slate-600"><X size={16} /></button>
            </div>
            
            <form onSubmit={handleEditSubmit} className="p-6 space-y-4 text-xs">
              
              {/* Date */}
              <div>
                <label className="block text-slate-500 font-semibold mb-1">Date</label>
                <input
                  type="date"
                  required
                  value={editingTrade.date}
                  onChange={(e) => setEditingTrade({ ...editingTrade, date: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl dark:border-zinc-800 bg-white dark:bg-zinc-950 focus:outline-none"
                />
              </div>

              {/* Instrument */}
              <div>
                <label className="block text-slate-500 font-semibold mb-1">Instrument Name</label>
                <input
                  type="text"
                  required
                  value={editingTrade.instrument}
                  onChange={(e) => setEditingTrade({ ...editingTrade, instrument: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl dark:border-zinc-800 bg-white dark:bg-zinc-950 focus:outline-none font-bold"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                {/* Avg Buy */}
                <div>
                  <label className="block text-slate-500 font-semibold mb-1">Avg Buy Price (₹)</label>
                  <input
                    type="number"
                    step="any"
                    min="0.01"
                    required
                    value={editingTrade.entryPrice}
                    onChange={(e) => setEditingTrade({ ...editingTrade, entryPrice: Number(e.target.value) })}
                    className="w-full px-3 py-2 border rounded-xl dark:border-zinc-800 bg-white dark:bg-zinc-950 focus:outline-none font-mono"
                  />
                </div>

                {/* Qty */}
                <div>
                  <label className="block text-slate-500 font-semibold mb-1">Quantity (Qty)</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={editingTrade.quantity}
                    onChange={(e) => setEditingTrade({ ...editingTrade, quantity: Number(e.target.value) })}
                    className="w-full px-3 py-2 border rounded-xl dark:border-zinc-800 bg-white dark:bg-zinc-950 focus:outline-none font-mono"
                  />
                </div>
              </div>

              {/* Toggle Intraday vs Delivery charges structure */}
              <div>
                <label className="block text-slate-500 font-semibold mb-1.5">Charges Type</label>
                <div className="grid grid-cols-2 gap-2 bg-slate-50 dark:bg-zinc-950 p-1 rounded-xl border dark:border-zinc-800">
                  <button
                    type="button"
                    onClick={() => setEditingTrade({ ...editingTrade, type: TradeType.Intraday })}
                    className={`py-1.5 rounded-lg font-bold text-[11px] transition-all ${editingTrade.type !== TradeType.Swing && editingTrade.type !== TradeType.Positional ? 'bg-white dark:bg-zinc-800 text-slate-900 dark:text-zinc-100 shadow-sm' : 'text-slate-500'}`}
                  >
                    Intraday
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingTrade({ ...editingTrade, type: TradeType.Swing })}
                    className={`py-1.5 rounded-lg font-bold text-[11px] transition-all ${editingTrade.type === TradeType.Swing || editingTrade.type === TradeType.Positional ? 'bg-white dark:bg-zinc-800 text-slate-900 dark:text-zinc-100 shadow-sm' : 'text-slate-500'}`}
                  >
                    Delivery / Swing
                  </button>
                </div>
              </div>

              {/* Avg Sell */}
              <div>
                <label className="block text-slate-500 font-semibold mb-1 flex justify-between">
                  <span>Avg Sell Price (₹)</span>
                  <span className="text-[10px] text-slate-400 font-normal italic">Leave blank/0 to reopen</span>
                </label>
                <input
                  type="number"
                  step="any"
                  placeholder="Enter selling price to close trade"
                  value={editingTrade.exitPrice !== undefined && editingTrade.exitPrice !== null ? editingTrade.exitPrice : ''}
                  onChange={(e) => setEditingTrade({ ...editingTrade, exitPrice: e.target.value === '' ? '' : Number(e.target.value) })}
                  className="w-full px-3 py-2 border rounded-xl dark:border-zinc-800 bg-white dark:bg-zinc-950 focus:outline-none font-mono"
                />
              </div>

              {/* CMP Current Market Price for open trades */}
              {(!editingTrade.exitPrice || Number(editingTrade.exitPrice) === 0) && (
                <div>
                  <label className="block text-slate-500 font-semibold mb-1 flex justify-between">
                    <span>Current Market Price (₹)</span>
                    <span className="text-[10px] text-slate-400 font-normal italic">For return & drawdown simulation</span>
                  </label>
                  <input
                    type="number"
                    step="any"
                    required
                    placeholder="Enter current market price"
                    value={editingTrade.currentPrice !== undefined ? editingTrade.currentPrice : editingTrade.entryPrice}
                    onChange={(e) => setEditingTrade({ ...editingTrade, currentPrice: Number(e.target.value) })}
                    className="w-full px-3 py-2 border border-indigo-200 dark:border-indigo-900 rounded-xl bg-white dark:bg-zinc-950 focus:outline-none font-mono font-bold"
                  />
                </div>
              )}

              {/* Status Indicator */}
              <div>
                <label className="block text-slate-500 font-semibold mb-1">Position Status</label>
                <div className="px-3 py-2 border rounded-xl dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950/45 text-slate-800 dark:text-zinc-200 font-bold font-mono text-[11px]">
                  {editingTrade.exitPrice && Number(editingTrade.exitPrice) > 0 ? (
                    <span className="text-emerald-500 flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-500" />
                      Closed (Trade Completed)
                    </span>
                  ) : (
                    <span className="text-indigo-500 flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse" />
                      Open Position (Awaiting Sell)
                    </span>
                  )}
                </div>
              </div>

              <div className="pt-4 flex gap-3 border-t border-slate-100 dark:border-zinc-800">
                <button type="button" onClick={() => setShowEditModal(false)} className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 rounded-xl text-xs font-bold text-slate-700 dark:text-zinc-300">Cancel</button>
                <button type="submit" className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-sm">Save Changes</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* GOAL CELEBRATION MODAL */}
      {showCelebrationModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setShowCelebrationModal(false)} />
          <div className="relative bg-white dark:bg-zinc-900 rounded-3xl shadow-2xl w-full max-w-md border border-emerald-100 dark:border-emerald-950/40 p-6 overflow-hidden text-center animate-in zoom-in-95 duration-200">
            {/* Ambient celebration backdrop */}
            <div className="absolute -top-12 -left-12 w-28 h-28 bg-emerald-400/10 rounded-full blur-2xl" />
            <div className="absolute -bottom-12 -right-12 w-28 h-28 bg-amber-400/10 rounded-full blur-2xl" />

            <div className="space-y-5">
              <div className="inline-flex items-center justify-center w-16 h-16 bg-emerald-100 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 rounded-full text-3xl shadow-inner animate-bounce">
                🏆
              </div>
              
              <div className="space-y-1.5">
                <h3 className="text-lg font-black text-slate-900 dark:text-zinc-50 font-display">Target 4% Cleared! 🎉</h3>
                <p className="text-[11px] text-slate-500 dark:text-zinc-400 font-medium">
                  Congratulations! Your monthly trading operations cleared the optimal ROI threshold.
                </p>
              </div>

              <div className="bg-slate-50 dark:bg-zinc-950 rounded-2xl p-4 border border-slate-100 dark:border-zinc-850 text-xs space-y-2 font-mono">
                <div className="text-left space-y-1">
                  <span className="text-[9px] text-slate-400 uppercase tracking-wider block font-bold">Goal Stats</span>
                  <div className="flex justify-between font-bold text-[11px] text-slate-700 dark:text-zinc-300">
                    <span>Monthly Goal:</span>
                    <span className="text-emerald-500 font-extrabold">4.00% Return</span>
                  </div>
                  <div className="flex justify-between font-bold text-[11px] text-slate-700 dark:text-zinc-300">
                    <span>Active Capital Base:</span>
                    <span className="text-slate-900 dark:text-zinc-50">{formatCurrency(tradingCapital)}</span>
                  </div>
                </div>
                <div className="border-t border-dashed border-slate-200 dark:border-zinc-800 pt-2 text-left">
                  <span className="text-[9px] text-slate-400 uppercase tracking-wider block font-bold">Achieved Milestones</span>
                  <div className="space-y-1 mt-1 max-h-24 overflow-y-auto">
                    {monthlyMetrics.targetAchievedMonths.map((m) => (
                      <div key={`${m.year}-${m.month}`} className="flex justify-between items-center text-[10px] text-slate-600 dark:text-zinc-400 bg-emerald-500/10 dark:bg-emerald-500/5 px-2 py-1 rounded">
                        <span className="font-bold text-slate-800 dark:text-zinc-300">{m.monthName} {m.year}</span>
                        <span className="font-extrabold text-emerald-600 dark:text-emerald-400">+{m.returnPercent.toFixed(2)}% (+{formatCurrency(m.netPnl)})</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <p className="text-[10px] text-slate-400 dark:text-zinc-500 italic">
                “Compounding interest is the eighth wonder of the world. He who understands it, earns it.”
              </p>

              <div className="pt-2">
                <button
                  onClick={() => setShowCelebrationModal(false)}
                  className="w-full py-2.5 bg-emerald-500 hover:bg-emerald-600 active:scale-95 text-white font-extrabold text-xs rounded-xl tracking-wide shadow-md transition-all"
                >
                  Dismiss & Continue Journey ⚔️
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
