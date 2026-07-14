/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export enum MarketType {
  NSE = 'NSE',
  BSE = 'BSE',
  MCX = 'MCX',
  Crypto = 'Crypto',
  Forex = 'Forex'
}

export enum TradeType {
  Intraday = 'Intraday',
  Swing = 'Swing',
  Positional = 'Positional',
  Scalping = 'Scalping'
}

export enum TradeDirection {
  Buy = 'Buy',
  Sell = 'Sell'
}

export enum TradeStatus {
  Open = 'Open',
  Closed = 'Closed'
}

export interface Trade {
  id: string;
  date: string;
  broker: string;
  market: MarketType;
  instrument: string; // e.g. "RELIANCE", "NIFTY25JANFUT", "BTC-INR"
  type: TradeType;
  direction: TradeDirection;
  quantity: number;
  entryPrice: number;
  exitPrice?: number;
  stopLoss?: number;
  target?: number;
  fees: number;
  riskPercent?: number;
  rewardPercent?: number;
  capitalUsed: number;
  profitAndLoss: number; // calculated automatically but editable
  status: TradeStatus;
  setup: string; // e.g., "VWAP Pullback", "Support/Resistance", "Breakout"
  emotionBefore?: string;
  emotionAfter?: string;
  mistakes?: string;
  lessonsLearned?: string;
  screenshotUrl?: string;
  tags: string[];
  notes: string;
  currentPrice?: number;
}

export enum AssetType {
  Stock = 'Stock',
  MutualFund = 'Mutual Fund',
  ETF = 'ETF',
  Gold = 'Gold',
  Bonds = 'Bonds',
  Crypto = 'Crypto',
  REIT = 'REIT'
}

export enum InvestmentStatus {
  Active = 'Active',
  Sold = 'Sold'
}

export interface Investment {
  id: string;
  assetName: string;
  assetType: AssetType;
  broker: string;
  purchaseDate: string;
  quantity: number;
  averagePrice: number;
  currentPrice: number;
  investedAmount: number;
  currentValue: number;
  profitAndLoss: number;
  dividend: number;
  isSIP: boolean;
  monthlyInvestment: number;
  targetHoldingYears: number;
  notes: string;
  status: InvestmentStatus;
}

export enum GoalCategory {
  EmergencyFund = 'Emergency Fund',
  Vacation = 'Vacation',
  Car = 'Car',
  House = 'House',
  Education = 'Education',
  Wedding = 'Wedding',
  Retirement = 'Retirement',
  Custom = 'Custom'
}

export enum GoalStatus {
  Active = 'Active',
  Paused = 'Paused',
  Archived = 'Archived'
}

export interface GoalContribution {
  id: string;
  date: string;
  amount: number;
  notes?: string;
}

export interface Goal {
  id: string;
  name: string;
  category: GoalCategory;
  targetAmount: number;
  currentAmount: number;
  monthlyContribution: number;
  deadline: string;
  priority: 'Low' | 'Medium' | 'High';
  color: string; // Tailwind color name like "indigo", "emerald", etc.
  icon: string; // Lucide icon name
  notes: string;
  status: GoalStatus;
  contributions: GoalContribution[];
}

export interface FinanceNotification {
  id: string;
  title: string;
  description: string;
  date: string;
  category: 'Alert' | 'Goal' | 'System' | 'Reminder';
  read: boolean;
}

export interface UserSettings {
  currency: string; // Default INR (₹)
  dateFormat: string; // "DD/MM/YYYY", "YYYY-MM-DD", etc.
  theme: 'light' | 'dark';
  notificationsEnabled: boolean;
  backupDate?: string;
}
