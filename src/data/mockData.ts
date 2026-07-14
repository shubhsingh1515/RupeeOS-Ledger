/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  Trade,
  Investment,
  Goal,
  FinanceNotification,
  MarketType,
  TradeType,
  TradeDirection,
  TradeStatus
} from '../types';

export const INITIAL_TRADES: Trade[] = [
  {
    id: 't-1',
    date: '2026-07-01',
    broker: 'INDmoney',
    market: MarketType.NSE,
    instrument: 'RELIANCE',
    type: TradeType.Swing,
    direction: TradeDirection.Buy,
    quantity: 10,
    entryPrice: 2400,
    currentPrice: 2480,
    fees: 15.4,
    capitalUsed: 24000,
    profitAndLoss: 784.6,
    status: TradeStatus.Open,
    setup: 'VWAP Breakout',
    tags: ['Nifty50', 'Bluechip'],
    notes: 'Strong support at 2380. Target 2550.'
  },
  {
    id: 't-2',
    date: '2026-07-03',
    broker: 'INDmoney',
    market: MarketType.NSE,
    instrument: 'TCS',
    type: TradeType.Swing,
    direction: TradeDirection.Buy,
    quantity: 5,
    entryPrice: 3200,
    currentPrice: 3120,
    fees: 18.2,
    capitalUsed: 16000,
    profitAndLoss: -418.2,
    status: TradeStatus.Open,
    setup: 'Support Bounce',
    tags: ['IT', 'Nifty50'],
    notes: 'Accumulating near horizontal support.'
  },
  {
    id: 't-3',
    date: '2026-07-05',
    broker: 'INDmoney',
    market: MarketType.NSE,
    instrument: 'HDFCBANK',
    type: TradeType.Swing,
    direction: TradeDirection.Buy,
    quantity: 15,
    entryPrice: 1600,
    currentPrice: 1580,
    fees: 16.5,
    capitalUsed: 24000,
    profitAndLoss: -316.5,
    status: TradeStatus.Open,
    setup: 'EMA Bounce',
    tags: ['Banking', 'Private'],
    notes: '20 EMA pull-back trade.'
  },
  {
    id: 't-4',
    date: '2026-07-06',
    broker: 'INDmoney',
    market: MarketType.NSE,
    instrument: 'ITC',
    type: TradeType.Swing,
    direction: TradeDirection.Buy,
    quantity: 50,
    entryPrice: 400,
    currentPrice: 412,
    fees: 11.2,
    capitalUsed: 20000,
    profitAndLoss: 588.8,
    status: TradeStatus.Open,
    setup: 'Range Breakout',
    tags: ['FMCG', 'Dividend'],
    notes: 'Breakout above 402 with heavy volumes.'
  },
  {
    id: 't-c1',
    date: '2026-06-10',
    broker: 'INDmoney',
    market: MarketType.NSE,
    instrument: 'INFY',
    type: TradeType.Swing,
    direction: TradeDirection.Buy,
    quantity: 25,
    entryPrice: 1400,
    exitPrice: 1460,
    fees: 15.6,
    capitalUsed: 35000,
    profitAndLoss: 1484.4,
    status: TradeStatus.Closed,
    setup: 'Gap Fill',
    tags: ['IT'],
    notes: 'Closed near resistance level.'
  },
  {
    id: 't-c2',
    date: '2026-06-18',
    broker: 'INDmoney',
    market: MarketType.NSE,
    instrument: 'TATASTEEL',
    type: TradeType.Swing,
    direction: TradeDirection.Buy,
    quantity: 100,
    entryPrice: 150,
    exitPrice: 142,
    fees: 14.8,
    capitalUsed: 15000,
    profitAndLoss: -814.8,
    status: TradeStatus.Closed,
    setup: 'Breakdown',
    tags: ['Metals'],
    notes: 'Stopped out as sector momentum faded.'
  }
];

export const INITIAL_INVESTMENTS: Investment[] = [];
export const INITIAL_GOALS: Goal[] = [];
export const INITIAL_NOTIFICATIONS: FinanceNotification[] = [];
