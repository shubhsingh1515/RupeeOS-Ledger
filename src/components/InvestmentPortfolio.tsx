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
  ChevronRight
} from 'lucide-react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, Legend, PieChart, Pie, Cell } from 'recharts';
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
  const [portfolioTab, setPortfolioTab] = useState<'holdings' | 'analytics'>('holdings');
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('All');
  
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
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 rounded-xl text-xs font-bold text-white shadow-sm tracking-tight transition-all active:scale-95"
        >
          <Plus size={14} /> Record Investment
        </button>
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
