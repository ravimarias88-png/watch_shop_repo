'use client';
// Creditors — watch importers & supplier payables.
import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Banknote, CalendarClock, Download, FileText, MapPin, PackagePlus, Pencil, Plus, Search, Truck, X } from 'lucide-react';
import { Badge, Button, Card, EmptyState, ProgressBar, Select } from '@/components/ui/primitives';
import { useTenant } from '@/lib/data/TenantProvider';
import { daysUntil } from '@/lib/alerts';
import { cn, downloadCSV, formatLKR, todayKey } from '@/lib/format';
import type { Creditor } from '@/lib/types';
import { LedgerTabs } from './LedgerTabs';
import { SettlementModal } from './SettlementModal';
import { StatementModal } from './StatementModal';
import { PartyFormModal } from './PartyFormModal';
import { SupplierBillModal } from './SupplierBillModal';

type DueState = 'settled' | 'overdue' | 'soon' | 'ok' | 'none';

function dueInfo(c: Creditor): { state: DueState; label: string; days: number } {
  if (c.balance <= 0) return { state: 'settled', label: 'Fully settled', days: Infinity };
  if (!c.dueDate) return { state: 'none', label: 'No due date set', days: Infinity };
  const days = daysUntil(c.dueDate);
  if (days < 0) return { state: 'overdue', label: `Overdue by ${-days} day${days === -1 ? '' : 's'}`, days };
  if (days === 0) return { state: 'soon', label: 'Due TODAY', days };
  if (days <= 7) return { state: 'soon', label: `Due in ${days} day${days === 1 ? '' : 's'}`, days };
  return { state: 'ok', label: `Due in ${days} days`, days };
}

const DUE_CLASS: Record<DueState, string> = {
  overdue: 'bg-rose-50 border-rose-200 text-rose-700',
  soon: 'bg-amber-50 border-amber-200 text-amber-800',
  ok: 'bg-slate-50 border-slate-200 text-slate-600',
  settled: 'bg-emerald-50 border-emerald-200 text-emerald-700',
  none: 'bg-slate-50 border-slate-200 text-slate-500'
};

type SortKey = 'due' | 'balance' | 'name';

