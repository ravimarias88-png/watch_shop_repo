'use client';
// Completed invoices ledger with search, filters, pagination and reprint.
import React, { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { FileSearch, Printer, Receipt, RotateCcw, Search, X } from 'lucide-react';
import type { Invoice, InvoiceStatus, SaleMode } from '@/lib/types';
import { PAYMENT_LABELS } from '@/lib/types';
import { Card, EmptyState, SectionHeader, Segmented, Select } from '@/components/ui/primitives';
import { useUI } from '@/lib/ui/UIProvider';
import { DAY_MS, cn, formatDateTime, formatLKR, startOfDay } from '@/lib/format';
import { ModeBadge, StatusBadge, STATUS_LABELS, counterShort } from './badges';

type ModeFilter = 'ALL' | SaleMode;
type StatusFilter = 'ALL' | InvoiceStatus;
type RangeFilter = 'TODAY' | '7D' | '30D' | 'ALL';

const PAGE = 20;

export function InvoiceLedger({
  invoices,
  counters,
  query,
  onQueryChange,
  selectedId,
  onSelect
}: {
  invoices: Invoice[];
  counters: string[];
  query: string;
  onQueryChange: (q: string) => void;
  selectedId: string | null;
  onSelect: (inv: Invoice) => void;
}) {
  const { openReceipt } = useUI();
  const [mode, setMode] = useState<ModeFilter>('ALL');
  const [status, setStatus] = useState<StatusFilter>('ALL');
  const [counter, setCounter] = useState<string>('ALL');
  const [range, setRange] = useState<RangeFilter>('ALL');
  const [limit, setLimit] = useState(PAGE);
  const deferredQuery = useDeferredValue(query);

  const filtered = useMemo(() => {
    const q = deferredQuery.trim().toLowerCase();
    const today = startOfDay();
    const since = range === 'TODAY' ? today : range === '7D' ? today - 6 * DAY_MS : range === '30D' ? today - 29 * DAY_MS : 0;
    return invoices.filter(
      (inv) =>
        (mode === 'ALL' || inv.mode === mode) &&
        (status === 'ALL' || inv.status === status) &&
        (counter === 'ALL' || inv.counterId === counter) &&
        inv.createdAt >= since &&
        (!q || inv.invoiceNo.toLowerCase().includes(q) || inv.partyName.toLowerCase().includes(q) || (inv.phone || '').toLowerCase().includes(q))
    );
  }, [invoices, deferredQuery, mode, status, counter, range]);

  useEffect(() => setLimit(PAGE), [deferredQuery, mode, status, counter, range]);

  const netTotal = useMemo(() => filtered.reduce((s, i) => s + i.grandTotal, 0), [filtered]);
  const visible = filtered.slice(0, limit);
  const filtersActive = mode !== 'ALL' || status !== 'ALL' || counter !== 'ALL' || range !== 'ALL' || !!query;

  return (
    <Card className="p-4 sm:p-5 space-y-4">
      <SectionHeader
        icon={Receipt}
        title="Completed Invoices & Receipts"
        subtitle={`${filtered.length.toLocaleString()} of ${invoices.length.toLocaleString()} invoices • Net ${formatLKR(netTotal)}`}
        actions={
          filtersActive ? (
            <button
              type="button"
              onClick={() => {
                setMode('ALL');
                setStatus('ALL');
                setCounter('ALL');
                setRange('ALL');
                onQueryChange('');
              }}
              className="text-[11px] font-bold text-slate-500 hover:text-amber-700 flex items-center gap-1"
            >
              <X className="w-3 h-3" aria-hidden /> Reset filters
            </button>
          ) : null
        }
      />

      <div className="space-y-2.5">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden />
          <label htmlFor="invoice-search" className="sr-only">
            Search invoices
          </label>
          <input
            id="invoice-search"
            type="search"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="Search invoice no, customer / dealer or phone…"
            className="w-full bg-slate-50 border border-slate-300 rounded-xl pl-9 pr-3 py-2 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-amber-500 focus:bg-white"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Segmented<ModeFilter>
            value={mode}
            onChange={setMode}
            options={[
              { value: 'ALL', label: 'All' },
              { value: 'WHOLESALE', label: 'Wholesale' },
              { value: 'RETAIL', label: 'Retail' }
            ]}
          />
          <Segmented<RangeFilter>
            value={range}
            onChange={setRange}
            options={[
              { value: 'TODAY', label: 'Today' },
              { value: '7D', label: '7d' },
              { value: '30D', label: '30d' },
              { value: 'ALL', label: 'All' }
            ]}
          />
          <Select aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value as StatusFilter)} className="w-auto! py-1.5">
            <option value="ALL">All statuses</option>
            {(Object.keys(STATUS_LABELS) as InvoiceStatus[]).map((s) => (
              <option key={s} value={s}>
                {STATUS_LABELS[s]}
              </option>
            ))}
          </Select>
          <Select aria-label="Filter by counter" value={counter} onChange={(e) => setCounter(e.target.value)} className="w-auto! py-1.5 max-w-[200px]">
            <option value="ALL">All counters</option>
            {counters.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>
        </div>
      </div>

      {visible.length === 0 ? (
        <EmptyState icon={FileSearch} title="No invoices match these filters" hint="Try widening the date range or clearing the search." />
      ) : (
        <ul className="space-y-2.5" aria-label="Invoices">
          {visible.map((inv) => {
            const selected = inv.id === selectedId;
            const fullyReturned = inv.status === 'RETURNED';
            const pcs = inv.items.reduce((s, i) => s + i.qty, 0);
            return (
              <li
                key={inv.id}
                className={cn(
                  'border rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs transition',
                  selected ? 'bg-amber-50 border-amber-400 ring-1 ring-amber-300' : 'bg-slate-50 border-slate-200 hover:border-slate-300'
                )}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono font-extrabold text-amber-700">{inv.invoiceNo}</span>
                    <ModeBadge mode={inv.mode} />
                    <span className="text-slate-500 text-[11px]" title={inv.counterId}>
                      {counterShort(inv.counterId)}
                    </span>
                  </div>
                  <p className="font-bold text-slate-900 mt-1 truncate" title={inv.partyName}>
                    {inv.partyName}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {formatDateTime(inv.createdAt)} • {PAYMENT_LABELS[inv.paymentMethod] || inv.paymentMethod} • {pcs} pcs
                    {inv.phone && inv.phone !== 'N/A' ? ` • ${inv.phone}` : ''}
                  </p>
                </div>

                <div className="flex items-center gap-2.5 ml-auto">
                  <div className="text-right">
                    <p className="text-sm font-extrabold text-slate-900">{formatLKR(inv.grandTotal)}</p>
                    <StatusBadge status={inv.status} />
                  </div>
                  <button
                    type="button"
                    onClick={() => openReceipt(inv)}
                    className="p-2 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-700"
                    title="Reprint 80mm thermal receipt"
                    aria-label={`Reprint receipt ${inv.invoiceNo}`}
                  >
                    <Printer className="w-4 h-4 text-amber-600" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelect(inv)}
                    disabled={fullyReturned}
                    title={fullyReturned ? 'All billed units have already been returned' : 'Process a return against this invoice'}
                    className={cn(
                      'px-2.5 py-2 rounded-xl border text-[11px] font-bold flex items-center gap-1 transition disabled:opacity-40 disabled:cursor-not-allowed',
                      selected ? 'bg-amber-600 border-amber-600 text-white' : 'bg-white border-amber-300 text-amber-800 hover:bg-amber-50'
                    )}
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden /> Return
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {filtered.length > limit && (
        <div className="text-center">
          <button
            type="button"
            onClick={() => setLimit((l) => l + PAGE)}
            className="px-4 py-2 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-xs font-bold text-slate-700 shadow-2xs"
          >
            Load more ({(filtered.length - limit).toLocaleString()} remaining)
          </button>
        </div>
      )}
    </Card>
  );
}
