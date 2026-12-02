'use client';
// Right 50%: frosted-pearl merchant login panel with role/terminal presets,
// Email/Terminal ID + Password/PIN, Google OAuth, environment selector and
// one-click instant preview access.
import React, { useState } from 'react';
import Link from 'next/link';
import { ChevronRight, Database, Eye, EyeOff, Lock, Mail, ShieldCheck, ShoppingCart, UserCheck } from 'lucide-react';
import { sendPasswordResetEmail } from 'firebase/auth';
import { useAuth } from '@/lib/auth/AuthProvider';
import { useToast } from '@/components/ui/Toast';
import { DEMO_PRESETS } from '@/lib/seed';
import { getFirebase, isFirebaseConfigured } from '@/lib/firebase/client';
import { Spinner } from '@/components/ui/primitives';
import { cn } from '@/lib/format';
import type { Env } from '@/lib/types';

function GoogleIcon() {
  return (
    <svg viewBox="0 0 48 48" className="w-4 h-4" aria-hidden>
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

export function LoginPanel({ onOpenPricing, onSignedIn }: { onOpenPricing: () => void; onSignedIn: () => void }) {
  const { signInWithEmail, signInWithGoogle, signInDemo, firebaseEnabled } = useAuth();
  const { toast, toastError } = useToast();
  const [presetId, setPresetId] = useState<string>('owner');
  const [email, setEmail] = useState(DEMO_PRESETS[0].email);
  const [password, setPassword] = useState(DEMO_PRESETS[0].pin);
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [env, setEnv] = useState<Env>('Live');
  const [busy, setBusy] = useState<string | null>(null);
  const preset = DEMO_PRESETS.find((p) => p.id === presetId);

  const run = async (key: string, fn: () => Promise<unknown>) => {
    setBusy(key);
    try {
      await fn();
      onSignedIn();
    } catch (e) {
      toastError(e);
    } finally {
      setBusy(null);
    }
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      toast('Please enter your Email / Cashier ID and Password / PIN.', 'error');
      return;
    }
    const id = email.trim().toLowerCase();
    const match = DEMO_PRESETS.find((p) => p.email === id || p.email.split('@')[0] === id);
    run('form', async () => {
      if (match) {
        // Demo terminals: verify PIN, then open the selected data environment.
        if (match.pin !== password) throw new Error('Incorrect password / PIN for this terminal.');
        await signInDemo(match.id, env);
        return;
      }
      await signInWithEmail(email, password, remember);
    });
  };

  const forgot = async () => {
    const isDemo = DEMO_PRESETS.some((p) => p.email === email.trim().toLowerCase());
    if (isFirebaseConfigured && !isDemo && email.includes('@')) {
      try {
        await sendPasswordResetEmail(getFirebase().auth, email.trim());
        toast(`Password reset link sent to ${email.trim()}`);
      } catch (e) {
        toastError(e);
      }
      return;
    }
    toast('PIN reset request sent to Owner Rasheed (077 155 6949)', 'info');
  };

  return (
    <div className="lg:w-1/2 relative z-10 flex flex-col justify-center px-6 py-8 sm:px-12 lg:px-14">
      <div className="w-full max-w-md mx-auto bg-white/88 backdrop-blur-xl border border-amber-200/80 rounded-3xl p-6 sm:p-8 shadow-2xl shadow-amber-900/5 space-y-6">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-bold">
              <ShieldCheck className="w-3.5 h-3.5 text-amber-600" />
              <span>Authorized Merchant Portal</span>
            </div>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-bold">Owner: Rasheed</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-amber-600">CAPITAL WATCH</h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-1 font-medium">
            No. 164, 2nd Cross Street, Pettah, Colombo • <span className="text-amber-700 font-bold">077 155 6949</span>
          </p>
        </div>

        <div>
          <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block mb-2">Select Role or POS Cashier Counter</label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 bg-amber-50/70 p-1.5 rounded-2xl border border-amber-200/80">
            {DEMO_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setPresetId(p.id);
                  setEmail(p.email);
                  setPassword(p.pin);
                }}
                className={cn(
                  'py-2 px-2 rounded-xl text-[11px] font-bold transition text-center border',
                  presetId === p.id ? 'bg-white text-amber-800 shadow-xs border-amber-300' : 'text-slate-600 hover:text-slate-900 border-transparent'
                )}
              >
                {p.label}
              </button>
            ))}
          </div>
          <p className="text-[11px] text-slate-500 mt-1.5">
            Active Profile: <span className="font-semibold text-slate-800">{preset?.roleTitle || 'Custom account'}</span>
            {preset && <span className="text-slate-400"> • {preset.counter}</span>}
          </p>
        </div>

        <form onSubmit={submit} className="space-y-4">
          <div>
            <label htmlFor="login-email" className="text-xs font-bold text-slate-700 block mb-1.5">
              Email Address or Cashier Terminal ID
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-amber-600/70 absolute left-3.5 top-3" />
              <input
                id="login-email"
                type="text"
                autoComplete="username"
                required
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setPresetId('');
                }}
                placeholder="rasheed@capitalwatch.lk"
                className="w-full bg-white border border-slate-200 focus:border-amber-500 rounded-xl pl-10 pr-4 py-2.5 text-sm text-slate-800 focus:outline-none transition"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="login-password" className="text-xs font-bold text-slate-700">
                Password or Counter PIN
              </label>
              <button type="button" onClick={forgot} className="text-[11px] font-semibold text-amber-700 hover:underline">
                Forgot PIN?
              </button>
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 text-amber-600/70 absolute left-3.5 top-3" />
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-white border border-slate-200 focus:border-amber-500 rounded-xl pl-10 pr-10 py-2.5 text-sm text-slate-800 focus:outline-none transition"
              />
              <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3.5 top-3 text-slate-400 hover:text-amber-700" aria-label="Toggle password visibility">
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <label className="flex items-center gap-2 text-slate-600 font-medium cursor-pointer">
              <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} className="rounded border-slate-300 accent-amber-600" />
              <span>Remember Terminal</span>
            </label>
            <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg border border-slate-200" title="Data environment (owners)">
              <Database className="w-3 h-3 text-slate-400 ml-1" />
              {(['Live', 'Test'] as const).map((e) => (
                <button
                  key={e}
                  type="button"
                  onClick={() => setEnv(e)}
                  className={cn('px-2 py-0.5 rounded-md text-[10px] font-bold', env === e ? (e === 'Live' ? 'bg-emerald-600 text-white' : 'bg-sky-600 text-white') : 'text-slate-500')}
                >
                  {e}
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={!!busy}
            className="w-full py-3.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white font-bold text-sm shadow-md shadow-amber-500/20 flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-60"
          >
            {busy === 'form' ? <Spinner className="border-white/40 border-t-white" /> : null}
            <span>Sign In to Capital Watch</span>
            <ChevronRight className="w-4 h-4" />
          </button>

          <button
            type="button"
            disabled={!!busy}
            onClick={() => run('google', signInWithGoogle)}
            title={firebaseEnabled ? 'Sign in with Google' : 'Configure Firebase in .env.local to enable Google OAuth'}
            className="w-full py-2.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-bold text-xs flex items-center justify-center gap-2 transition disabled:opacity-60"
          >
            {busy === 'google' ? <Spinner /> : <GoogleIcon />}
            <span>Continue with Google</span>
            {!firebaseEnabled && <span className="text-[10px] font-semibold text-slate-400">(needs Firebase)</span>}
          </button>
        </form>

        <div className="pt-4 border-t border-amber-200/60 space-y-2.5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 text-center">One-Click Instant Preview Access</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={!!busy}
              onClick={() => run('demo-owner', () => signInDemo('owner', env))}
              className="py-2.5 px-3 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-900 text-xs font-bold flex items-center justify-center gap-1.5 transition"
            >
              <UserCheck className="w-3.5 h-3.5 text-amber-600" />
              <span>Enter as Rasheed — Owner View</span>
            </button>
            <button
              type="button"
              disabled={!!busy}
              onClick={() => run('demo-c1', () => signInDemo('c1'))}
              className="py-2.5 px-3 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-900 text-xs font-bold flex items-center justify-center gap-1.5 transition"
            >
              <ShoppingCart className="w-3.5 h-3.5 text-emerald-600" />
              <span>Enter as Counter 01 Cashier</span>
            </button>
          </div>
          <p className="text-[10px] text-center text-slate-400">
            {firebaseEnabled ? 'Firebase connected • ' : 'Demo mode (local real-time store) • '}
            New shop or staff member?{' '}
            <Link href="/register" className="font-bold text-amber-700 hover:underline">
              Create an account
            </Link>
          </p>
        </div>

        <div className="bg-amber-50/60 border border-amber-200/80 rounded-2xl p-3.5 flex items-center justify-between gap-3 text-xs">
          <div>
            <p className="font-bold text-slate-800">Own a Watch or Retail Shop?</p>
            <p className="text-[11px] text-slate-600">License this complete POS + Inventory + Mobile SaaS.</p>
          </div>
          <button
            type="button"
            onClick={onOpenPricing}
            className="shrink-0 px-3 py-2 rounded-xl bg-white hover:bg-amber-50 border border-amber-300 text-amber-800 font-bold text-[11px] shadow-2xs transition"
          >
            View Plans
          </button>
        </div>
      </div>
    </div>
  );
}
