/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo } from 'react';
import {
  Plus,
  Trash,
  Edit2,
  X,
  Target,
  Clock,
  Compass,
  Briefcase,
  Shield,
  Heart,
  Calendar,
  DollarSign,
  Check,
  ChevronRight,
  TrendingUp,
  AlertCircle,
  FileText
} from 'lucide-react';
import { Goal, GoalCategory, GoalStatus, GoalContribution } from '../types';

interface GoalsProps {
  goals: Goal[];
  onAddGoal: (g: Omit<Goal, 'id' | 'contributions'>) => void;
  onEditGoal: (g: Goal) => void;
  onDeleteGoal: (id: string) => void;
  onAddContribution: (goalId: string, amount: number, notes?: string) => void;
}

export default function Goals({
  goals,
  onAddGoal,
  onEditGoal,
  onDeleteGoal,
  onAddContribution
}: GoalsProps) {
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);

  const [selectedGoalDetails, setSelectedGoalDetails] = useState<Goal | null>(null);
  
  // Add contribution form state
  const [showAddMoneyModal, setShowAddMoneyModal] = useState(false);
  const [contributionGoalId, setContributionGoalId] = useState<string>('');
  const [contributionAmount, setContributionAmount] = useState<number>(0);
  const [contributionNotes, setContributionNotes] = useState<string>('');

  // New goal form state
  const [newGoal, setNewGoal] = useState({
    name: '',
    category: GoalCategory.EmergencyFund,
    targetAmount: 100000,
    currentAmount: 0,
    monthlyContribution: 5000,
    deadline: new Date(new Date().setFullYear(new Date().getFullYear() + 2)).toISOString().split('T')[0],
    priority: 'Medium' as 'Low' | 'Medium' | 'High',
    color: 'indigo',
    icon: 'Shield',
    notes: '',
    status: GoalStatus.Active
  });

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(val);
  };

  const getCategoryEmoji = (cat: GoalCategory) => {
    switch (cat) {
      case GoalCategory.EmergencyFund: return '🛡️';
      case GoalCategory.Vacation: return '✈️';
      case GoalCategory.Car: return '🚗';
      case GoalCategory.House: return '🏠';
      case GoalCategory.Education: return '🎓';
      case GoalCategory.Wedding: return '💍';
      case GoalCategory.Retirement: return '🧘';
      default: return '🎯';
    }
  };

  const getColorClasses = (color: string) => {
    switch (color) {
      case 'emerald': return { bg: 'bg-emerald-500', text: 'text-emerald-500', border: 'border-emerald-500/20', fill: '#10b981' };
      case 'amber': return { bg: 'bg-amber-500', text: 'text-amber-500', border: 'border-amber-500/20', fill: '#f59e0b' };
      case 'rose': return { bg: 'bg-rose-500', text: 'text-rose-500', border: 'border-rose-500/20', fill: '#f43f5e' };
      case 'purple': return { bg: 'bg-purple-500', text: 'text-purple-500', border: 'border-purple-500/20', fill: '#a855f7' };
      case 'indigo':
      default:
        return { bg: 'bg-indigo-500', text: 'text-indigo-500', border: 'border-indigo-500/20', fill: '#4f46e5' };
    }
  };

  // Create Goal
  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGoal.name || newGoal.targetAmount <= 0) return;
    onAddGoal({
      ...newGoal,
      currentAmount: Number(newGoal.currentAmount),
      targetAmount: Number(newGoal.targetAmount),
      monthlyContribution: Number(newGoal.monthlyContribution)
    });
    setShowAddModal(false);
    setNewGoal({
      name: '',
      category: GoalCategory.EmergencyFund,
      targetAmount: 100000,
      currentAmount: 0,
      monthlyContribution: 5000,
      deadline: new Date(new Date().setFullYear(new Date().getFullYear() + 2)).toISOString().split('T')[0],
      priority: 'Medium',
      color: 'indigo',
      icon: 'Shield',
      notes: '',
      status: GoalStatus.Active
    });
  };

  // Edit Goal
  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingGoal) return;
    onEditGoal({
      ...editingGoal,
      targetAmount: Number(editingGoal.targetAmount),
      currentAmount: Number(editingGoal.currentAmount),
      monthlyContribution: Number(editingGoal.monthlyContribution)
    });
    setShowEditModal(false);
  };

  // Contribution submission
  const handleAddContributionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (contributionAmount <= 0 || !contributionGoalId) return;
    onAddContribution(contributionGoalId, contributionAmount, contributionNotes);
    
    // Update active details view if drawer is open for this goal
    if (selectedGoalDetails && selectedGoalDetails.id === contributionGoalId) {
      setSelectedGoalDetails({
        ...selectedGoalDetails,
        currentAmount: selectedGoalDetails.currentAmount + contributionAmount,
        contributions: [
          {
            id: Math.random().toString(),
            date: new Date().toISOString().split('T')[0],
            amount: contributionAmount,
            notes: contributionNotes
          },
          ...selectedGoalDetails.contributions
        ]
      });
    }

    setShowAddMoneyModal(false);
    setContributionAmount(0);
    setContributionNotes('');
  };

  return (
    <div className="space-y-6" id="goals-tab-view">
      
      {/* Header bar */}
      <div className="flex justify-between items-center bg-white dark:bg-zinc-900 border border-slate-100 dark:border-zinc-800 p-4 rounded-2xl shadow-sm">
        <div>
          <h3 className="font-semibold text-slate-900 dark:text-zinc-50 font-display text-sm">Target Milestones</h3>
          <p className="text-xs text-slate-400">Achieve lifestyle assets through disciplined monthly savings</p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 rounded-xl text-xs font-bold text-white shadow-sm tracking-tight transition-all active:scale-95"
        >
          <Plus size={14} /> Add New Goal Target
        </button>
      </div>

      {/* Goal Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" id="goals-card-grid">
        {goals.map((goal) => {
          const pct = Math.min(Math.round((goal.currentAmount / goal.targetAmount) * 100), 100);
          const colors = getColorClasses(goal.color);
          const remaining = Math.max(goal.targetAmount - goal.currentAmount, 0);
          
          // Calculate months left
          const deadlineDate = new Date(goal.deadline);
          const today = new Date();
          const monthsLeft = Math.max(
            (deadlineDate.getFullYear() - today.getFullYear()) * 12 + (deadlineDate.getMonth() - today.getMonth()),
            1
          );

          const requiredSavings = monthsLeft > 0 ? Math.round(remaining / monthsLeft) : 0;

          return (
            <div
              key={goal.id}
              className={`p-5 bg-white dark:bg-zinc-900 border border-slate-100 dark:border-zinc-800 rounded-2xl shadow-sm flex flex-col justify-between group relative overflow-hidden hover:shadow-md transition-all ${goal.status === GoalStatus.Paused ? 'opacity-60' : ''}`}
              onClick={() => setSelectedGoalDetails(goal)}
            >
              
              <div>
                {/* Header info */}
                <div className="flex justify-between items-start mb-3">
                  <div className="flex items-center gap-2">
                    <span className="text-2xl">{getCategoryEmoji(goal.category)}</span>
                    <div>
                      <h4 className="font-bold text-slate-900 dark:text-zinc-50 font-display text-sm truncate max-w-[150px]">{goal.name}</h4>
                      <span className="text-[9px] font-mono font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500">{goal.priority} Priority</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity" onClick={e => e.stopPropagation()}>
                    <button
                      onClick={() => { setEditingGoal(goal); setShowEditModal(true); }}
                      className="p-1 text-slate-400 hover:text-indigo-600 rounded"
                    >
                      <Edit2 size={12} />
                    </button>
                    <button
                      onClick={() => onDeleteGoal(goal.id)}
                      className="p-1 text-slate-400 hover:text-rose-500 rounded"
                    >
                      <Trash size={12} />
                    </button>
                  </div>
                </div>

                {/* Progress Circle & Metrics split */}
                <div className="flex items-center gap-4 py-2">
                  {/* Custom SVG Ring */}
                  <div className="relative w-16 h-16 shrink-0 flex items-center justify-center">
                    <svg className="w-full h-full transform -rotate-90">
                      <circle cx="32" cy="32" r="26" className="stroke-slate-100 dark:stroke-zinc-800" strokeWidth="4" fill="transparent" />
                      <circle
                        cx="32"
                        cy="32"
                        r="26"
                        className="transition-all duration-500"
                        stroke={colors.fill}
                        strokeWidth="4.5"
                        fill="transparent"
                        strokeDasharray={163.36}
                        strokeDashoffset={163.36 - (163.36 * pct) / 100}
                        strokeLinecap="round"
                      />
                    </svg>
                    <span className="absolute font-mono text-xs font-bold text-slate-800 dark:text-zinc-200">{pct}%</span>
                  </div>

                  {/* Core metric details */}
                  <div className="flex-1 text-xs space-y-1">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Target</span>
                      <span className="font-bold text-slate-800 dark:text-zinc-200">{formatCurrency(goal.targetAmount)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Accumulated</span>
                      <span className="font-bold text-indigo-600 dark:text-indigo-400">{formatCurrency(goal.currentAmount)}</span>
                    </div>
                    <div className="flex justify-between font-mono text-[10px] text-slate-400">
                      <span>Remaining</span>
                      <span>{formatCurrency(remaining)}</span>
                    </div>
                  </div>
                </div>

                {/* Deadline & Months left tags */}
                <div className="grid grid-cols-2 gap-2 mt-4 text-[10px] font-mono border-t border-slate-50 dark:border-zinc-800/80 pt-3">
                  <div className="p-1.5 rounded-lg bg-slate-50 dark:bg-zinc-900/60 flex flex-col">
                    <span className="text-slate-400 font-bold uppercase text-[8px]">Months Left</span>
                    <span className="font-semibold text-slate-800 dark:text-zinc-300">{monthsLeft} Months</span>
                  </div>
                  <div className="p-1.5 rounded-lg bg-slate-50 dark:bg-zinc-900/60 flex flex-col">
                    <span className="text-slate-400 font-bold uppercase text-[8px]">Target Savings</span>
                    <span className="font-semibold text-slate-800 dark:text-zinc-300">{formatCurrency(requiredSavings)}/m</span>
                  </div>
                </div>

              </div>

              {/* Drawer details CTA */}
              <div className="flex items-center justify-between mt-4 pt-3 border-t border-slate-50 dark:border-zinc-800/80">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedGoalDetails(goal);
                  }}
                  className="text-[11px] font-semibold text-slate-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors flex items-center gap-1"
                >
                  <FileText size={12} /> Contributions History
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setContributionGoalId(goal.id);
                    setShowAddMoneyModal(true);
                  }}
                  className="px-2.5 py-1.5 rounded-lg text-[10px] font-bold text-white bg-indigo-600 hover:bg-indigo-700 tracking-tight shadow-sm shrink-0 transition-all active:scale-95 flex items-center gap-1"
                >
                  💵 Top up savings
                </button>
              </div>

              <div className={`absolute left-0 bottom-0 top-0 w-1 ${colors.bg}`} />
            </div>
          );
        })}
      </div>

      {/* DETAIL SIDE DRAWER TIMELINE */}
      {selectedGoalDetails && (
        <div className="fixed inset-0 z-50 overflow-hidden" id="goal-drawer-backdrop">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setSelectedGoalDetails(null)} />
          <div className="absolute inset-y-0 right-0 max-w-full pl-10 flex">
            <div className="w-screen max-w-md bg-white dark:bg-zinc-950 border-l border-slate-200 dark:border-zinc-800 shadow-2xl flex flex-col animate-in slide-in-from-right duration-300">
              
              {/* Drawer Header */}
              <div className="px-6 py-5 border-b border-slate-100 dark:border-zinc-800 flex items-center justify-between bg-slate-50/50 dark:bg-zinc-900/20">
                <div className="flex items-center gap-2">
                  <span className="text-xl">{getCategoryEmoji(selectedGoalDetails.category)}</span>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-zinc-50 uppercase tracking-wider font-mono">
                      Goal: {selectedGoalDetails.name}
                    </h3>
                  </div>
                </div>
                <button onClick={() => setSelectedGoalDetails(null)} className="p-1.5 rounded-lg border hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-400">
                  <X size={15} />
                </button>
              </div>

              {/* Drawer Content */}
              <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
                
                {/* Metric overview */}
                <div className="p-4 rounded-xl border border-slate-100 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-900/40 space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-semibold text-slate-400">Accumulated</span>
                    <span className="text-xs font-semibold text-slate-400">Target</span>
                  </div>
                  <div className="flex justify-between items-baseline">
                    <h4 className="text-2xl font-bold text-indigo-600 dark:text-indigo-400">{formatCurrency(selectedGoalDetails.currentAmount)}</h4>
                    <span className="text-base text-slate-400 font-bold">/ {formatCurrency(selectedGoalDetails.targetAmount)}</span>
                  </div>
                  <div className="w-full bg-slate-200 dark:bg-zinc-800 h-2 rounded-full overflow-hidden">
                    <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${Math.min((selectedGoalDetails.currentAmount / selectedGoalDetails.targetAmount)*100, 100)}%` }} />
                  </div>
                </div>

                {/* Notes Block */}
                {selectedGoalDetails.notes && (
                  <div className="space-y-1.5 text-xs border-b border-slate-50 dark:border-zinc-800/85 pb-4">
                    <span className="text-[10px] font-bold text-slate-400 uppercase font-mono block">Goal Thesis / Target Notes</span>
                    <p className="text-slate-600 dark:text-zinc-300 leading-relaxed italic bg-amber-50/20 p-3 rounded-xl border border-amber-100/10">
                      "{selectedGoalDetails.notes}"
                    </p>
                  </div>
                )}

                {/* Contributions Timeline list */}
                <div className="space-y-4">
                  <h4 className="font-bold text-slate-900 dark:text-zinc-50 text-xs uppercase tracking-wider font-mono">Contributions Log</h4>
                  
                  <div className="relative border-l border-slate-100 dark:border-zinc-800 pl-4 space-y-4 ml-2">
                    {selectedGoalDetails.contributions.length === 0 ? (
                      <div className="text-xs text-slate-400 italic">No savings top-up records logged yet.</div>
                    ) : (
                      selectedGoalDetails.contributions.map((con) => (
                        <div key={con.id} className="relative text-xs">
                          {/* Circle on line */}
                          <div className="absolute -left-[21px] top-1.5 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-white dark:border-zinc-950" />
                          <div className="flex justify-between items-start">
                            <div>
                              <span className="font-bold text-slate-800 dark:text-zinc-200">+{formatCurrency(con.amount)}</span>
                              {con.notes && <p className="text-[10px] text-slate-500 mt-0.5">{con.notes}</p>}
                            </div>
                            <span className="text-[9px] font-mono text-slate-400 dark:text-zinc-500">{con.date}</span>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

              </div>

              {/* Drawer Footer actions */}
              <div className="px-6 py-4 border-t border-slate-100 dark:border-zinc-800 bg-slate-50/50 dark:bg-zinc-900/20 flex gap-3">
                <button
                  onClick={() => {
                    setContributionGoalId(selectedGoalDetails.id);
                    setShowAddMoneyModal(true);
                  }}
                  className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-700 rounded-xl text-xs font-bold text-white shadow-sm transition-colors"
                >
                  💵 Top up goal money
                </button>
              </div>

            </div>
          </div>
        </div>
      )}

      {/* TOP-UP SAVINGS MONEY MODAL */}
      {showAddMoneyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setShowAddMoneyModal(false)} />
          <div className="relative bg-white dark:bg-zinc-900 rounded-2xl shadow-xl w-full max-w-sm border border-slate-200 dark:border-zinc-800 animate-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-slate-100 dark:border-zinc-800 flex justify-between items-center">
              <h3 className="text-sm font-bold text-slate-900 dark:text-zinc-50 uppercase tracking-wider font-mono">Record Savings Top up</h3>
              <button onClick={() => setShowAddMoneyModal(false)} className="text-slate-400 hover:text-slate-600"><X size={16} /></button>
            </div>
            
            <form onSubmit={handleAddContributionSubmit} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block text-slate-500 font-semibold mb-1">Top up Amount (₹)</label>
                <input
                  type="number"
                  min="1"
                  required
                  placeholder="e.g. 15000"
                  value={contributionAmount || ''}
                  onChange={(e) => setContributionAmount(Number(e.target.value))}
                  className="w-full px-3 py-2 border rounded-xl bg-white dark:bg-zinc-950 dark:border-zinc-800 focus:outline-none font-bold text-base"
                />
              </div>

              <div>
                <label className="block text-slate-500 font-semibold mb-1">Notes / Description</label>
                <input
                  type="text"
                  placeholder="e.g. Monthly salary transfer, Bonus top-up"
                  value={contributionNotes}
                  onChange={(e) => setContributionNotes(e.target.value)}
                  className="w-full px-3 py-2 border rounded-xl bg-white dark:bg-zinc-950 dark:border-zinc-800 focus:outline-none"
                />
              </div>

              <div className="pt-4 flex gap-3 border-t border-slate-100 dark:border-zinc-850">
                <button type="button" onClick={() => setShowAddMoneyModal(false)} className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-zinc-850 rounded-xl text-xs font-bold text-slate-700 dark:text-zinc-300">Cancel</button>
                <button type="submit" className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-sm">Confirm Topup</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CREATE GOAL MODAL */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setShowAddModal(false)} />
          <div className="relative bg-white dark:bg-zinc-900 rounded-2xl shadow-xl w-full max-w-md border border-slate-200 dark:border-zinc-800 animate-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-slate-100 dark:border-zinc-800 flex justify-between items-center">
              <h3 className="text-sm font-bold text-slate-900 dark:text-zinc-50 uppercase tracking-wider font-mono">Set financial target</h3>
              <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-slate-600"><X size={16} /></button>
            </div>
            
            <form onSubmit={handleCreateSubmit} className="p-6 space-y-4 text-xs font-sans">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-500 font-semibold mb-1">Category</label>
                  <select
                    value={newGoal.category}
                    onChange={(e) => setNewGoal({ ...newGoal, category: e.target.value as GoalCategory })}
                    className="w-full px-3 py-2 border rounded-xl bg-white dark:bg-zinc-950 dark:border-zinc-800 focus:outline-none"
                  >
                    <option value="Emergency Fund">Emergency Fund</option>
                    <option value="Vacation">Vacation</option>
                    <option value="Car">Car</option>
                    <option value="House">House</option>
                    <option value="Education">Education</option>
                    <option value="Wedding">Wedding</option>
                    <option value="Retirement">Retirement</option>
                    <option value="Custom">Custom Target</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-500 font-semibold mb-1">Priority</label>
                  <select
                    value={newGoal.priority}
                    onChange={(e) => setNewGoal({ ...newGoal, priority: e.target.value as 'Low' | 'Medium' | 'High' })}
                    className="w-full px-3 py-2 border rounded-xl bg-white dark:bg-zinc-950 dark:border-zinc-800 focus:outline-none"
                  >
                    <option value="High">High Priority</option>
                    <option value="Medium">Medium Priority</option>
                    <option value="Low">Low Priority</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-500 font-semibold mb-1">Goal / Milestone Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Buy Mahindra Thar, Ladakh Trip"
                  value={newGoal.name}
                  onChange={(e) => setNewGoal({ ...newGoal, name: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl bg-white dark:bg-zinc-950 dark:border-zinc-800 focus:outline-none font-bold"
                />
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-slate-500 font-semibold mb-1">Target (₹)</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={newGoal.targetAmount || ''}
                    onChange={(e) => setNewGoal({ ...newGoal, targetAmount: Number(e.target.value) })}
                    className="w-full px-3 py-2 border rounded-xl bg-white dark:bg-zinc-950 dark:border-zinc-800 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 font-semibold mb-1">Starting (₹)</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={newGoal.currentAmount || 0}
                    onChange={(e) => setNewGoal({ ...newGoal, currentAmount: Number(e.target.value) })}
                    className="w-full px-3 py-2 border rounded-xl bg-white dark:bg-zinc-950 dark:border-zinc-800 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 font-semibold mb-1">Monthly (₹)</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={newGoal.monthlyContribution || ''}
                    onChange={(e) => setNewGoal({ ...newGoal, monthlyContribution: Number(e.target.value) })}
                    className="w-full px-3 py-2 border rounded-xl bg-white dark:bg-zinc-950 dark:border-zinc-800 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-500 font-semibold mb-1">Deadline Date</label>
                  <input
                    type="date"
                    required
                    value={newGoal.deadline}
                    onChange={(e) => setNewGoal({ ...newGoal, deadline: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl bg-white dark:bg-zinc-950 dark:border-zinc-800 focus:outline-none font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 font-semibold mb-1">Color Theme</label>
                  <select
                    value={newGoal.color}
                    onChange={(e) => setNewGoal({ ...newGoal, color: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl bg-white dark:bg-zinc-950 dark:border-zinc-800 focus:outline-none"
                  >
                    <option value="indigo">Indigo Blue</option>
                    <option value="emerald">Emerald Green</option>
                    <option value="amber">Amber Yellow</option>
                    <option value="rose">Rose Red</option>
                    <option value="purple">Purple</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-500 font-semibold mb-1">Goal Notes / Description</label>
                <textarea
                  placeholder="Record why this goal is important and any strategy triggers..."
                  value={newGoal.notes}
                  onChange={(e) => setNewGoal({ ...newGoal, notes: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl bg-white dark:bg-zinc-950 dark:border-zinc-800 h-16 focus:outline-none"
                />
              </div>

              <div className="pt-4 flex gap-3 border-t border-slate-100 dark:border-zinc-850">
                <button type="button" onClick={() => setShowAddModal(false)} className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-zinc-850 rounded-xl text-xs font-bold text-slate-700 dark:text-zinc-300">Cancel</button>
                <button type="submit" className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-sm">Save Goal Target</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT GOAL MODAL */}
      {showEditModal && editingGoal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setShowEditModal(false)} />
          <div className="relative bg-white dark:bg-zinc-900 rounded-2xl shadow-xl w-full max-w-md border border-slate-200 dark:border-zinc-800 animate-in zoom-in-95 duration-200">
            <div className="px-6 py-4 border-b border-slate-100 dark:border-zinc-800 flex justify-between items-center">
              <h3 className="text-sm font-bold text-slate-900 dark:text-zinc-50 uppercase tracking-wider font-mono">Edit Goal details</h3>
              <button onClick={() => setShowEditModal(false)} className="text-slate-400 hover:text-slate-600"><X size={16} /></button>
            </div>
            
            <form onSubmit={handleEditSubmit} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block text-slate-500 font-semibold mb-1">Goal Name</label>
                <input
                  type="text"
                  required
                  value={editingGoal.name}
                  onChange={(e) => setEditingGoal({ ...editingGoal, name: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl bg-white dark:bg-zinc-950 dark:border-zinc-800 focus:outline-none font-bold"
                />
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-slate-500 font-semibold mb-1">Target (₹)</label>
                  <input
                    type="number"
                    required
                    value={editingGoal.targetAmount}
                    onChange={(e) => setEditingGoal({ ...editingGoal, targetAmount: Number(e.target.value) })}
                    className="w-full px-3 py-2 border rounded-xl bg-white dark:bg-zinc-950 dark:border-zinc-800 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 font-semibold mb-1">Current (₹)</label>
                  <input
                    type="number"
                    required
                    value={editingGoal.currentAmount}
                    onChange={(e) => setEditingGoal({ ...editingGoal, currentAmount: Number(e.target.value) })}
                    className="w-full px-3 py-2 border rounded-xl bg-white dark:bg-zinc-950 dark:border-zinc-800 focus:outline-none font-bold"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 font-semibold mb-1">Monthly SIP (₹)</label>
                  <input
                    type="number"
                    required
                    value={editingGoal.monthlyContribution}
                    onChange={(e) => setEditingGoal({ ...editingGoal, monthlyContribution: Number(e.target.value) })}
                    className="w-full px-3 py-2 border rounded-xl bg-white dark:bg-zinc-950 dark:border-zinc-800 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-500 font-semibold mb-1">Deadline Date</label>
                  <input
                    type="date"
                    required
                    value={editingGoal.deadline}
                    onChange={(e) => setEditingGoal({ ...editingGoal, deadline: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl bg-white dark:bg-zinc-950 dark:border-zinc-800 focus:outline-none font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 font-semibold mb-1">Status</label>
                  <select
                    value={editingGoal.status}
                    onChange={(e) => setEditingGoal({ ...editingGoal, status: e.target.value as GoalStatus })}
                    className="w-full px-3 py-2 border rounded-xl bg-white dark:bg-zinc-950 dark:border-zinc-800 focus:outline-none"
                  >
                    <option value="Active">Active Target</option>
                    <option value="Paused">Paused Target</option>
                    <option value="Archived">Archived Target</option>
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