export function CreditorsView() {
  const { lists } = useTenant();
  const params = useSearchParams();
  const qParam = params.get('q') || '';
  const [search, setSearch] = useState(qParam);
  const [location, setLocation] = useState('');
  const [sort, setSort] = useState<SortKey>('due');
  const [paying, setPaying] = useState<Creditor | null>(null);
  const [statementFor, setStatementFor] = useState<Creditor | null>(null);
  const [billFor, setBillFor] = useState<{ creditorId?: string } | null>(null);
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<Creditor | null>(null);

  useEffect(() => setSearch(qParam), [qParam]);

  const locations = useMemo(() => Array.from(new Set(lists.creditors.map((c) => c.city).filter(Boolean))).sort(), [lists.creditors]);

  const stats = useMemo(() => {
    let payables = 0;
    let overdue = 0;
    let next: Creditor | null = null;
    for (const c of lists.creditors) {
      payables += c.balance;
      if (c.balance > 0 && c.dueDate) {
        if (daysUntil(c.dueDate) < 0) overdue += 1;
        if (!next || c.dueDate < next.dueDate) next = c;
      }
    }
    return { payables, overdue, next };
  }, [lists.creditors]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const qDigits = q.replace(/\s/g, '');
    const rows = lists.creditors.filter((c) => {
      if (location && c.city !== location) return false;
      if (!q) return true;
      return c.name.toLowerCase().includes(q) || c.contact.toLowerCase().includes(q) || c.phone.replace(/\s/g, '').includes(qDigits) || c.city.toLowerCase().includes(q);
    });
    const sorted = [...rows];
    if (sort === 'balance') sorted.sort((a, b) => b.balance - a.balance);
    else if (sort === 'name') sorted.sort((a, b) => a.name.localeCompare(b.name));
    else
      sorted.sort((a, b) => {
        // Outstanding with due dates first (earliest due), then the rest
        const ka = a.balance > 0 && a.dueDate ? a.dueDate : '9999-99-99';
        const kb = b.balance > 0 && b.dueDate ? b.dueDate : '9999-99-99';
        return ka.localeCompare(kb) || a.name.localeCompare(b.name);
      });
    return sorted;
  }, [lists.creditors, search, location, sort]);

  const exportCsv = () =>
    downloadCSV(
      `creditors-${todayKey()}.csv`,
      ['Supplier', 'Contact', 'Phone', 'Location', 'Credit Line (LKR)', 'Payable (LKR)', 'Due Date', 'Status'],
      filtered.map((c) => [c.name, c.contact, c.phone, c.city, c.creditLimit, c.balance, c.dueDate, dueInfo(c).label])
    );

  const next = stats.next;
  const nextInfo = next ? dueInfo(next) : null;

  return (
    <div className="space-y-4">
      <LedgerTabs />

      <Card className="p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-slate-900">Creditors — Watch Importers &amp; Supplier Payables</h3>
          <p className="text-xs text-slate-500">Manage supplier credit lines, upcoming invoice due dates, and outgoing settlements</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="px-4 py-2 rounded-xl bg-rose-50 border border-rose-200 text-xs font-extrabold text-rose-800">Total Payables: {formatLKR(stats.payables)}</div>
          {next && nextInfo ? (
            <div className={cn('px-3 py-2 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5', DUE_CLASS[nextInfo.state])} title={`${next.name} • ${formatLKR(next.balance)}`}>
              <CalendarClock className="w-3.5 h-3.5 shrink-0" />
              <span>
                Next due: {next.dueDate} • <span className="inline-block align-bottom truncate max-w-[160px]">{next.name}</span> ({nextInfo.label})
              </span>
            </div>
          ) : (
            <div className="px-3 py-2 rounded-xl border text-xs font-bold bg-emerald-50 border-emerald-200 text-emerald-700">No upcoming dues</div>
          )}
          {stats.overdue > 0 && <Badge tone="rose">{stats.overdue} overdue</Badge>}
        </div>
      </Card>

      <Card className="p-3 flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[200px] max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" aria-hidden />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search supplier, contact, phone or location..."
            aria-label="Search suppliers"
            className="w-full bg-slate-50 border border-slate-300 rounded-xl pl-10 pr-9 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-amber-500 focus:bg-white"
          />
          {search && (
            <button type="button" onClick={() => setSearch('')} className="absolute right-2.5 top-2 p-0.5 rounded text-slate-400 hover:text-slate-700" aria-label="Clear search">
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
        <div className="flex items-center gap-1.5">
          <MapPin className="w-3.5 h-3.5 text-slate-400" aria-hidden />
          <label htmlFor="creditor-location" className="sr-only">
            Filter by location
          </label>
          <div className="w-40">
            <Select id="creditor-location" value={location} onChange={(e) => setLocation(e.target.value)}>
              <option value="">All locations</option>
              {locations.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
          </div>
        </div>
        <label htmlFor="creditor-sort" className="sr-only">
          Sort suppliers
        </label>
        <div className="w-44">
          <Select id="creditor-sort" value={sort} onChange={(e) => setSort(e.target.value as SortKey)}>
            <option value="due">Sort: Earliest due</option>
            <option value="balance">Sort: Highest payable</option>
            <option value="name">Sort: Name</option>
          </Select>
        </div>
        <div className="flex flex-wrap items-center gap-2 ml-auto">
          <Button variant="secondary" size="sm" icon={Download} onClick={exportCsv} disabled={!filtered.length}>
            Export
          </Button>
          <Button variant="soft" size="sm" icon={PackagePlus} onClick={() => setBillFor({})} disabled={!lists.creditors.length}>
            Record Purchase Bill
          </Button>
          <Button size="sm" icon={Plus} onClick={() => setAdding(true)}>
            Add Supplier
          </Button>
        </div>
      </Card>

      {filtered.length ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((c) => {
            const due = dueInfo(c);
            const pct = c.creditLimit > 0 ? (c.balance / c.creditLimit) * 100 : c.balance > 0 ? 100 : 0;
            return (
              <Card key={c.id} className={cn('p-5 flex flex-col justify-between gap-4', due.state === 'overdue' && 'border-rose-300')}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <span className="px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-bold uppercase">{c.city}</span>
                    <h4 className="text-base font-bold text-slate-900 mt-1.5 truncate" title={c.name}>
                      {c.name}
                    </h4>
                    <p className="text-xs text-slate-500">
                      {c.contact} •{' '}
                      <a href={`tel:${c.phone.replace(/\s/g, '')}`} className="hover:text-amber-700">
                        {c.phone}
                      </a>
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-[11px] text-slate-500 block">Payable Balance</span>
                    <span className="text-lg font-black text-rose-600">{formatLKR(c.balance)}</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] text-slate-500">
                    Due Date: <strong className="text-slate-800">{c.dueDate || '—'}</strong>
                  </span>
                  <span className={cn('px-2.5 py-1 rounded-full border text-[10px] font-bold inline-flex items-center gap-1', DUE_CLASS[due.state])}>
                    <CalendarClock className="w-3 h-3" /> {due.label}
                  </span>
                </div>

                <div>
                  <div className="flex flex-wrap justify-between gap-1 text-[11px] text-slate-500 mb-1">
                    <span>Credit Line Utilization ({Math.round(pct)}%)</span>
                    <span>Supplier Credit Line: {formatLKR(c.creditLimit)}</span>
                  </div>
                  <ProgressBar pct={pct} />
                </div>

                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-end gap-1.5 text-xs">
                  <Button variant="ghost" size="sm" icon={Pencil} onClick={() => setEditing(c)} aria-label={`Edit ${c.name}`}>
                    Edit
                  </Button>
                  <Button variant="secondary" size="sm" icon={FileText} onClick={() => setStatementFor(c)}>
                    Statement
                  </Button>
                  <Button variant="soft" size="sm" icon={PackagePlus} onClick={() => setBillFor({ creditorId: c.id })}>
                    Record Bill
                  </Button>
                  <Button size="sm" icon={Banknote} onClick={() => setPaying(c)} disabled={c.balance <= 0} title={c.balance <= 0 ? 'Nothing payable' : undefined}>
                    Pay Supplier
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon={Truck}
          title={lists.creditors.length ? 'No suppliers match these filters' : 'No suppliers yet'}
          hint={lists.creditors.length ? 'Try another search term or location.' : 'Add your Pettah distributors and overseas importers to track payables and stock-ins.'}
          action={
            lists.creditors.length ? undefined : (
              <Button size="sm" icon={Plus} onClick={() => setAdding(true)}>
                Add Supplier
              </Button>
            )
          }
        />
      )}

      {paying && <SettlementModal partyType="CREDITOR" party={paying} onClose={() => setPaying(null)} />}
      {statementFor && <StatementModal partyType="CREDITOR" party={statementFor} onClose={() => setStatementFor(null)} />}
      {billFor && <SupplierBillModal creditorId={billFor.creditorId} onClose={() => setBillFor(null)} />}
      {adding && <PartyFormModal partyType="CREDITOR" onClose={() => setAdding(false)} />}
      {editing && <PartyFormModal partyType="CREDITOR" creditor={editing} onClose={() => setEditing(null)} />}
    </div>
  );
}
