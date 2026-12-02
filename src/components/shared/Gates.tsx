'use client';
// Session / access gates and loaders.
import React from 'react';
import Link from 'next/link';
import { Clock, LogOut, ShieldAlert, Watch } from 'lucide-react';
import { useAuth } from '@/lib/auth/AuthProvider';
import { useTenant } from '@/lib/data/TenantProvider';
import type { ModuleKey } from '@/lib/types';
import { MODULE_LABELS } from '@/lib/types';
import { defaultRouteFor } from '@/lib/permissions';

export function FullScreenLoader({ label = 'Loading…' }: { label?: string }) {
  return (
    <div className="min-h-screen w-full flex flex-col items-center justify-center bg-white/25 backdrop-blur-[2px] gap-4">
      <div className="relative w-16 h-16">
        <div className="absolute inset-0 rounded-full border-2 border-dashed border-amber-300 animate-gear-cw" />
        <div className="absolute inset-2 rounded-2xl bg-gradient-to-br from-amber-500 to-amber-600 flex items-center justify-center text-white shadow-md shadow-amber-500/20">
          <Watch className="w-6 h-6" />
        </div>
      </div>
      <p className="text-xs font-bold text-amber-800 tracking-wide">{label}</p>
    </div>
  );
}

function GateShell({ icon: Icon, title, children }: { icon: React.ComponentType<{ className?: string }>; title: string; children: React.ReactNode }) {
  const { signOut } = useAuth();
  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-white/25 backdrop-blur-[2px] p-4">
      <div className="w-full max-w-md bg-white/90 backdrop-blur-xl border border-amber-200 rounded-3xl p-7 shadow-2xl shadow-amber-900/5 text-center space-y-4">
        <div className="w-12 h-12 mx-auto rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center">
          <Icon className="w-6 h-6 text-amber-600" />
        </div>
        <h1 className="text-lg font-black text-slate-900">{title}</h1>
        <div className="text-xs text-slate-600 leading-relaxed space-y-2">{children}</div>
        <button onClick={() => signOut()} className="mx-auto px-4 py-2 rounded-xl bg-white hover:bg-rose-50 border border-slate-200 text-slate-700 hover:text-rose-700 text-xs font-bold flex items-center gap-2">
          <LogOut className="w-3.5 h-3.5" /> Sign out
        </button>
      </div>
    </div>
  );
}

export function PendingApproval() {
  const { session } = useAuth();
  return (
    <GateShell icon={Clock} title="Awaiting Owner Approval">
      <p>
        Your account <strong>{session?.profile.email}</strong> has requested access to tenant{' '}
        <span className="font-mono text-amber-800 break-all">{session?.superUserId}</span> ({session?.env}).
      </p>
      <p>The shop owner must approve your request and assign your cashier counter in <strong>Users &amp; Roles</strong>. This page updates automatically once approved.</p>
    </GateShell>
  );
}

export function AccountInactive() {
  return (
    <GateShell icon={ShieldAlert} title="Account Deactivated">
      <p>Your access to this shop has been deactivated by the owner. Please contact the owner to restore access.</p>
    </GateShell>
  );
}

export function TenantError() {
  return (
    <GateShell icon={ShieldAlert} title="Unable to load shop data">
      <p>The database rejected the request or the network is unavailable. Check your connection and Firebase security rules, then reload.</p>
    </GateShell>
  );
}

/** Blocks a page when the effective permission profile lacks module access. */
export function ModuleGuard({ module, children }: { module: ModuleKey; children: React.ReactNode }) {
  const { perms, viewAsUserId, data } = useTenant();
  if (perms.modules[module]) return <>{children}</>;
  const viewing = viewAsUserId ? data.permissions[viewAsUserId] : null;
  return (
    <div className="max-w-lg mx-auto mt-10 bg-white border border-rose-200 rounded-2xl p-6 text-center shadow-sm">
      <ShieldAlert className="w-8 h-8 text-rose-600 mx-auto" />
      <h2 className="text-base font-bold text-slate-900 mt-3">Access restricted</h2>
      <p className="text-xs text-slate-600 mt-1">
        {viewing ? `${viewing.displayName}'s profile` : 'Your profile'} does not include the <strong>{MODULE_LABELS[module]}</strong> module.
      </p>
      <Link
        href={defaultRouteFor({ role: viewing?.role || 'Cashier', modules: perms.modules })}
        className="inline-block mt-4 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold"
      >
        Go to my workspace
      </Link>
    </div>
  );
}

