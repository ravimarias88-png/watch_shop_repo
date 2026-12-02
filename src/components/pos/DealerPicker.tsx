'use client';
// Island-wide wholesale dealer selector with live balance & credit utilisation.
import React from 'react';
import Link from 'next/link';
import { AlertTriangle, MapPin } from 'lucide-react';
import type { Debtor } from '@/lib/types';
import { ProgressBar } from '@/components/ui/primitives';
import { cn, formatLKR } from '@/lib/format';

export function DealerPicker({
  debtors,
  value,
  onChange,
  billTotal,
  usingCredit,
  disabled
}: {
  debtors: Debtor[];
  value: string | null;
  onChange: (id: string | null) => void;
  billTotal: number;
  usingCredit: boolean;
  disabled?: boolean;
}) {
  const dealer = value ? debtors.find((d) => d.id === value) || null : null;
  const available = dealer ? dealer.creditLimit - dealer.balance : 0;
  const utilPct = dealer && dealer.creditLimit > 0 ? (dealer.balance / dealer.creditLimit) * 100 : dealer && dealer.balance > 0 ? 100 : 0;
  const projectedPct = dealer && dealer.creditLimit > 0 ? ((dealer.balance + (usingCredit ? billTotal : 0)) / dealer.creditLimit) * 100 : 0;
  const exceeds = !!dealer && usingCredit && billTotal > available;

  return (
    <div className="space-y-2">
      <label htmlFor="pos-dealer" className="text-[11px] font-bold text-emerald-700 block">
        Island-Wide Wholesale Buyer / Dealer
      </label>
      {debtors.length === 0 ? (
        <div className="text-[11px] text-slate-600 bg-slate-50 border border-dashed border-slate-300 rounded-xl p-3">
          No dealers registered yet.{' '}
          <Link href="/ledgers/debtors" className="font-bold text-emerald-700 underline">
            Add a dealer in Debtors
          </Link>{' '}
          to bill wholesale.
        </div>
      ) : (
        <select
          id="pos-dealer"
          value={value || ''}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value || null)}
          className={cn(
            'w-full bg-slate-50 border rounded-xl px-3 py-2 text-xs font-medium text-slate-900 focus:outline-none focus:border-emerald-500 focus:bg-white',
            dealer ? 'border-slate-300' : 'border-amber-400'
          )}
        >
          <option value="">— Select dealer —</option>
          {debtors.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name} ({d.city}) — Bal: {formatLKR(d.balance)}
            </option>
          ))}
        </select>
      )}

      {dealer && (
        <div className="bg-emerald-50/60 border border-emerald-200 rounded-xl p-3 space-y-2 text-[11px]">
          <div className="flex items-center justify-between gap-2">
            <span className="font-bold text-slate-900 truncate">{dealer.contact}</span>
            <span className="flex items-center gap-1 text-slate-500 shrink-0">
              <MapPin className="w-3 h-3" aria-hidden /> {dealer.city}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <span className="text-[9px] uppercase font-bold text-slate-500 block">Balance</span>
              <span className="font-extrabold text-rose-600">{formatLKR(dealer.balance)}</span>
            </div>
            <div>
              <span className="text-[9px] uppercase font-bold text-slate-500 block">Credit Limit</span>
              <span className="font-extrabold text-slate-800">{formatLKR(dealer.creditLimit)}</span>
            </div>
            <div className="text-right">
              <span className="text-[9px] uppercase font-bold text-slate-500 block">Available</span>
              <span className={cn('font-extrabold', available > 0 ? 'text-emerald-700' : 'text-rose-600')}>{formatLKR(Math.max(0, available))}</span>
            </div>
          </div>
          <div>
            <ProgressBar pct={utilPct} />
            <div className="flex justify-between mt-1 text-[10px] text-slate-500">
              <span>{utilPct.toFixed(0)}% utilised</span>
              {usingCredit && billTotal > 0 && dealer.creditLimit > 0 && <span>After this bill: {projectedPct.toFixed(0)}%</span>}
            </div>
          </div>
          {exceeds && (
            <p role="alert" className="flex items-start gap-1.5 text-rose-700 font-semibold bg-rose-50 border border-rose-200 rounded-lg p-2">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-px" aria-hidden />
              Credit limit check: this bill ({formatLKR(billTotal)}) exceeds available credit ({formatLKR(Math.max(0, available))}). Reduce the bill or take Cash / Card / Bank Transfer.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
