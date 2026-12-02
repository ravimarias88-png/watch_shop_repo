'use client';
// Debtors ↔ Creditors tab switcher (only shows modules the user can open).
import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { UserCheck, Wallet } from 'lucide-react';
import { useTenant } from '@/lib/data/TenantProvider';
import { cn } from '@/lib/format';

const TABS = [
  { href: '/ledgers/debtors', module: 'debtors' as const, label: 'Debtors — Dealers', icon: UserCheck, countKey: 'debtors' as const },
  { href: '/ledgers/creditors', module: 'creditors' as const, label: 'Creditors — Suppliers', icon: Wallet, countKey: 'creditors' as const }
];

export function LedgerTabs() {
  const { perms, lists } = useTenant();
  const pathname = usePathname();
  const visible = TABS.filter((t) => perms.modules[t.module]);
  if (visible.length < 2) return null;
  return (
    <nav aria-label="Ledger sections" className="inline-flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200">
      {visible.map((t) => {
        const active = pathname === t.href || pathname.startsWith(`${t.href}/`);
        const Icon = t.icon;
        return (
          <Link
            key={t.href}
            href={t.href}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-bold transition',
              active ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
            )}
          >
            <Icon className={cn('w-3.5 h-3.5', active ? (t.module === 'debtors' ? 'text-amber-600' : 'text-rose-600') : 'text-slate-400')} />
            {t.label}
            <span className="text-slate-400 font-semibold">{lists[t.countKey].length}</span>
          </Link>
        );
      })}
    </nav>
  );
}
