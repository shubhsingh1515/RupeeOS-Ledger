/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import {
  TrendingUp,
  TrendingDown,
  Plus,
  Trash,
  Edit2,
  X,
  Search,
  Filter,
  DollarSign,
  ArrowUpRight,
  ArrowDownRight,
  AlertCircle,
  Clock,
  PieChart as PieIcon,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
  Percent
} from 'lucide-react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, Legend, PieChart, Pie, Cell, AreaChart, Area } from 'recharts';
import { Investment, AssetType, InvestmentStatus } from '../types';

interface InvestmentPortfolioProps {
  investments: Investment[];
  onAddInvestment: (i: Omit<Investment, 'id' | 'investedAmount' | 'currentValue' | 'profitAndLoss'>) => void;
  onEditInvestment: (i: Investment) => void;
  onDeleteInvestment: (id: string) => void;
}

export default function InvestmentPortfolio({
  investments,
  onAddInvestment,
  onEditInvestment,
  onDeleteInvestment
}: InvestmentPortfolioProps) {
  const [portfolioTab, setPortfolioTab] = useState<'holdings' | 'analytics' | 'forecast'>('holdings');
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('All');

  // Portfolio Future Projection / Compound Interest Forecast States
  const [forecastBaseType, setForecastBaseType] = useState<'current' | 'invested' | 'custom'>('current');
  const [forecastCustomBase, setForecastCustomBase] = useState<number>(100000);
  const [forecastRate, setForecastRate] = useState<number>(18); // default 18% p.a.
  const [forecastYears, setForecastYears] = useState<number>(5); // default 5 years
  const [forecastSipAmount, setForecastSipAmount] = useState<number>(0);
  const [hasSipInitialized, setHasSipInitialized] = useState<boolean>(false);
  const [forecastCompounding, setForecastCompounding] = useState<'annually' | 'half-yearly' | 'monthly'>('annually');
  const [forecastApplyTax, setForecastApplyTax] = useState<boolean>(false);
  
  // Modals state
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingInv, setEditingInv] = useState<Investment | null>(null);

  // New investment form state
  const [newInv, setNewInv] = useState({
    assetName: '',
    assetType: AssetType.Stock,
    broker: 'Zerodha',
    purchaseDate: new Date().toISOString().split('T')[0],
    quantity: 1,
    averagePrice: 0,
    currentPrice: 0,
    dividend: 0,
    isSIP: false,
    monthlyInvestment: 0,
    targetHoldingYears: 5,
    notes: '',
    status: InvestmentStatus.Active
  });

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(val);
  };

  const getPLColor = (val: number) => {
    return val >= 0 ? 'text-emerald-500 dark:text-emerald-400' : 'text-rose-500 dark:text-rose-400';
  };

  // Portfolio Dashboard totals
  const totalInvested = useMemo(() => {
    return investments.reduce((acc, inv) => acc + (inv.quantity * inv.averagePrice), 0);
  }, [investments]);

  const currentValue = useMemo(() => {
    return investments.reduce((acc, inv) => acc + (inv.quantity * inv.currentPrice), 0);
  }, [investments]);

  const absoluteReturn = currentValue - totalInvested;
  const absoluteReturnPercent = totalInvested > 0 ? (absoluteReturn / totalInvested) * 100 : 0;

  const totalMonthlySIP = useMemo(() => {
    return investments
      .filter(inv => inv.isSIP && inv.status === InvestmentStatus.Active)
      .reduce((acc, inv) => acc + inv.monthlyInvestment, 0);
  }, [investments]);

  const totalDividends = useMemo(() => {
    return investments.reduce((acc, inv) => acc + inv.dividend, 0);
  }, [investments]);

  // Auto-initialize forecast SIP from actual active SIPs
  React.useEffect(() => {
    if (!hasSipInitialized && totalMonthlySIP > 0) {
      setForecastSipAmount(totalMonthlySIP);
      setHasSipInitialized(true);
    }
  }, [totalMonthlySIP, hasSipInitialized]);

  // Computes the projection details year-by-year based on Investment Portfolio
  const forecastData = useMemo(() => {
    let baseAmount = forecastCustomBase;
    if (forecastBaseType === 'current') {
      baseAmount = currentValue;
    } else if (forecastBaseType === 'invested') {
      baseAmount = totalInvested;
    }

    const rate = forecastRate / 100;
    const years = forecastYears;
    const sip = forecastSipAmount;

    // Monthly interest rate calculation based on compounding mode
    let r_m = 0;
    if (forecastCompounding === 'annually') {
      r_m = Math.pow(1 + rate, 1 / 12) - 1;
    } else if (forecastCompounding === 'half-yearly') {
      r_m = Math.pow(1 + rate / 2, 2 / 12) - 1;
    } else { // monthly
      r_m = rate / 12;
    }

    let runningBalance = baseAmount;
    let totalInvestedAcc = baseAmount;

    const yearlyData = [];

    // Base Year 0
    yearlyData.push({
      year: 0,
      yearLabel: 'Now',
      beginningValue: baseAmount,
      contributions: 0,
      gains: 0,
      endingValue: baseAmount,
      totalInvested: baseAmount,
      totalGains: 0,
      taxEstimate: 0,
      netValue: baseAmount,
      inflationAdjustedEndingValue: baseAmount
    });

    for (let y = 1; y <= years; y++) {
      const yearBeginningValue = runningBalance;
      let yearContributions = 0;
      let yearGains = 0;

      for (let m = 1; m <= 12; m++) {
        // Contribute at start of month
        if (sip > 0) {
          runningBalance += sip;
          yearContributions += sip;
          totalInvestedAcc += sip;
        }

        // Apply monthly interest compounding
        const interest = runningBalance * r_m;
        runningBalance += interest;
        yearGains += interest;
      }

      const yearGainsTotal = runningBalance - totalInvestedAcc;
      
      // LTCG tax (12.5% on gains over 1.25L)
      let taxEstimate = 0;
      if (forecastApplyTax) {
        const taxableGains = Math.max(0, yearGainsTotal - 125000);
        taxEstimate = taxableGains * 0.125;
      }

      const netValue = runningBalance - taxEstimate;
      
      // Inflation adjustment (6% p.a.)
      const inflationFactor = Math.pow(1 + 0.06, y);
      const inflationAdjustedEndingValue = runningBalance / inflationFactor;

      yearlyData.push({
        year: y,
        yearLabel: `Yr ${y}`,
        beginningValue: Number(yearBeginningValue.toFixed(2)),
        contributions: Number(yearContributions.toFixed(2)),
        gains: Number(yearGains.toFixed(2)),
        endingValue: Number(runningBalance.toFixed(2)),
        totalInvested: Number(totalInvestedAcc.toFixed(2)),
        totalGains: Number(yearGainsTotal.toFixed(2)),
        taxEstimate: Number(taxEstimate.toFixed(2)),
        netValue: Number(netValue.toFixed(2)),
        inflationAdjustedEndingValue: Number(inflationAdjustedEndingValue.toFixed(2))
      });
    }

    return {
      yearlyData,
      finalValue: runningBalance,
      finalInvested: totalInvestedAcc,
      finalGains: runningBalance - totalInvestedAcc,
      finalTax: yearlyData[yearlyData.length - 1].taxEstimate,
      finalNetValue: yearlyData[yearlyData.length - 1].netValue,
      finalInflationValue: yearlyData[yearlyData.length - 1].inflationAdjustedEndingValue,
      multiplier: totalInvestedAcc > 0 ? runningBalance / totalInvestedAcc : 1
    };
  }, [forecastBaseType, forecastCustomBase, forecastRate, forecastYears, forecastSipAmount, forecastCompounding, forecastApplyTax, currentValue, totalInvested]);

  // Asset type allocations
  const allocationData = useMemo(() => {
    const map: Record<string, number> = {};
    investments.forEach(inv => {
      if (inv.status === InvestmentStatus.Active) {
        const val = inv.quantity * inv.currentPrice;
        map[inv.assetType] = (map[inv.assetType] || 0) + val;
      }
    });
    return Object.entries(map).map(([name, value]) => ({ name, value }));
  }, [investments]);

  const ALLOCATION_COLORS = ['#4F46E5', '#10B981', '#F59E0B', '#8B5CF6', '#EC4899', '#3B82F6', '#14B8A6'];

  // Top Holdings
  const topHoldings = useMemo(() => {
    return [...investments]
      .filter(i => i.status === InvestmentStatus.Active)
      .map(i => ({
        name: i.assetName,
        value: i.quantity * i.currentPrice,
        pnl: (i.currentPrice - i.averagePrice) * i.quantity,
        percent: currentValue > 0 ? Math.round(((i.quantity * i.currentPrice) / currentValue) * 100) : 0
      }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 4);
  }, [investments, currentValue]);

  // Filtered Holdings
  const filteredInvestments = useMemo(() => {
    return investments.filter(inv => {
      const matchesSearch = inv.assetName.toLowerCase().includes(search.toLowerCase()) ||
                            inv.broker.toLowerCase().includes(search.toLowerCase());
      const matchesType = typeFilter === 'All' || inv.assetType === typeFilter;
      return matchesSearch && matchesType;
    });
  }, [investments, search, typeFilter]);

  // Handle Form submissions
  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newInv.assetName || newInv.averagePrice <= 0 || newInv.quantity <= 0) return;
    
    // Auto populate current price equal to average price if not set
    const curPrice = newInv.currentPrice > 0 ? newInv.currentPrice : newInv.averagePrice;

    onAddInvestment({
      ...newInv,
      currentPrice: curPrice
    });
    setShowAddModal(false);
    setNewInv({
      assetName: '',
      assetType: AssetType.Stock,
      broker: 'Zerodha',
      purchaseDate: new Date().toISOString().split('T')[0],
      quantity: 1,
      averagePrice: 0,
      currentPrice: 0,
      dividend: 0,
      isSIP: false,
      monthlyInvestment: 0,
      targetHoldingYears: 5,
      notes: '',
      status: InvestmentStatus.Active
    });
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingInv) return;

    onEditInvestment({
      ...editingInv,
      investedAmount: editingInv.quantity * editingInv.averagePrice,
      currentValue: editingInv.quantity * editingInv.currentPrice,
      profitAndLoss: (editingInv.currentPrice - editingInv.averagePrice) * editingInv.quantity
    });
    setShowEditModal(false);
  };

  return (
    <div className="space-y-6" id="investment-portfolio-view">
      
      {/* Portfolio Stats Row */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4" id="portfolio-stats-grid">
        
        <div className="p-4 bg-white dark:bg-zinc-900 border border-slate-100 dark:border-zinc-800 rounded-2xl shadow-sm">
          <span className="text-[10px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider font-mono">TOTAL INVESTED</span>
          <h4 className="text-lg font-bold text-slate-900 dark:text-zinc-50 font-display mt-1">{formatCurrency(totalInvested)}</h4>
          <span className="text-[10px] text-slate-400 dark:text-zinc-500">Core capital base</span>
        </div>

        <div className="p-4 bg-white dark:bg-zinc-900 border border-slate-100 dark:border-zinc-800 rounded-2xl shadow-sm">
          <span className="text-[10px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider font-mono">CURRENT VALUE</span>
          <h4 className="text-lg font-bold text-slate-900 dark:text-zinc-50 font-display mt-1">{formatCurrency(currentValue)}</h4>
          <span className="text-[10px] text-slate-400 dark:text-zinc-500">Market value index</span>
        </div>

        <div className="p-4 bg-white dark:bg-zinc-900 border border-slate-100 dark:border-zinc-800 rounded-2xl shadow-sm">
          <span className="text-[10px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider font-mono">ABSOLUTE RETURN</span>
          <h4 className={`text-lg font-bold font-display mt-1 ${getPLColor(absoluteReturn)}`}>
            {absoluteReturn >= 0 ? '+' : ''}{formatCurrency(absoluteReturn)}
          </h4>
          <span className={`text-[10px] font-bold font-mono ${getPLColor(absoluteReturn)}`}>
            {absoluteReturn >= 0 ? '▲' : '▼'} {absoluteReturnPercent.toFixed(2)}% Return
          </span>
        </div>

        <div className="p-4 bg-white dark:bg-zinc-900 border border-slate-100 dark:border-zinc-800 rounded-2xl shadow-sm">
          <span className="text-[10px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider font-mono">MONTHLY SIP OUTFLOW</span>
          <h4 className="text-lg font-bold text-slate-900 dark:text-zinc-50 font-display mt-1">{formatCurrency(totalMonthlySIP)}</h4>
          <span className="text-[10px] text-slate-400 dark:text-zinc-500">Auto-recurring savings</span>
        </div>

        <div className="p-4 bg-white dark:bg-zinc-900 border border-slate-100 dark:border-zinc-800 rounded-2xl shadow-sm col-span-2 lg:col-span-1">
          <span className="text-[10px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider font-mono">DIVIDENDS EARNED</span>
          <h4 className="text-lg font-bold text-slate-900 dark:text-zinc-50 font-display mt-1">{formatCurrency(totalDividends)}</h4>
          <span className="text-[10px] text-emerald-500 font-bold font-mono">Tax-Free passive cash</span>
        </div>

      </div>

      {/* Tab controls */}
      <div className="flex justify-between items-center bg-white dark:bg-zinc-900 border border-slate-100 dark:border-zinc-800 p-3.5 rounded-2xl shadow-sm">
        <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-zinc-800 rounded-xl">
          <button
            onClick={() => setPortfolioTab('holdings')}
            className={`px-4 py-1.5 rounded-lg text-xs font-semibold tracking-tight transition-all ${portfolioTab === 'holdings' ? 'bg-white text-slate-950 shadow-sm dark:bg-zinc-950 dark:text-zinc-50' : 'text-slate-500 hover:text-slate-900'}`}
          >
            📋 Portfolio Holdings
          </button>
          <button
            onClick={() => setPortfolioTab('analytics')}
            className={`px-4 py-1.5 rounded-lg text-xs font-semibold tracking-tight transition-all ${portfolioTab === 'analytics' ? 'bg-white text-slate-950 shadow-sm dark:bg-zinc-950 dark:text-zinc-50' : 'text-slate-500 hover:text-slate-900'}`}
          >
            📊 Asset Allocation
          </button>
          <button
            onClick={() => setPortfolioTab('forecast')}
            className={`px-4 py-1.5 rounded-lg text-xs font-semibold tracking-tight transition-all ${portfolioTab === 'forecast' ? 'bg-white text-slate-950 shadow-sm dark:bg-zinc-950 dark:text-zinc-50' : 'text-slate-500 hover:text-slate-900'}`}
          >
            🔮 Future Projection
          </button>
        </div>

        {portfolioTab !== 'forecast' && (
          <button
            onClick={() => setShowAddModal(true)}
            className="flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 rounded-xl text-xs font-bold text-white shadow-sm tracking-tight transition-all active:scale-95"
          >
            <Plus size={14} /> Record Investment
          </button>
        )}
      </div>

      {portfolioTab === 'analytics' ? (
        
        /* PORTFOLIO ANALYTICS VIEW */
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Pie Chart */}
          <div className="p-5 bg-white dark:bg-zinc-900 border border-slate-100 dark:border-zinc-800 rounded-2xl shadow-sm">
            <h3 className="font-semibold text-slate-900 dark:text-zinc-100 font-display text-sm mb-1">Asset Allocation Mix</h3>
            <p className="text-[10px] text-slate-400 mb-4">Capital split across categories</p>

            <div className="h-56 w-full flex items-center justify-center relative">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={allocationData}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={75}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {allocationData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={ALLOCATION_COLORS[index % ALLOCATION_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(val: number) => formatCurrency(val)} />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none mt-2">
                <span className="text-[9px] uppercase font-bold text-slate-400 font-mono">Market value</span>
                <span className="text-base font-extrabold text-slate-900 dark:text-zinc-50">{formatCurrency(currentValue)}</span>
              </div>
            </div>

            {/* Labels legends list */}
            <div className="space-y-2 mt-4 text-xs border-t border-slate-50 dark:border-zinc-800 pt-3">
              {allocationData.map((item, idx) => (
                <div key={item.name} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: ALLOCATION_COLORS[idx % ALLOCATION_COLORS.length] }} />
                    <span className="text-slate-600 dark:text-zinc-400">{item.name}</span>
                  </div>
                  <span className="font-semibold font-mono text-slate-900 dark:text-zinc-200">
                    {formatCurrency(item.value)} ({Math.round((item.value/currentValue)*100)}%)
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Top Holdings list */}
          <div className="md:col-span-2 p-5 bg-white dark:bg-zinc-900 border border-slate-100 dark:border-zinc-800 rounded-2xl shadow-sm space-y-4">
            <div>
              <h3 className="font-semibold text-slate-900 dark:text-zinc-100 font-display text-sm">Top Portfolio holdings</h3>
              <p className="text-[10px] text-slate-400">Largest asset chunks by current market value</p>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-zinc-800">
              {topHoldings.map((hold) => (
                <div key={hold.name} className="py-3 flex items-center justify-between text-xs">
                  <div className="min-w-0 flex-1 pr-4">
                    <span className="font-bold text-slate-900 dark:text-zinc-50 block truncate">{hold.name}</span>
                    <div className="w-full bg-slate-100 dark:bg-zinc-850 h-1.5 rounded-full overflow-hidden mt-1.5">
                      <div className="h-full bg-indigo-600" style={{ width: `${hold.percent}%` }} />
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="font-semibold font-mono text-slate-900 dark:text-zinc-50 block">{formatCurrency(hold.value)}</span>
                    <span className={`text-[10px] font-mono font-semibold ${getPLColor(hold.pnl)}`}>
                      {hold.pnl >= 0 ? '+' : ''}{formatCurrency(hold.pnl)} ({hold.percent}%)
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* Growth chart mock */}
            <div className="border-t border-slate-100 dark:border-zinc-800 pt-4 space-y-2">
              <span className="text-[10px] font-bold text-slate-400 font-mono uppercase block">Historical Asset growth trends</span>
              <div className="h-32 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={[
                    { date: '2022', value: 160000 },
                    { date: '2023', value: 340000 },
                    { date: '2024', value: 450000 },
                    { date: '2025', value: 680000 },
                    { date: '2026', value: currentValue }
                  ]}>
                    <XAxis dataKey="date" stroke="#888888" fontSize={9} tickLine={false} axisLine={false} />
                    <YAxis hide />
                    <Tooltip formatter={(val: number) => formatCurrency(val)} />
                    <Line type="monotone" dataKey="value" stroke="#10B981" strokeWidth={2} dot={{ r: 3 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>

      ) : portfolioTab === 'forecast' ? (
        <div className="space-y-6 animate-in fade-in duration-200" id="portfolio-forecast-tab-panel">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            
            {/* Left Column: Interactive Settings Console */}
            <div className="lg:col-span-4 bg-white dark:bg-zinc-900 border border-slate-100 dark:border-zinc-800 rounded-2xl shadow-sm p-6 space-y-6 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 mb-4">
                  <span className="p-1.5 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 rounded-lg">
                    <SlidersHorizontal size={16} />
                  </span>
                  <h3 className="font-semibold text-slate-900 dark:text-zinc-50 text-sm font-display">Forecast Controller</h3>
                </div>

                <div className="space-y-5 text-xs">
                  
                  {/* Initial Capital Source */}
                  <div className="space-y-2">
                    <label className="block text-slate-500 font-bold uppercase tracking-wider font-mono text-[9px]">
                      Initial Principal Source
                    </label>
                    <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 dark:bg-zinc-950 rounded-xl border border-slate-100 dark:border-zinc-800">
                      {[
                        { id: 'current', label: 'Portfolio Val' },
                        { id: 'invested', label: 'Capital Base' },
                        { id: 'custom', label: 'Custom Base' }
                      ].map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setForecastBaseType(opt.id as any)}
                          className={`py-1.5 px-1 rounded-lg text-[10px] font-bold text-center transition-all ${
                            forecastBaseType === opt.id
                              ? 'bg-white text-slate-950 shadow-sm dark:bg-zinc-900 dark:text-zinc-100'
                              : 'text-slate-400 dark:text-zinc-500 hover:text-slate-600'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Principal Value Input (if custom) */}
                  {forecastBaseType === 'custom' ? (
                    <div className="space-y-1.5 animate-in slide-in-from-top duration-200">
                      <label className="block text-slate-500 font-bold font-mono text-[9px] uppercase">
                        Principal Amount (₹)
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={forecastCustomBase}
                        onChange={(e) => setForecastCustomBase(Math.max(0, Number(e.target.value)))}
                        className="w-full px-3 py-2 border border-slate-200 dark:border-zinc-800 rounded-xl bg-white dark:bg-zinc-950 font-mono font-bold text-slate-800 dark:text-zinc-100 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                      />
                    </div>
                  ) : (
                    <div className="p-3 bg-slate-50 dark:bg-zinc-950/40 rounded-xl border border-slate-100 dark:border-zinc-800 font-mono flex justify-between items-center text-[11px]">
                      <span className="text-slate-400 font-semibold">Active Amount:</span>
                      <strong className="text-slate-800 dark:text-zinc-100 font-black">
                        {formatCurrency(forecastBaseType === 'current' ? currentValue : totalInvested)}
                      </strong>
                    </div>
                  )}

                  {/* Return Rate (% p.a.) */}
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <label className="text-slate-500 font-bold uppercase tracking-wider font-mono text-[9px]">
                        Target Return Rate
                      </label>
                      <span className="px-2 py-0.5 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 font-mono font-extrabold rounded-lg">
                        {forecastRate}% p.a.
                      </span>
                    </div>
                    <input
                      type="range"
                      min="1"
                      max="100"
                      step="0.5"
                      value={forecastRate}
                      onChange={(e) => setForecastRate(Number(e.target.value))}
                      className="w-full accent-indigo-600 h-1.5 bg-slate-100 dark:bg-zinc-800 rounded-lg cursor-pointer"
                    />
                    <div className="flex justify-between text-[9px] text-slate-400 font-mono font-bold">
                      <span>1% p.a.</span>
                      <span className="text-indigo-500">18% (Avg Mutual Fund)</span>
                      <span>100% p.a.</span>
                    </div>
                  </div>

                  {/* Time Horizon (Years) */}
                  <div className="space-y-2">
                    <div className="flex justify-between items-center">
                      <label className="text-slate-500 font-bold uppercase tracking-wider font-mono text-[9px]">
                        Time Horizon
                      </label>
                      <span className="px-2 py-0.5 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 font-mono font-extrabold rounded-lg">
                        {forecastYears} Years
                      </span>
                    </div>
                    <input
                      type="range"
                      min="1"
                      max="25"
                      step="1"
                      value={forecastYears}
                      onChange={(e) => setForecastYears(Number(e.target.value))}
                      className="w-full accent-indigo-600 h-1.5 bg-slate-100 dark:bg-zinc-800 rounded-lg cursor-pointer"
                    />
                    <div className="flex justify-between text-[9px] text-slate-400 font-mono font-bold">
                      <span>1 Year</span>
                      <span>5 Years</span>
                      <span>25 Years</span>
                    </div>
                  </div>

                  {/* Monthly SIP contribution */}
                  <div className="space-y-1.5">
                    <div className="flex justify-between items-center">
                      <label className="text-slate-500 font-bold uppercase tracking-wider font-mono text-[9px]">
                        Monthly Contribution / SIP (₹)
                      </label>
                      {forecastSipAmount > 0 && (
                        <span className="text-[9px] text-emerald-500 font-bold font-mono">
                          +{formatCurrency(forecastSipAmount * 12)}/yr
                        </span>
                      )}
                    </div>
                    <div className="relative">
                      <span className="absolute left-3 top-2.5 text-slate-400 font-bold font-mono">₹</span>
                      <input
                        type="number"
                        min="0"
                        step="500"
                        placeholder="0 (Optional SIP)"
                        value={forecastSipAmount === 0 ? '' : forecastSipAmount}
                        onChange={(e) => setForecastSipAmount(Math.max(0, Number(e.target.value)))}
                        className="w-full pl-7 pr-3 py-2 border border-slate-200 dark:border-zinc-800 rounded-xl bg-white dark:bg-zinc-950 font-mono font-bold text-slate-800 dark:text-zinc-100 focus:outline-none"
                      />
                    </div>
                  </div>

                  {/* Compounding Frequency */}
                  <div className="space-y-2">
                    <label className="block text-slate-500 font-bold uppercase tracking-wider font-mono text-[9px]">
                      Compounding Frequency
                    </label>
                    <div className="grid grid-cols-3 gap-1 p-1 bg-slate-50 dark:bg-zinc-950 rounded-xl border border-slate-100 dark:border-zinc-800">
                      {[
                        { id: 'annually', label: 'Annually' },
                        { id: 'half-yearly', label: '6-Months' },
                        { id: 'monthly', label: 'Monthly' }
                      ].map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setForecastCompounding(opt.id as any)}
                          className={`py-1.5 px-1 rounded-lg text-[9px] font-bold text-center transition-all ${
                            forecastCompounding === opt.id
                              ? 'bg-white text-slate-950 shadow-sm dark:bg-zinc-900 dark:text-zinc-100'
                              : 'text-slate-400 dark:text-zinc-500 hover:text-slate-600'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Indian LTCG Tax Toggle (Union Budget 2024: 12.5% on gains over 1.25 Lakh) */}
                  <div className="pt-2 border-t border-slate-100 dark:border-zinc-800 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <div className="flex flex-col">
                        <span className="text-[10px] font-bold text-slate-700 dark:text-zinc-300">Indian LTCG Taxation</span>
                        <span className="text-[8px] text-slate-400">Apply 12.5% tax on capital gains &gt; ₹1.25L</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setForecastApplyTax(!forecastApplyTax)}
                        className={`w-9 h-5 rounded-full p-0.5 transition-colors focus:outline-none ${
                          forecastApplyTax ? 'bg-indigo-600' : 'bg-slate-200 dark:bg-zinc-850'
                        }`}
                      >
                        <div
                          className={`w-4 h-4 rounded-full bg-white transition-transform ${
                            forecastApplyTax ? 'translate-x-4' : 'translate-x-0'
                          }`}
                        />
                      </button>
                    </div>
                  </div>

                </div>
              </div>

              {/* Informative advice */}
              <div className="mt-4 p-3 bg-indigo-50/30 dark:bg-indigo-950/10 rounded-xl border border-indigo-100/30 dark:border-indigo-900/20 text-[9px] text-slate-400 leading-relaxed font-semibold">
                💡 Compounding is the eighth wonder of the world. Compound rate of <strong className="text-indigo-500">{forecastRate}%</strong> could turn your principal of <strong className="text-slate-800 dark:text-zinc-300">{formatCurrency(forecastBaseType === 'current' ? currentValue : forecastBaseType === 'invested' ? totalInvested : forecastCustomBase)}</strong> into <strong className="text-emerald-500">{formatCurrency(forecastData.finalValue)}</strong> in {forecastYears} years!
              </div>

            </div>

            {/* Right Column: Visual Dashboard */}
            <div className="lg:col-span-8 space-y-6">
              
              {/* Core Output Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                
                {/* Total Future Value */}
                <div className="p-4 bg-white dark:bg-zinc-900 border border-slate-100 dark:border-zinc-800 rounded-2xl shadow-sm relative overflow-hidden">
                  <span className="text-[10px] font-bold text-indigo-500 font-mono uppercase block">Projected Value</span>
                  <h4 className="text-xl font-extrabold text-slate-900 dark:text-zinc-50 font-display mt-1">
                    {formatCurrency(forecastApplyTax ? forecastData.finalNetValue : forecastData.finalValue)}
                  </h4>
                  <div className="mt-1 flex items-center justify-between text-[10px] text-slate-400">
                    <span>Wealth Multiplier:</span>
                    <span className="font-extrabold text-indigo-600 dark:text-indigo-400 font-mono bg-indigo-50 dark:bg-indigo-950/40 px-1.5 py-0.5 rounded-md">
                      {forecastData.multiplier.toFixed(2)}x
                    </span>
                  </div>
                </div>

                {/* Total Investment Principal */}
                <div className="p-4 bg-white dark:bg-zinc-900 border border-slate-100 dark:border-zinc-800 rounded-2xl shadow-sm">
                  <span className="text-[10px] font-bold text-slate-400 font-mono uppercase block">Total Contributions</span>
                  <h4 className="text-xl font-extrabold text-slate-800 dark:text-zinc-200 font-display mt-1">
                    {formatCurrency(forecastData.finalInvested)}
                  </h4>
                  <p className="mt-1 text-[10px] text-slate-400 font-mono">
                    Base + {forecastSipAmount > 0 ? `₹${forecastSipAmount}/mo SIP` : 'No SIP additions'}
                  </p>
                </div>

                {/* Compound Wealth Gained */}
                <div className="p-4 bg-white dark:bg-zinc-900 border border-slate-100 dark:border-zinc-800 rounded-2xl shadow-sm">
                  <span className="text-[10px] font-bold text-emerald-500 font-mono uppercase block">Compound Interest</span>
                  <h4 className="text-xl font-extrabold text-emerald-600 dark:text-emerald-400 font-display mt-1">
                    +{formatCurrency(forecastData.finalGains)}
                  </h4>
                  <div className="mt-1 flex justify-between items-center text-[10px] text-slate-400">
                    <span>{forecastApplyTax ? 'Est. LTCG Tax (12.5%):' : 'Excluding Tax:'}</span>
                    <span className="font-bold font-mono text-rose-500">
                      {forecastApplyTax ? `-${formatCurrency(forecastData.finalTax)}` : '₹0'}
                    </span>
                  </div>
                </div>

              </div>

              {/* Area Chart: Stacked Growth of Portfolio */}
              <div className="p-5 bg-white dark:bg-zinc-900 border border-slate-100 dark:border-zinc-800 rounded-2xl shadow-sm space-y-4">
                <div className="flex justify-between items-center">
                  <div>
                    <h3 className="font-semibold text-slate-900 dark:text-zinc-100 font-display text-sm">Portfolio Compound Growth Over Time</h3>
                    <p className="text-[10px] text-slate-400 font-mono">Invested Principal vs Accumulated Compound Wealth</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="flex items-center gap-1 text-[10px] text-slate-500 font-mono font-bold">
                      <span className="w-2.5 h-2.5 bg-indigo-600 rounded" />
                      Principal
                    </span>
                    <span className="flex items-center gap-1 text-[10px] text-slate-500 font-mono font-bold">
                      <span className="w-2.5 h-2.5 bg-emerald-500 rounded" />
                      Gains
                    </span>
                  </div>
                </div>

                <div className="h-72 w-full text-xs animate-in fade-in duration-300">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={forecastData.yearlyData} margin={{ top: 10, right: 15, left: 15, bottom: 5 }}>
                      <XAxis dataKey="yearLabel" stroke="#888888" fontSize={9} tickLine={false} axisLine={false} />
                      <YAxis 
                        stroke="#888888" 
                        fontSize={9} 
                        tickLine={false} 
                        axisLine={false}
                        tickFormatter={(val) => {
                          if (val >= 10000000) return `₹${(val / 10000000).toFixed(1)}Cr`;
                          if (val >= 100000) return `₹${(val / 100000).toFixed(1)}L`;
                          if (val >= 1000) return `₹${(val / 1000).toFixed(0)}k`;
                          return `₹${val}`;
                        }}
                      />
                      <Tooltip 
                        contentStyle={{ background: '#09090b', borderRadius: '12px', border: 'none', color: '#f4f4f5' }}
                        formatter={(value: any, name: string) => {
                          if (name === 'totalInvested') return [formatCurrency(Number(value)), 'Invested Capital'];
                          if (name === 'totalGains') return [formatCurrency(Number(value)), 'Accumulated Wealth Gained'];
                          return [value, name];
                        }}
                        labelFormatter={(label) => `Projection: ${label}`}
                      />
                      {/* Principal Stacked Area */}
                      <Area 
                        type="monotone" 
                        dataKey="totalInvested" 
                        stackId="1" 
                        stroke="#4f46e5" 
                        fill="#4f46e5" 
                        fillOpacity={0.15} 
                      />
                      {/* Gains Stacked Area */}
                      <Area 
                        type="monotone" 
                        dataKey="totalGains" 
                        stackId="1" 
                        stroke="#10b981" 
                        fill="#10b981" 
                        fillOpacity={0.2} 
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

            </div>

          </div>

          {/* Bottom Table: Exact Projection Table breakdown */}
          <div className="bg-white dark:bg-zinc-900 border border-slate-100 dark:border-zinc-800 rounded-2xl shadow-sm overflow-hidden">
            <div className="p-4 border-b border-slate-50 dark:border-zinc-800/60 flex justify-between items-center bg-slate-50/50 dark:bg-zinc-950/20">
              <div>
                <h3 className="font-semibold text-slate-900 dark:text-zinc-100 font-display text-xs">Yearly Portfolio Ledger Breakdown</h3>
                <p className="text-[10px] text-slate-400 font-mono">Detailed compound growth ledger including taxes and inflation adjustments</p>
              </div>
              <span className="text-[10px] font-mono font-bold text-slate-400 italic">6% p.a. Inflation model adjusted</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50/50 dark:bg-zinc-950/30 border-b border-slate-100 dark:border-zinc-800 font-mono text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    <th className="p-4">Year</th>
                    <th className="p-4 text-right">Beginning Capital</th>
                    <th className="p-4 text-right">SIP contributions</th>
                    <th className="p-4 text-right">Compound Gains</th>
                    <th className="p-4 text-right">Accumulated Wealth</th>
                    {forecastApplyTax && <th className="p-4 text-right">Est. Tax (LTCG)</th>}
                    {forecastApplyTax && <th className="p-4 text-right font-bold text-indigo-500">Net Portfolio Value</th>}
                    <th className="p-4 text-right text-indigo-500">Value (Adjusted for Inflation)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50 dark:divide-zinc-800">
                  {forecastData.yearlyData.map((row) => (
                    <tr key={row.year} className="hover:bg-slate-50/50 dark:hover:bg-zinc-800/20 transition-all font-mono font-medium">
                      <td className="p-4 text-slate-800 dark:text-zinc-200 font-extrabold">{row.year === 0 ? 'Now' : `Year ${row.year}`}</td>
                      <td className="p-4 text-right text-slate-600 dark:text-zinc-400">{formatCurrency(row.beginningValue)}</td>
                      <td className="p-4 text-right text-emerald-500">
                        {row.contributions > 0 ? `+${formatCurrency(row.contributions)}` : '—'}
                      </td>
                      <td className="p-4 text-right text-emerald-500">
                        {row.gains > 0 ? `+${formatCurrency(row.gains)}` : '—'}
                      </td>
                      <td className="p-4 text-right text-slate-900 dark:text-zinc-100 font-bold">{formatCurrency(row.endingValue)}</td>
                      {forecastApplyTax && (
                        <td className="p-4 text-right text-rose-500 font-semibold">
                          {row.taxEstimate > 0 ? `-${formatCurrency(row.taxEstimate)}` : '—'}
                        </td>
                      )}
                      {forecastApplyTax && (
                        <td className="p-4 text-right text-slate-900 dark:text-zinc-100 font-extrabold bg-indigo-50/10 dark:bg-indigo-950/10">
                          {formatCurrency(row.netValue)}
                        </td>
                      )}
                      <td className="p-4 text-right text-indigo-600 dark:text-indigo-400 font-extrabold bg-indigo-50/30 dark:bg-indigo-950/20">
                        {formatCurrency(row.inflationAdjustedEndingValue)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

        </div>
      ) : (

        /* PORTFOLIO HOLDINGS LIST */
        <div className="space-y-4">
          
          {/* Filters panel */}
          <div className="flex items-center gap-3 bg-slate-50/50 dark:bg-zinc-900/40 p-3 rounded-xl border border-slate-100 dark:border-zinc-800">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-2.5 text-slate-400" size={14} />
              <input
                type="text"
                placeholder="Search holdings, mutual funds, gold..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-xs focus:outline-none text-slate-800 dark:text-zinc-200"
              />
            </div>
            
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="px-2.5 py-1.5 border rounded-xl bg-white dark:bg-zinc-900 border-slate-200 dark:border-zinc-800 text-xs text-slate-700 dark:text-zinc-300 focus:outline-none"
            >
              <option value="All">All Asset Types</option>
              <option value="Stock">Stocks</option>
              <option value="Mutual Fund">Mutual Funds</option>
              <option value="ETF">ETFs</option>
              <option value="Gold">Gold</option>
              <option value="Bonds">Bonds</option>
              <option value="Crypto">Crypto</option>
            </select>
          </div>

          {/* Holdings Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4" id="holdings-grid">
            {filteredInvestments.length === 0 ? (
              <div className="col-span-full p-8 text-center bg-white dark:bg-zinc-900 border rounded-2xl text-slate-400 dark:text-zinc-500">
                No holdings match the search filter.
              </div>
            ) : (
              filteredInvestments.map((inv) => {
                const totalCost = inv.quantity * inv.averagePrice;
                const totalCurrent = inv.quantity * inv.currentPrice;
                const pnl = totalCurrent - totalCost;
                const returnPct = totalCost > 0 ? (pnl / totalCost) * 100 : 0;
                
                return (
                  <div
                    key={inv.id}
                    className={`p-5 bg-white dark:bg-zinc-900 border border-slate-100 dark:border-zinc-800 rounded-2xl shadow-sm flex flex-col justify-between group relative overflow-hidden hover:shadow-md transition-all ${inv.status === InvestmentStatus.Sold ? 'opacity-60' : ''}`}
                  >
                    <div>
                      {/* Badge / Type */}
                      <div className="flex justify-between items-start gap-2 mb-2">
                        <span className="px-2 py-0.5 rounded font-mono text-[10px] font-semibold bg-slate-100 text-slate-600 dark:bg-zinc-800 dark:text-zinc-400">
                          {inv.assetType}
                        </span>
                        <div className="flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button
                            onClick={() => { setEditingInv(inv); setShowEditModal(true); }}
                            className="p-1 text-slate-400 hover:text-indigo-600 rounded"
                          >
                            <Edit2 size={12} />
                          </button>
                          <button
                            onClick={() => onDeleteInvestment(inv.id)}
                            className="p-1 text-slate-400 hover:text-rose-500 rounded"
                          >
                            <Trash size={12} />
                          </button>
                        </div>
                      </div>

                      <h4 className="font-bold text-slate-900 dark:text-zinc-50 font-display text-sm truncate" title={inv.assetName}>
                        {inv.assetName}
                      </h4>
                      <span className="text-[10px] text-slate-400 dark:text-zinc-500 font-mono">Broker: {inv.broker} • SIP: {inv.isSIP ? `Yes (₹${inv.monthlyInvestment}/m)` : 'No'}</span>
                      
                      {/* Metric lines */}
                      <div className="grid grid-cols-2 gap-3 border-t border-slate-50 dark:border-zinc-800/80 pt-3 mt-3 text-xs">
                        <div>
                          <span className="text-slate-400 block text-[10px]">Avg Buying Price</span>
                          <span className="font-mono font-semibold text-slate-800 dark:text-zinc-200">{formatCurrency(inv.averagePrice)}</span>
                        </div>
                        <div>
                          <span className="text-slate-400 block text-[10px]">Current Price</span>
                          <span className="font-mono font-semibold text-slate-800 dark:text-zinc-200">{formatCurrency(inv.currentPrice)}</span>
                        </div>
                        <div>
                          <span className="text-slate-400 block text-[10px]">Total Invested</span>
                          <span className="font-mono font-semibold text-slate-800 dark:text-zinc-200">{formatCurrency(totalCost)}</span>
                        </div>
                        <div>
                          <span className="text-slate-400 block text-[10px]">Current Value</span>
                          <span className="font-mono font-bold text-slate-900 dark:text-zinc-100">{formatCurrency(totalCurrent)}</span>
                        </div>
                      </div>
                    </div>

                    {/* Return block */}
                    <div className="border-t border-slate-50 dark:border-zinc-800/80 pt-3.5 mt-3.5 flex justify-between items-center text-xs">
                      <div>
                        <span className="text-[10px] text-slate-400 font-mono block">Absolute Return</span>
                        <span className={`font-mono font-bold ${getPLColor(pnl)}`}>
                          {pnl >= 0 ? '+' : ''}{formatCurrency(pnl)}
                        </span>
                      </div>
                      <span className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold ${pnl >= 0 ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/20' : 'bg-rose-50 text-rose-500'}`}>
                        {pnl >= 0 ? '▲' : '▼'} {returnPct.toFixed(1)}%
                      </span>
                    </div>

                    <div className="absolute bottom-0 left-0 right-0 h-1 bg-indigo-600 transform scale-x-0 group-hover:scale-x-100 transition-transform duration-200" />
                  </div>
                );
              })
            )}
          </div>
        </div>

      )}

      {/* RECORD INVESTMENT MODAL */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setShowAddModal(false)} />
          <div className="relative bg-white dark:bg-zinc-900 rounded-2xl shadow-xl w-full max-w-lg border border-slate-200 dark:border-zinc-800 animate-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-slate-100 dark:border-zinc-800 flex justify-between items-center">
              <h3 className="text-sm font-bold text-slate-900 dark:text-zinc-50 uppercase tracking-wider font-mono">Record Portfolio Asset</h3>
              <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-slate-600"><X size={16} /></button>
            </div>
            
            <form onSubmit={handleCreateSubmit} className="p-6 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-500 font-semibold mb-1">Asset Category</label>
                  <select
                    value={newInv.assetType}
                    onChange={(e) => setNewInv({ ...newInv, assetType: e.target.value as AssetType })}
                    className="w-full px-3 py-2 border rounded-xl bg-white dark:bg-zinc-950 dark:border-zinc-800 focus:outline-none"
                  >
                    <option value="Stock">Direct Equity Stock</option>
                    <option value="Mutual Fund">Mutual Fund</option>
                    <option value="ETF">ETF Index Fund</option>
                    <option value="Gold">Sovereign Gold Bond / Physical Gold</option>
                    <option value="Bonds">Corporate/Govt Bonds</option>
                    <option value="Crypto">Cryptocurrency</option>
                    <option value="REIT">REIT Real Estate Fund</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-500 font-semibold mb-1">Broker / Platform</label>
                  <select
                    value={newInv.broker}
                    onChange={(e) => setNewInv({ ...newInv, broker: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl bg-white dark:bg-zinc-950 dark:border-zinc-800 focus:outline-none"
                  >
                    <option value="Zerodha">Zerodha Kite</option>
                    <option value="Groww">Groww</option>
                    <option value="AngelOne">AngelOne</option>
                    <option value="HDFC Securities">HDFC Securities</option>
                    <option value="WazirX">WazirX</option>
                    <option value="CoinDCX">CoinDCX</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-500 font-semibold mb-1">Asset / Scheme Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Reliance Industries, Parag Parikh Flexi Cap"
                  value={newInv.assetName}
                  onChange={(e) => setNewInv({ ...newInv, assetName: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl bg-white dark:bg-zinc-950 dark:border-zinc-800 focus:outline-none font-bold"
                />
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-slate-500 font-semibold mb-1">Total Quantity</label>
                  <input
                    type="number"
                    step="any"
                    min="0.0001"
                    required
                    value={newInv.quantity}
                    onChange={(e) => setNewInv({ ...newInv, quantity: Number(e.target.value) })}
                    className="w-full px-3 py-2 border rounded-xl bg-white dark:bg-zinc-950 dark:border-zinc-800 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 font-semibold mb-1">Avg Buy Price (₹)</label>
                  <input
                    type="number"
                    step="any"
                    min="0.01"
                    required
                    value={newInv.averagePrice || ''}
                    onChange={(e) => setNewInv({ ...newInv, averagePrice: Number(e.target.value) })}
                    className="w-full px-3 py-2 border rounded-xl bg-white dark:bg-zinc-950 dark:border-zinc-800 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 font-semibold mb-1">Current Price (₹)</label>
                  <input
                    type="number"
                    step="any"
                    value={newInv.currentPrice || ''}
                    onChange={(e) => setNewInv({ ...newInv, currentPrice: Number(e.target.value) })}
                    placeholder="Same as Buy price"
                    className="w-full px-3 py-2 border rounded-xl bg-white dark:bg-zinc-950 dark:border-zinc-800 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 border-t border-slate-100 dark:border-zinc-850 pt-4">
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="isSIPCheck"
                    checked={newInv.isSIP}
                    onChange={(e) => setNewInv({ ...newInv, isSIP: e.target.checked })}
                    className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  <label htmlFor="isSIPCheck" className="text-slate-700 dark:text-zinc-300 font-semibold cursor-pointer">Active Monthly SIP</label>
                </div>
                {newInv.isSIP && (
                  <div>
                    <label className="block text-slate-500 font-semibold mb-1">Monthly SIP Amount (₹)</label>
                    <input
                      type="number"
                      value={newInv.monthlyInvestment}
                      onChange={(e) => setNewInv({ ...newInv, monthlyInvestment: Number(e.target.value) })}
                      className="w-full px-3 py-2 border rounded-xl bg-white dark:bg-zinc-950 dark:border-zinc-800 focus:outline-none"
                    />
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-500 font-semibold mb-1">Sovereign Dividends/Interest</label>
                  <input
                    type="number"
                    value={newInv.dividend}
                    onChange={(e) => setNewInv({ ...newInv, dividend: Number(e.target.value) })}
                    className="w-full px-3 py-2 border rounded-xl bg-white dark:bg-zinc-950 dark:border-zinc-800 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 font-semibold mb-1">Holding Target (Years)</label>
                  <input
                    type="number"
                    min="1"
                    value={newInv.targetHoldingYears}
                    onChange={(e) => setNewInv({ ...newInv, targetHoldingYears: Number(e.target.value) })}
                    className="w-full px-3 py-2 border rounded-xl bg-white dark:bg-zinc-950 dark:border-zinc-800 focus:outline-none font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-500 font-semibold mb-1">Investment Thesis Notes</label>
                <textarea
                  placeholder="Record why you bought this asset. Core fundamentals, targets, triggers..."
                  value={newInv.notes}
                  onChange={(e) => setNewInv({ ...newInv, notes: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl bg-white dark:bg-zinc-950 dark:border-zinc-800 h-16 focus:outline-none"
                />
              </div>

              <div className="pt-4 flex gap-3 border-t border-slate-100 dark:border-zinc-850">
                <button type="button" onClick={() => setShowAddModal(false)} className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-zinc-850 rounded-xl text-xs font-bold text-slate-700 dark:text-zinc-300">Cancel</button>
                <button type="submit" className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-sm">Save Holdings Log</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT INVESTMENT MODAL */}
      {showEditModal && editingInv && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setShowEditModal(false)} />
          <div className="relative bg-white dark:bg-zinc-900 rounded-2xl shadow-xl w-full max-w-lg border border-slate-200 dark:border-zinc-800 animate-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-slate-100 dark:border-zinc-800 flex justify-between items-center">
              <h3 className="text-sm font-bold text-slate-900 dark:text-zinc-50 uppercase tracking-wider font-mono">Edit Holding Details</h3>
              <button onClick={() => setShowEditModal(false)} className="text-slate-400 hover:text-slate-600"><X size={16} /></button>
            </div>
            
            <form onSubmit={handleEditSubmit} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block text-slate-500 font-semibold mb-1">Asset Name</label>
                <input
                  type="text"
                  required
                  value={editingInv.assetName}
                  onChange={(e) => setEditingInv({ ...editingInv, assetName: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl bg-white dark:bg-zinc-950 dark:border-zinc-800 focus:outline-none font-bold"
                />
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-slate-500 font-semibold mb-1">Holding Qty</label>
                  <input
                    type="number"
                    step="any"
                    required
                    value={editingInv.quantity}
                    onChange={(e) => setEditingInv({ ...editingInv, quantity: Number(e.target.value) })}
                    className="w-full px-3 py-2 border rounded-xl bg-white dark:bg-zinc-950 dark:border-zinc-800 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 font-semibold mb-1">Avg Buying Price (₹)</label>
                  <input
                    type="number"
                    step="any"
                    required
                    value={editingInv.averagePrice}
                    onChange={(e) => setEditingInv({ ...editingInv, averagePrice: Number(e.target.value) })}
                    className="w-full px-3 py-2 border rounded-xl bg-white dark:bg-zinc-950 dark:border-zinc-800 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 font-semibold mb-1">Current Price (₹)</label>
                  <input
                    type="number"
                    step="any"
                    required
                    value={editingInv.currentPrice}
                    onChange={(e) => setEditingInv({ ...editingInv, currentPrice: Number(e.target.value) })}
                    className="w-full px-3 py-2 border rounded-xl bg-white dark:bg-zinc-950 dark:border-zinc-800 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="flex items-center gap-2 pt-6">
                  <input
                    type="checkbox"
                    id="isSIPCheckEdit"
                    checked={editingInv.isSIP}
                    onChange={(e) => setEditingInv({ ...editingInv, isSIP: e.target.checked })}
                    className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  <label htmlFor="isSIPCheckEdit" className="text-slate-700 dark:text-zinc-300 font-semibold cursor-pointer">Active Monthly SIP</label>
                </div>
                {editingInv.isSIP && (
                  <div>
                    <label className="block text-slate-500 font-semibold mb-1">Monthly SIP Amount (₹)</label>
                    <input
                      type="number"
                      value={editingInv.monthlyInvestment}
                      onChange={(e) => setEditingInv({ ...editingInv, monthlyInvestment: Number(e.target.value) })}
                      className="w-full px-3 py-2 border rounded-xl bg-white dark:bg-zinc-950 dark:border-zinc-800 focus:outline-none"
                    />
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-500 font-semibold mb-1">Dividends Earned (₹)</label>
                  <input
                    type="number"
                    value={editingInv.dividend}
                    onChange={(e) => setEditingInv({ ...editingInv, dividend: Number(e.target.value) })}
                    className="w-full px-3 py-2 border rounded-xl bg-white dark:bg-zinc-950 dark:border-zinc-800 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 font-semibold mb-1">Status</label>
                  <select
                    value={editingInv.status}
                    onChange={(e) => setEditingInv({ ...editingInv, status: e.target.value as InvestmentStatus })}
                    className="w-full px-3 py-2 border rounded-xl bg-white dark:bg-zinc-950 dark:border-zinc-800 focus:outline-none"
                  >
                    <option value="Active">Active Holding</option>
                    <option value="Sold">Sold / Liquidated</option>
                  </select>
                </div>
              </div>

              <div className="pt-4 flex gap-3 border-t border-slate-100 dark:border-zinc-850">
                <button type="button" onClick={() => setShowEditModal(false)} className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-zinc-850 rounded-xl text-xs font-bold text-slate-700 dark:text-zinc-300">Cancel</button>
                <button type="submit" className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-sm">Save Changes</button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
