'use client';
// Global header bar: page title, live clock, Ctrl+K search, counter selector,
// AI master toggle, owner phone view, environment switch, Smart Action Centre
// bell and the Role Switcher / profile selector.
import React, { useEffect, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Bell, ChevronDown, Clock, Database, LogOut, Menu, Monitor, Search, Smartphone, Sparkles, UserCheck, Eye } from 'lucide-react';
import { useTenant } from '@/lib/data/TenantProvider';
import { useAuth } from '@/lib/auth/AuthProvider';
import { useUI } from '@/lib/ui/UIProvider';
import { useToast } from '@/components/ui/Toast';
import { useAlerts } from '@/lib/alerts';
import { cn, formatLongDate, formatTime } from '@/lib/format';
import { navLabelFor } from './nav';
import { defaultRouteFor } from '@/lib/permissions';

function LiveClock() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  return (
    <div className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-[11px] font-semibold text-slate-700 tabular-nums" suppressHydrationWarning>
      <Clock className="w-3.5 h-3.5 text-amber-600" />
      {now ? (
        <>
          <span>{formatLongDate(now)}</span>
          <span className="text-slate-300">|</span>
          <span className="font-mono">{formatTime(now)}</span>
        </>
      ) : (
        <span>—</span>
      )}
    </div>
  );
}

