'use client';
// Tenant registration / staff sign-up (and Google OAuth profile completion).
import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Building2, Database, KeyRound, ShieldCheck, UserPlus, Watch } from 'lucide-react';
import { useAuth } from '@/lib/auth/AuthProvider';
import { useToast } from '@/components/ui/Toast';
import { Field, Input, Spinner } from '@/components/ui/primitives';
import { SunlitCanvas } from './SunlitCanvas';
import { usePostAuthRedirect } from './usePostAuthRedirect';
import { FullScreenLoader } from '@/components/shared/Gates';
import { DEMO_TENANT_ID } from '@/lib/seed';
import { cn } from '@/lib/format';
import type { Env, Role } from '@/lib/types';

export function RegisterView() {
  const { register, completeProfile, firebaseEnabled, pendingEmail, status: authStatus } = useAuth();
  const { toastError, toast } = useToast();
  const { status, markFreshSignIn } = usePostAuthRedirect();
  const completing = authStatus === 'needsProfile';

  const [form, setForm] = useState({
    displayName: '',
    email: '',
    password: '',
    env: 'Live' as Env,
    role: 'Owner' as Role,
    tenantName: '',
    tenantId: firebaseEnabled ? '' : DEMO_TENANT_ID
  });
  const [busy, setBusy] = useState(false);
  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm((f) => ({ ...f, [k]: v }));

  if (status === 'loading') return <FullScreenLoader label="Loading…" />;
  if (status === 'signedIn') return <FullScreenLoader label="Opening your workspace…" />;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      markFreshSignIn();
      if (completing) {
        await completeProfile({ displayName: form.displayName, env: form.env, role: form.role, tenantName: form.tenantName, tenantId: form.tenantId });
      } else {
        await register(form);
      }
      toast(form.role === 'Owner' ? `Welcome to Capital Watch SaaS, ${form.displayName}!` : 'Account created — awaiting owner approval.');
    } catch (err) {
      toastError(err);
    } finally {
      setBusy(false);
    }
  };

  return (
    <SunlitCanvas>
      <div className="relative z-10 w-full flex items-center justify-center p-4 sm:p-8">
        <form onSubmit={submit} className="w-full max-w-lg bg-white/90 backdrop-blur-xl border border-amber-200/80 rounded-3xl p-6 sm:p-8 shadow-2xl shadow-amber-900/5 space-y-5">
          <div className="flex items-center justify-between">
            <Link href="/login" className="text-[11px] font-bold text-amber-700 hover:underline flex items-center gap-1">
              <ArrowLeft className="w-3.5 h-3.5" /> Back to sign in
            </Link>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[10px] font-bold">
              <ShieldCheck className="w-3 h-3" /> {firebaseEnabled ? 'Firebase Auth' : 'Demo mode'}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-amber-500 to-amber-600 flex items-center justify-center text-white shadow-md shadow-amber-500/20">
              <Watch className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-black text-slate-900">{completing ? 'Complete your profile' : 'Create your account'}</h1>
              <p className="text-xs text-slate-500">{completing ? `Signed in as ${pendingEmail}` : 'Register a new watch shop tenant or join an existing shop as staff.'}</p>
            </div>
          </div>

          <div>
            <span className="text-xs font-semibold text-slate-600 block mb-1.5">I am registering as</span>
            <div className="grid grid-cols-3 gap-1.5 bg-amber-50/70 p-1.5 rounded-2xl border border-amber-200/80">
              {(['Owner', 'Manager', 'Cashier'] as Role[]).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => set('role', r)}
                  className={cn('py-2 rounded-xl text-[11px] font-bold border transition', form.role === r ? 'bg-white text-amber-800 border-amber-300 shadow-xs' : 'text-slate-600 border-transparent')}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Display Name *" className="sm:col-span-2">
              <Input required value={form.displayName} onChange={(e) => set('displayName', e.target.value)} placeholder="e.g. Rasheed" />
            </Field>
            {!completing && (
              <>
                <Field label="Email *">
                  <Input required type="email" autoComplete="email" value={form.email} onChange={(e) => set('email', e.target.value)} placeholder="you@shop.lk" />
                </Field>
                <Field label="Password *" hint="At least 6 characters">
                  <Input required type="password" autoComplete="new-password" value={form.password} onChange={(e) => set('password', e.target.value)} placeholder="••••••" />
                </Field>
              </>
            )}

            <Field label={<span className="flex items-center gap-1"><Database className="w-3 h-3" /> Environment *</span>} hint="Live and Test data are fully isolated (/{env}/{tenant}).">
              <div className="grid grid-cols-2 gap-1.5">
                {(['Live', 'Test'] as Env[]).map((env) => (
                  <button
                    key={env}
                    type="button"
                    onClick={() => set('env', env)}
                    className={cn('py-2 rounded-xl text-xs font-bold border', form.env === env ? (env === 'Live' ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-sky-600 text-white border-sky-600') : 'bg-slate-50 border-slate-300 text-slate-600')}
                  >
                    {env}
                  </button>
                ))}
              </div>
            </Field>

            {form.role === 'Owner' ? (
              <Field label={<span className="flex items-center gap-1"><Building2 className="w-3 h-3" /> Shop / Tenant Name *</span>} hint={form.env === 'Test' ? 'Test tenants start with Capital Watch demo data.' : 'Live tenants start empty.'}>
                <Input required value={form.tenantName} onChange={(e) => set('tenantName', e.target.value)} placeholder="e.g. Capital Watch" />
              </Field>
            ) : (
              <Field label={<span className="flex items-center gap-1"><KeyRound className="w-3 h-3" /> Owner&apos;s Tenant ID *</span>} hint={firebaseEnabled ? 'Ask your owner — shown in Users & Roles.' : `Demo shop Tenant ID: ${DEMO_TENANT_ID}`}>
                <Input required value={form.tenantId} onChange={(e) => set('tenantId', e.target.value.trim())} placeholder="Tenant ID" className="font-mono" />
              </Field>
            )}
          </div>

          {form.role !== 'Owner' && (
            <p className="text-[11px] text-slate-600 bg-amber-50/70 border border-amber-200 rounded-xl p-3">
              Staff accounts send a <strong>join request</strong> to the owner. Once approved in <strong>Users &amp; Roles</strong>, your assigned counter and permissions apply automatically.
            </p>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full py-3.5 rounded-xl bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-white font-bold text-sm shadow-md shadow-amber-500/20 flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {busy ? <Spinner className="border-white/40 border-t-white" /> : <UserPlus className="w-4 h-4" />}
            {completing ? 'Save Profile & Continue' : form.role === 'Owner' ? 'Create Shop Tenant' : 'Request Access'}
          </button>
        </form>
      </div>
    </SunlitCanvas>
  );
}

