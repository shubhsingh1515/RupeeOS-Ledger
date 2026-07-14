/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Mail, Lock, Eye, EyeOff, Sparkles, CheckCircle, AlertCircle } from 'lucide-react';

interface LoginProps {
  onLoginSuccess: (email: string) => void;
  defaultEmail?: string;
}

export default function Login({ onLoginSuccess, defaultEmail = 'prashant.kumar@rupeeos.in' }: LoginProps) {
  const [email, setEmail] = useState(defaultEmail);
  const [password, setPassword] = useState('password123');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Basic Validation
    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setIsLoading(true);

    // Simulate standard network latency for high fidelity feel
    setTimeout(() => {
      setIsLoading(false);
      onLoginSuccess(email);
    }, 900);
  };

  const handleQuickFill = () => {
    setEmail('prashant.kumar@rupeeos.in');
    setPassword('password123');
    setError(null);
  };

  return (
    <div className="min-h-screen w-screen bg-slate-50 dark:bg-zinc-950 flex items-center justify-center p-4 antialiased selection:bg-indigo-500 selection:text-white" id="login-container">
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#8080800a_1px,transparent_1px),linear-gradient(to_bottom,#8080800a_1px,transparent_1px)] bg-[size:14px_24px] pointer-events-none" />
      
      {/* Visual background gradient blurs */}
      <div className="absolute top-1/4 left-1/4 -translate-x-1/2 -translate-y-1/2 w-80 h-80 bg-indigo-500/10 rounded-full blur-[100px] pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 translate-x-1/2 translate-y-1/2 w-80 h-80 bg-emerald-500/10 rounded-full blur-[100px] pointer-events-none" />

      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-[420px] bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800/80 rounded-2xl shadow-xl shadow-slate-200/40 dark:shadow-black/20 p-8 relative overflow-hidden z-10"
        id="login-card"
      >
        {/* Brand Header */}
        <div className="flex flex-col items-center text-center mb-8">
          <div className="w-12 h-12 bg-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-600/20 mb-4">
            <div className="w-5 h-5 bg-white rounded-sm" />
          </div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-zinc-50 font-display">
            Welcome to RupeeOS
          </h2>
          <p className="text-xs text-slate-400 dark:text-zinc-500 mt-1 font-medium">
            Enter your credentials to access the ledger vault
          </p>
        </div>

        {/* Quick Demo Credentials Help */}
        {/* <div 
          onClick={handleQuickFill}
          className="mb-6 p-3 bg-indigo-50/50 dark:bg-indigo-950/20 border border-indigo-100/60 dark:border-indigo-900/30 rounded-xl flex items-start gap-2.5 cursor-pointer hover:bg-indigo-50 dark:hover:bg-indigo-950/30 transition-colors group"
          id="quick-credentials-box"
        >
          <Sparkles className="text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" size={14} />
          <div className="text-left">
            <span className="text-[10px] font-bold text-indigo-700 dark:text-indigo-300 uppercase tracking-wider font-mono">Demo Auto-fill Available</span>
            <p className="text-[11px] text-indigo-600/80 dark:text-indigo-400/80 mt-0.5 leading-normal">
              Click here to automatically load pre-filled credentials.
            </p>
          </div>
        </div> */}

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <motion.div 
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-3 bg-rose-50 dark:bg-rose-950/10 border border-rose-100 dark:border-rose-900/30 rounded-xl text-[11px] text-rose-600 dark:text-rose-400 font-medium flex items-center gap-2"
              id="login-error-alert"
            >
              <AlertCircle size={14} className="shrink-0" />
              <span>{error}</span>
            </motion.div>
          )}

          {/* Email input */}
          <div className="space-y-1.5 text-left">
            <label className="text-[10px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-widest font-mono">
              Email Address
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-zinc-500">
                <Mail size={14} />
              </span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => { setEmail(e.target.value); setError(null); }}
                placeholder="you@domain.com"
                className="w-full pl-10 pr-4 py-2.5 border rounded-xl bg-slate-50/50 dark:bg-zinc-950/30 border-slate-200 dark:border-zinc-800 text-xs text-slate-800 dark:text-zinc-200 placeholder-slate-400 focus:bg-white dark:focus:bg-zinc-900 focus:outline-none focus:ring-1.5 focus:ring-indigo-600/20 focus:border-indigo-600 transition-all font-medium"
                id="login-email-input"
              />
            </div>
          </div>

          {/* Password input */}
          <div className="space-y-1.5 text-left">
            <div className="flex justify-between items-center">
              <label className="text-[10px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-widest font-mono">
                Secret Vault Key
              </label>
              <span className="text-[10px] text-slate-400 dark:text-zinc-500 font-medium cursor-not-allowed">Forgot?</span>
            </div>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-zinc-500">
                <Lock size={14} />
              </span>
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => { setPassword(e.target.value); setError(null); }}
                placeholder="••••••••••••"
                className="w-full pl-10 pr-10 py-2.5 border rounded-xl bg-slate-50/50 dark:bg-zinc-950/30 border-slate-200 dark:border-zinc-800 text-xs text-slate-800 dark:text-zinc-200 placeholder-slate-400 focus:bg-white dark:focus:bg-zinc-900 focus:outline-none focus:ring-1.5 focus:ring-indigo-600/20 focus:border-indigo-600 transition-all font-mono"
                id="login-password-input"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-zinc-500 hover:text-slate-600 dark:hover:text-zinc-300 transition-colors"
                id="login-password-toggle"
              >
                {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
              </button>
            </div>
          </div>

          {/* Remember details / Consent checkboxes */}
          <div className="flex items-center justify-between pt-1">
            <label className="flex items-center gap-2 cursor-pointer text-[11px] text-slate-500 dark:text-zinc-400 font-medium">
              <input 
                type="checkbox" 
                defaultChecked 
                className="rounded border-slate-300 dark:border-zinc-700 text-indigo-600 focus:ring-indigo-500 w-3.5 h-3.5"
              />
              <span>Remember session</span>
            </label>
            <span className="text-[11px] text-indigo-600 dark:text-indigo-400 font-semibold">Security active</span>
          </div>

          {/* Submit button */}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full mt-4 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs py-3 px-4 rounded-xl shadow-lg shadow-indigo-600/10 focus:outline-none focus:ring-2 focus:ring-indigo-500/40 focus:ring-offset-2 active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-75 disabled:pointer-events-none"
            id="login-submit-btn"
          >
            {isLoading ? (
              <>
                <svg className="animate-spin h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                <span>Opening Vault...</span>
              </>
            ) : (
              <span>Unlock Dashboard</span>
            )}
          </button>
        </form>

        {/* Subtle terms footer */}
        <div className="mt-8 pt-5 border-t border-slate-100 dark:border-zinc-800/80 text-center">
          <p className="text-[10px] text-slate-400 dark:text-zinc-500 flex items-center justify-center gap-1.5 font-medium">
            <CheckCircle size={10} className="text-emerald-500 shrink-0" />
            <span>Encrypted local storage ledger storage active</span>
          </p>
        </div>
      </motion.div>
    </div>
  );
}