function useClickOutside<T extends HTMLElement>(open: boolean, onClose: () => void) {
  const ref = useRef<T>(null);
  useEffect(() => {
    if (!open) return;
    const h = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, [open, onClose]);
  return ref;
}

function RoleSwitcher() {
  const { session, lists, viewAsUserId, setViewAsUserId, myPermission, data } = useTenant();
  const { signOut, switchEnv } = useAuth();
  const { setActiveCounter } = useUI();
  const { toast } = useToast();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const ref = useClickOutside<HTMLDivElement>(open, () => setOpen(false));
  const current = viewAsUserId ? data.permissions[viewAsUserId] : null;
  const name = current?.displayName || session.profile.displayName;
  const title = current?.roleTitle || (session.isOwner ? 'Owner' : myPermission?.roleTitle || session.profile.role);

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((v) => !v)}
        className={cn(
          'flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-xl border text-xs font-bold transition',
          viewAsUserId ? 'bg-sky-50 border-sky-200 text-sky-900' : 'bg-white border-slate-300 text-slate-800 hover:bg-slate-50'
        )}
      >
        <span className="w-6 h-6 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center text-[11px] font-black">{name.slice(0, 1).toUpperCase()}</span>
        <span className="hidden sm:flex flex-col items-start leading-tight text-left">
          <span className="max-w-[120px] truncate">{name}</span>
          <span className="text-[9px] font-semibold text-slate-500 max-w-[120px] truncate">{title}</span>
        </span>
        <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
      </button>
      {open && (
        <div className="absolute right-0 mt-2 w-80 bg-white border border-slate-200 rounded-2xl shadow-xl p-2 z-50 modal-in">
          <div className="px-3 py-2 border-b border-slate-100">
            <p className="text-xs font-bold text-slate-900">{session.profile.displayName}</p>
            <p className="text-[11px] text-slate-500">{session.profile.email}</p>
            <p className="text-[10px] text-slate-400 mt-0.5 font-mono break-all">Tenant ID: {session.superUserId}</p>
          </div>

          {session.isOwner && (
            <div className="py-2 border-b border-slate-100">
              <p className="px-3 pb-1 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">Role Switcher — verify access rules</p>
              {lists.permissions.map((p) => {
                const active = (viewAsUserId || session.uid) === p.userId;
                return (
                  <button
                    key={p.userId}
                    onClick={() => {
                      const isSelf = p.userId === session.uid;
                      setViewAsUserId(isSelf ? null : p.userId);
                      setActiveCounter(p.assignedCounter);
                      setOpen(false);
                      toast(isSelf ? 'Back to your full Owner view.' : `Previewing as ${p.displayName} · ${p.roleTitle}`, 'info');
                      router.push(defaultRouteFor(isSelf ? { role: 'Owner', modules: p.modules } : p));
                    }}
                    className={cn('w-full text-left px-3 py-2 rounded-xl text-xs flex items-center justify-between gap-2', active ? 'bg-amber-50 text-amber-900' : 'hover:bg-slate-50 text-slate-700')}
                  >
                    <span className="min-w-0">
                      <span className="font-bold block truncate">
                        {p.displayName} · {p.role}
                      </span>
                      <span className="text-[10px] text-slate-500 block truncate">{p.roleTitle}</span>
                    </span>
                    {active ? <UserCheck className="w-3.5 h-3.5 text-amber-600 shrink-0" /> : <Eye className="w-3.5 h-3.5 text-slate-300 shrink-0" />}
                  </button>
                );
              })}
            </div>
          )}

          {session.isOwner && (
            <div className="py-2 border-b border-slate-100">
              <p className="px-3 pb-1 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">Environment</p>
              <div className="px-3 grid grid-cols-2 gap-1.5">
                {(['Live', 'Test'] as const).map((env) => (
                  <button
                    key={env}
                    onClick={() => {
                      if (env === session.env) return;
                      switchEnv(env);
                      setOpen(false);
                      toast(`Switched to ${env} environment (/${env}/${session.superUserId.slice(0, 8)}…)`, 'info');
                    }}
                    className={cn(
                      'py-1.5 rounded-lg text-[11px] font-bold border flex items-center justify-center gap-1',
                      session.env === env ? (env === 'Live' ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-sky-600 text-white border-sky-600') : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                    )}
                  >
                    <Database className="w-3 h-3" /> {env}
                  </button>
                ))}
              </div>
            </div>
          )}

          <button onClick={() => signOut()} className="mt-1 w-full text-left px-3 py-2 rounded-xl text-xs font-bold text-rose-700 hover:bg-rose-50 flex items-center gap-2">
            <LogOut className="w-3.5 h-3.5" /> Sign Out / Switch User
          </button>
        </div>
      )}
    </div>
  );
}

export function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const { data, perms, ops, session } = useTenant();
  const { activeCounter, setActiveCounter, mobileOwnerPreview, setMobileOwnerPreview, setMobileMenuOpen, setCommandOpen, setNotificationsOpen, notificationsOpen } = useUI();
  const { toast, toastError } = useToast();
  const alerts = useAlerts();
  const ai = data.settings.aiFeaturesEnabled;

  const toggleAi = async () => {
    try {
      await ops.setAiEnabled(!ai);
      toast(`AI Smart Features ${!ai ? 'Enabled (ON)' : 'Disabled (OFF)'}`);
    } catch (e) {
      toastError(e);
    }
  };

  return (
    <header className="sticky top-0 z-20 bg-white/88 backdrop-blur-md border-b border-slate-200/80 px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3 no-print">
      <div className="flex items-center gap-3 min-w-0">
        <button onClick={() => setMobileMenuOpen(true)} className="lg:hidden p-2 rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200" aria-label="Open menu">
          <Menu className="w-5 h-5" />
        </button>
        <div className="min-w-0">
          <h2 className="text-sm sm:text-base font-bold text-slate-900 truncate">{navLabelFor(pathname)}</h2>
          <p className="text-[11px] text-slate-500 hidden sm:block truncate">
            {data.settings.address} • Wholesale &amp; Retail Operations
            {session.env === 'Test' && <span className="ml-1.5 px-1.5 py-px rounded bg-sky-50 border border-sky-200 text-sky-700 font-bold">TEST DATA</span>}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <LiveClock />

        <button
          onClick={() => setCommandOpen(true)}
          className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white border border-slate-300 text-xs font-semibold text-slate-500 hover:border-amber-400 shadow-2xs"
          title="Global search (Ctrl + K)"
        >
          <Search className="w-3.5 h-3.5 text-amber-600" />
          <span className="hidden xl:inline">Search SKUs, invoices, dealers…</span>
          <kbd className="hidden sm:inline px-1.5 py-px rounded bg-slate-100 border border-slate-200 text-[10px] font-mono text-slate-500">Ctrl K</kbd>
        </button>

        <select
          value={activeCounter}
          onChange={(e) => {
            setActiveCounter(e.target.value);
            toast(`Active terminal: ${e.target.value}`, 'info');
          }}
          className="bg-white border border-slate-300 rounded-xl px-3 py-1.5 text-xs font-semibold text-slate-800 focus:outline-none focus:border-amber-600 shadow-2xs max-w-[190px]"
          aria-label="Active cashier counter"
        >
          {data.settings.counters.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <button
          onClick={toggleAi}
          disabled={!perms.isOwner && !perms.actions.aiToggle}
          title={!perms.isOwner && !perms.actions.aiToggle ? 'Your profile cannot toggle AI features' : 'AI Features master toggle'}
          className={cn(
            'flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition disabled:cursor-not-allowed',
            ai ? 'bg-amber-50 border-amber-300 text-amber-800 shadow-2xs' : 'bg-slate-100 border-slate-200 text-slate-500'
          )}
        >
          <Sparkles className={cn('w-3.5 h-3.5', ai ? 'text-amber-600' : 'text-slate-400')} />
          <span>AI: {ai ? 'ON' : 'OFF'}</span>
        </button>

        {perms.modules.dashboard && (
          <button
            onClick={() => {
              if (pathname !== '/dashboard') router.push('/dashboard');
              setMobileOwnerPreview(!mobileOwnerPreview);
            }}
            className={cn(
              'flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition',
              mobileOwnerPreview ? 'bg-amber-600 border-amber-600 text-white shadow-2xs' : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
            )}
          >
            {mobileOwnerPreview ? <Monitor className="w-3.5 h-3.5" /> : <Smartphone className="w-3.5 h-3.5 text-amber-600" />}
            <span className="hidden sm:inline">{mobileOwnerPreview ? 'Desktop View' : `${data.settings.ownerName}'s Phone View`}</span>
          </button>
        )}

        <button
          onClick={() => setNotificationsOpen(!notificationsOpen)}
          className="relative p-2 rounded-xl bg-white border border-slate-300 text-slate-700 hover:bg-slate-50"
          aria-label="Smart Action Centre"
        >
          <Bell className="w-4 h-4" />
          {alerts.items.length > 0 && (
            <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center">
              {alerts.items.length}
            </span>
          )}
        </button>

        <RoleSwitcher />
      </div>
    </header>
  );
}

