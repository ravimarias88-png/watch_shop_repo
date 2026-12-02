'use client';
// Debtors — island-wide wholesale dealer credit accounts.
import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { AlertTriangle, Download, FileText, HandCoins, MapPin, Pencil, Search, UserPlus, Users, X } from 'lucide-react';
import { Badge, Button, Card, EmptyState, ProgressBar, Select, Toggle } from '@/components/ui/primitives';
import { useTenant } from '@/lib/data/TenantProvider';
import { cn, DAY_MS, downloadCSV, formatDateTime, formatLKR, relativeTime, todayKey } from '@/lib/format';
import type { Debtor } from '@/lib/types';
import { LedgerTabs } from './LedgerTabs';
import { SettlementModal } from './SettlementModal';
import { StatementModal } from './StatementModal';
import { PartyFormModal } from './PartyFormModal';

type SortKey = 'name' | 'balance' | 'utilisation' | 'activity';

interface DebtorMeta {
  pct: number;
  overdue: boolean;
  idleDays: number;
  reason: string | null;
}

export function DebtorsView() {
  const { lists, data } = useTenant();
  const params = useSearchParams();
  const qParam = params.get('q') || '';
  const [search, setSearch] = useState(qParam);
  const [city, setCity] = useState('');
  const [overdueOnly, setOverdueOnly] = useState(false);
  const [sort, setSort] = useState<SortKey>('name');
  const [paying, setPaying] = useState<Debtor | null>(null);
  const [statementFor, setStatementFor] = useState<Debtor | null>(null);
  const [editing, setEditing] = useState<Debtor | null>(null);
  const [adding, setAdding] = useState(false);

  useEffect(() => setSearch(qParam), [qParam]);

  const creditDays = data.settings.debtorCreditDays || 30;

  const meta = useMemo(() => {
    const now = Date.now();
    const map = new Map<string, DebtorMeta>();
    lists.debtors.forEach((d) => {
      const pct = d.creditLimit > 0 ? (d.balance / d.creditLimit) * 100 : d.balance > 0 ? 100 : 0;
      const idleDays = Math.floor((now - d.lastActivity) / DAY_MS);
      const stale = d.balance > 0 && now - d.lastActivity > creditDays * DAY_MS;
      const nearLimit = d.balance > 0 && pct >= 90;
      map.set(d.id, {
        pct,
        idleDays,
        overdue: stale || nearLimit,
        reason: nearLimit ? `${Math.round(pct)}% of limit used` : stale ? `No activity for ${idleDays} days` : null
      });
    });
    return map;
  }, [lists.debtors, creditDays]);

  const cities = useMemo(() => Array.from(new Set(lists.debtors.map((d) => d.city).filter(Boolean))).sort(), [lists.debtors]);

  const stats = useMemo(() => {
    let receivables = 0;
    let overdue = 0;
    let overdueAmount = 0;
    lists.debtors.forEach((d) => {
      receivables += d.balance;
      if (meta.get(d.id)?.overdue) {
        overdue += 1;
        overdueAmount += d.balance;
      }
    });
    return { receivables, overdue, overdueAmount };
  }, [lists.debtors, meta]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const qDigits = q.replace(/\s/g, '');
    const rows = lists.debtors.filter((d) => {
      if (city && d.city !== city) return false;
      if (overdueOnly && !meta.get(d.id)?.overdue) return false;
      if (!q) return true;
      return d.name.toLowerCase().includes(q) || d.contact.toLowerCase().includes(q) || d.phone.replace(/\s/g, '').includes(qDigits) || d.city.toLowerCase().includes(q);
    });
    const sorted = [...rows];
    if (sort === 'balance') sorted.sort((a, b) => b.balance - a.balance);
    else if (sort === 'utilisation') sorted.sort((a, b) => (meta.get(b.id)?.pct || 0) - (meta.get(a.id)?.pct || 0));
    else if (sort === 'activity') sorted.sort((a, b) => a.lastActivity - b.lastActivity);
    else sorted.sort((a, b) => a.name.localeCompare(b.name));
    return sorted;
  }, [lists.debtors, search, city, overdueOnly, sort, meta]);

  const exportCsv = () =>
    downloadCSV(
      `debtors-${todayKey()}.csv`,
      ['Dealer', 'Contact', 'Phone', 'City', 'Credit Limit (LKR)', 'Outstanding (LKR)', 'Available Credit (LKR)', 'Utilisation %', 'Last Activity', 'Status'],
      filtered.map((d) => {
        const m = meta.get(d.id);
        return [d.name, d.contact, d.phone, d.city, d.creditLimit, d.balance, Math.max(0, d.creditLimit - d.balance), Math.round(m?.pct || 0), formatDateTime(d.lastActivity), m?.overdue ? 'OVERDUE' : 'OK'];
      })
    );

  return (
    <div className="space-y-4">
      <LedgerTabs />

      <Card className="p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-slate-900">Debtors — Island-Wide Wholesale Buyer Credits</h3>
          <p className="text-xs text-slate-500">Track dealer credit limits, outstanding balances, and record partial or full settlements</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="px-4 py-2 rounded-xl bg-amber-50 border border-amber-200 text-xs font-extrabold text-amber-900">Total Receivables: {formatLKR(stats.receivables)}</div>
          <button
            type="button"
            onClick={() => setOverdueOnly((v) => !v)}
            aria-pressed={overdueOnly}
            className={cn(
              'px-3 py-2 rounded-xl border text-xs font-extrabold inline-flex items-center gap-1.5 transition',
              stats.overdue ? 'bg-rose-50 border-rose-200 text-rose-700 hover:bg-rose-100' : 'bg-emerald-50 border-emerald-200 text-emerald-800'
            )}
            title={`Overdue = no activity for more than ${creditDays} days, or ≥90% of credit limit used`}
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            {stats.overdue ? `${stats.overdue} Overdue • ${formatLKR(stats.overdueAmount)}` : 'No overdue dealers'}
          </button>
          <Button icon={UserPlus} onClick={() => setAdding(true)}>
            Add Dealer
          </Button>
        </div>
      </Card>

      <Card className="p-3 flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[200px] max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" aria-hidden />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search dealer, contact, phone or city..."
            aria-label="Search dealers"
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
          <label htmlFor="debtor-city" className="sr-only">
            Filter by city
          </label>
          <div className="w-40">
            <Select id="debtor-city" value={city} onChange={(e) => setCity(e.target.value)}>
              <option value="">All cities</option>
              {cities.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
          </div>
        </div>
        <label htmlFor="debtor-sort" className="sr-only">
          Sort dealers
        </label>
        <div className="w-48">
          <Select id="debtor-sort" value={sort} onChange={(e) => setSort(e.target.value as SortKey)}>
            <option value="name">Sort: Name</option>
            <option value="balance">Sort: Highest balance</option>
            <option value="utilisation">Sort: Credit utilisation</option>
            <option value="activity">Sort: Longest idle</option>
          </Select>
        </div>
        <div className="flex items-center gap-2 px-1">
          <Toggle checked={overdueOnly} onChange={setOverdueOnly} label="Show overdue dealers only" />
          <span className="text-[11px] font-bold text-slate-600">Overdue only</span>
        </div>
        <Button variant="secondary" size="sm" icon={Download} onClick={exportCsv} disabled={!filtered.length} className="ml-auto">
          Export
        </Button>
      </Card>

      {filtered.length ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((d) => {
            const m: DebtorMeta = meta.get(d.id) || { pct: 0, overdue: false, idleDays: 0, reason: null };
            const available = d.creditLimit - d.balance;
            return (
              <Card key={d.id} className={cn('p-5 flex flex-col justify-between gap-4', m.overdue && 'border-rose-200')}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-bold uppercase">{d.city} Dealer</span>
                      {m.overdue && (
                        <Badge tone="rose">
                          <AlertTriangle className="w-3 h-3" /> Overdue
                        </Badge>
                      )}
                    </div>
                    <h4 className="text-base font-bold text-slate-900 mt-1.5 truncate" title={d.name}>
                      {d.name}
                    </h4>
                    <p className="text-xs text-slate-500">
                      {d.contact} •{' '}
                      <a href={`tel:${d.phone.replace(/\s/g, '')}`} className="hover:text-amber-700">
                        {d.phone}
                      </a>
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-[11px] text-slate-500 block">Outstanding Due</span>
                    <span className="text-lg font-black text-amber-700">{formatLKR(d.balance)}</span>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-[11px] text-slate-500 mb-1">
                    <span>Credit Limit Utilization ({Math.round(m.pct)}%)</span>
                    <span>Limit: {formatLKR(d.creditLimit)}</span>
                  </div>
                  <ProgressBar pct={m.pct} />
                  <div className="flex flex-wrap justify-between gap-1 text-[11px] mt-1">
                    <span className={available > 0 ? 'text-emerald-700 font-semibold' : 'text-rose-600 font-bold'}>
                      {available >= 0 ? `Available credit: ${formatLKR(available)}` : `Over limit by ${formatLKR(-available)}`}
                    </span>
                    {m.reason && <span className="text-rose-600 font-semibold">{m.reason}</span>}
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="text-slate-400" title={formatDateTime(d.lastActivity)}>
                    Last Activity: {relativeTime(d.lastActivity)}
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Button variant="ghost" size="sm" icon={Pencil} onClick={() => setEditing(d)} aria-label={`Edit ${d.name}`}>
                      Edit
                    </Button>
                    <Button variant="secondary" size="sm" icon={FileText} onClick={() => setStatementFor(d)}>
                      Statement
                    </Button>
                    <Button variant="success" size="sm" icon={HandCoins} onClick={() => setPaying(d)} disabled={d.balance <= 0} title={d.balance <= 0 ? 'No outstanding balance' : undefined}>
                      Receive Payment
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon={Users}
          title={lists.debtors.length ? 'No dealers match these filters' : 'No wholesale dealers yet'}
          hint={lists.debtors.length ? 'Try another search term or city.' : 'Add your island-wide wholesale buyers to enable credit billing at the POS.'}
          action={
            lists.debtors.length ? undefined : (
              <Button size="sm" icon={UserPlus} onClick={() => setAdding(true)}>
                Add Dealer
              </Button>
            )
          }
        />
      )}

      {paying && <SettlementModal partyType="DEBTOR" party={paying} onClose={() => setPaying(null)} />}
      {statementFor && <StatementModal partyType="DEBTOR" party={statementFor} onClose={() => setStatementFor(null)} />}
      {editing && <PartyFormModal partyType="DEBTOR" debtor={editing} onClose={() => setEditing(null)} />}
      {adding && <PartyFormModal partyType="DEBTOR" onClose={() => setAdding(false)} />}
    </div>
  );
}
