'use client';
// Smart Action Centre: categorised real-time alert drawer.
import React, { useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, Bell, CalendarClock, PackageX, RotateCcw, X } from 'lucide-react';
import { useAlerts, type AlertItem } from '@/lib/alerts';
import { useUI } from '@/lib/ui/UIProvider';
import { cn } from '@/lib/format';

const TABS: Array<{ id: 'ALL' | AlertItem['kind']; label: string }> = [
  { id: 'ALL', label: 'All' },
  { id: 'LOW_STOCK', label: 'Low Stock Watches' },
  { id: 'OVERDUE_DEBTOR', label: 'Overdue Debtors' },
  { id: 'CREDITOR_DUE', label: 'Upcoming Creditor Dues' },
  { id: 'RETURN', label: 'Wholesale Returns' }
];

const ICONS: Record<AlertItem['kind'], React.ComponentType<{ className?: string }>> = {
  LOW_STOCK: PackageX,
  OVERDUE_DEBTOR: AlertTriangle,
  CREDITOR_DUE: CalendarClock,
  RETURN: RotateCcw
};

export function NotificationCenter() {
  const { notificationsOpen, setNotificationsOpen } = useUI();
  const alerts = useAlerts();
  const [tab, setTab] = useState<(typeof TABS)[number]['id']>('ALL');
  const items = tab === 'ALL' ? alerts.items : alerts.items.filter((i) => i.kind === tab);
  const count = (id: (typeof TABS)[number]['id']) => (id === 'ALL' ? alerts.items.length : alerts.items.filter((i) => i.kind === id).length);

  return (
    <div className={cn('fixed inset-0 z-[55] no-print', notificationsOpen ? 'pointer-events-auto' : 'pointer-events-none')}>
      <div className={cn('absolute inset-0 bg-white/60 backdrop-blur-sm transition-opacity', notificationsOpen ? 'opacity-100' : 'opacity-0')} onClick={() => setNotificationsOpen(false)} />
      <aside
        className={cn(
          'absolute inset-y-0 right-0 w-full max-w-md bg-white border-l border-slate-200 shadow-2xl flex flex-col transition-transform duration-300',
          notificationsOpen ? 'translate-x-0' : 'translate-x-full'
        )}
      >
        <div className="p-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-amber-50 border border-amber-200">
              <Bell className="w-4 h-4 text-amber-600" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Smart Action Centre</h3>
              <p className="text-[11px] text-slate-500">Live operational alerts • {alerts.items.length} open</p>
            </div>
          </div>
          <button onClick={() => setNotificationsOpen(false)} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500" aria-label="Close">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="px-3 py-2 border-b border-slate-100 flex gap-1 overflow-x-auto">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={cn('shrink-0 px-2.5 py-1 rounded-lg text-[11px] font-bold transition', tab === t.id ? 'bg-amber-600 text-white' : 'text-slate-600 hover:bg-slate-100')}
            >
              {t.label} <span className="opacity-75">({count(t.id)})</span>
            </button>
          ))}
        </div>
        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          {items.length === 0 ? (
            <p className="text-center text-xs text-slate-500 py-10">All clear — nothing needs attention here.</p>
          ) : (
            items.map((a) => {
              const Icon = ICONS[a.kind];
              return (
                <Link
                  key={a.id}
                  href={a.href}
                  onClick={() => setNotificationsOpen(false)}
                  className={cn(
                    'block rounded-xl border p-3 text-xs transition hover:shadow-sm',
                    a.severity === 'high' ? 'bg-rose-50/70 border-rose-200' : a.severity === 'medium' ? 'bg-amber-50/70 border-amber-200' : 'bg-slate-50 border-slate-200'
                  )}
                >
                  <div className="flex items-start gap-2.5">
                    <Icon className={cn('w-4 h-4 shrink-0 mt-0.5', a.severity === 'high' ? 'text-rose-600' : a.severity === 'medium' ? 'text-amber-600' : 'text-slate-500')} />
                    <div className="min-w-0">
                      <p className="font-bold text-slate-900 truncate">{a.title}</p>
                      <p className="text-[11px] text-slate-600 mt-0.5">{a.detail}</p>
                    </div>
                  </div>
                </Link>
              );
            })
          )}
        </div>
      </aside>
    </div>
  );
}

