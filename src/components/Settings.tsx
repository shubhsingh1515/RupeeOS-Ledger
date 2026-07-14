/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  Save,
  Download,
  Upload,
  RefreshCw,
  Bell,
  Globe,
  Sliders,
  CheckCircle,
  FileSpreadsheet
} from 'lucide-react';
import { UserSettings } from '../types';

interface SettingsProps {
  settings: UserSettings;
  setSettings: (s: UserSettings) => void;
  cashBalance: number;
  setCashBalance: (val: number) => void;
  onExportBackup: () => void;
  onImportBackup: (file: File) => void;
  onResetLedger: () => void;
  onSuccessToast: (msg: string) => void;
}

export default function Settings({
  settings,
  setSettings,
  cashBalance,
  setCashBalance,
  onExportBackup,
  onImportBackup,
  onResetLedger,
  onSuccessToast
}: SettingsProps) {
  const [currency, setCurrency] = useState(settings.currency);
  const [dateFormat, setDateFormat] = useState(settings.dateFormat);
  const [notifEnabled, setNotifEnabled] = useState(settings.notificationsEnabled);
  const [localCash, setLocalCash] = useState(cashBalance);

  // Sync internal state when prop changes (e.g. on reset or import)
  React.useEffect(() => {
    setLocalCash(cashBalance);
  }, [cashBalance]);

  const handleSaveGeneral = (e: React.FormEvent) => {
    e.preventDefault();
    setSettings({
      ...settings,
      currency,
      dateFormat,
      notificationsEnabled: notifEnabled
    });
    setCashBalance(Number(localCash));
    onSuccessToast('System parameters saved successfully!');
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onImportBackup(file);
    }
  };

  return (
    <div className="max-w-3xl space-y-6" id="settings-view">
      
      {/* General Settings */}
      <div className="p-6 bg-white dark:bg-zinc-900 border border-slate-100 dark:border-zinc-800 rounded-2xl shadow-sm space-y-4">
        <h3 className="font-semibold text-slate-900 dark:text-zinc-50 font-display flex items-center gap-2 text-sm">
          <Sliders size={16} className="text-indigo-500" /> General System Settings
        </h3>
        <p className="text-xs text-slate-400">Configure core rendering options for calculations and date formats.</p>

        <form onSubmit={handleSaveGeneral} className="space-y-4 text-xs font-sans">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-slate-500 font-semibold mb-1">Base Currency Symbol</label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="w-full px-3 py-2 border rounded-xl bg-white dark:bg-zinc-950 dark:border-zinc-800 focus:outline-none"
              >
                <option value="₹">INR (₹) - Indian Rupee</option>
                <option value="$">USD ($) - US Dollar</option>
                <option value="€">EUR (€) - Euro</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-500 font-semibold mb-1">Date Format Preference</label>
              <select
                value={dateFormat}
                onChange={(e) => setDateFormat(e.target.value)}
                className="w-full px-3 py-2 border rounded-xl bg-white dark:bg-zinc-950 dark:border-zinc-800 focus:outline-none"
              >
                <option value="DD/MM/YYYY">DD/MM/YYYY (e.g. 09/07/2026)</option>
                <option value="YYYY-MM-DD">YYYY-MM-DD (e.g. 2026-07-09)</option>
                <option value="MM/DD/YYYY">MM/DD/YYYY (e.g. 07/09/2026)</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-500 font-semibold mb-1">Contingency Cash Balance</label>
              <input
                type="number"
                value={localCash}
                onChange={(e) => setLocalCash(Number(e.target.value))}
                min="0"
                className="w-full px-3 py-2 border rounded-xl bg-white dark:bg-zinc-950 dark:border-zinc-800 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 py-2">
            <input
              type="checkbox"
              id="notif_toggle"
              checked={notifEnabled}
              onChange={(e) => setNotifEnabled(e.target.checked)}
              className="w-4 h-4 text-indigo-600 border-slate-300 rounded focus:ring-indigo-500"
            />
            <label htmlFor="notif_toggle" className="text-slate-700 dark:text-zinc-300 font-semibold cursor-pointer">
              Enable smart notification alerts (Milestones, Goal warnings, Trade logs)
            </label>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              className="flex items-center gap-1.5 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold shadow-sm"
            >
              <Save size={14} /> Save Parameters
            </button>
          </div>
        </form>
      </div>

      {/* Backup and Restore Ledger */}
      <div className="p-6 bg-white dark:bg-zinc-900 border border-slate-100 dark:border-zinc-800 rounded-2xl shadow-sm space-y-4">
        <h3 className="font-semibold text-slate-900 dark:text-zinc-50 font-display flex items-center gap-2 text-sm">
          <Download size={16} className="text-emerald-500" /> Backup & Sync Ledger Data
        </h3>
        <p className="text-xs text-slate-400">Download your entire local portfolio and journal database state as a JSON backup to restore later or on other devices.</p>

        <div className="flex flex-col sm:flex-row gap-3">
          {/* Export */}
          <button
            onClick={onExportBackup}
            className="flex-1 flex items-center justify-center gap-2 p-3 bg-slate-50 hover:bg-slate-100 dark:bg-zinc-850 dark:hover:bg-zinc-800 text-slate-700 dark:text-zinc-300 border dark:border-zinc-850 rounded-xl text-xs font-semibold shadow-sm transition-all"
          >
            <Download size={14} className="text-indigo-600" /> Export JSON Backup File
          </button>

          {/* Import */}
          <label className="flex-1 flex items-center justify-center gap-2 p-3 bg-slate-50 hover:bg-slate-100 dark:bg-zinc-850 dark:hover:bg-zinc-800 text-slate-700 dark:text-zinc-300 border dark:border-zinc-850 rounded-xl text-xs font-semibold shadow-sm cursor-pointer transition-all">
            <Upload size={14} className="text-emerald-500" /> Import JSON Backup
            <input
              type="file"
              accept=".json"
              onChange={handleFileChange}
              className="hidden"
            />
          </label>
        </div>
      </div>

      {/* Reset State */}
      <div className="p-6 bg-rose-50/20 dark:bg-rose-950/5 border border-rose-100/30 rounded-2xl space-y-4">
        <h3 className="font-semibold text-rose-600 dark:text-rose-400 font-display flex items-center gap-2 text-sm">
          <RefreshCw size={16} /> Danger Zone: Factory Reset
        </h3>
        <p className="text-xs text-slate-500 dark:text-zinc-400">This will purge your current browser LocalStorage state and re-populate the dashboard with original premium mock Indian trading journal data templates.</p>

        <div>
          <button
            onClick={onResetLedger}
            className="px-4 py-2 bg-rose-50 hover:bg-rose-100 text-rose-600 dark:bg-rose-950/20 dark:hover:bg-rose-950/40 rounded-xl text-xs font-bold transition-all"
          >
            Reset Ledger to Defaults
          </button>
        </div>
      </div>

    </div>
  );
}
