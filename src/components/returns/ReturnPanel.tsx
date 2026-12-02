'use client';
// Return workflow: per-line return quantities, restock vs quarantine, live
// credit-note value and dealer ledger impact preview.
import React, { useMemo, useState } from 'react';
import { AlertTriangle, Lock, PackageCheck, PackageX, RotateCcw, Search, X } from 'lucide-react';
import type { Debtor, Invoice, ReturnRecord } from '@/lib/types';
import { PAYMENT_LABELS } from '@/lib/types';
import { useTenant } from '@/lib/data/TenantProvider';
import { useUI } from '@/lib/ui/UIProvider';
import { useToast } from '@/components/ui/Toast';
import { Card, EmptyState, SectionHeader, Spinner } from '@/components/ui/primitives';
import { effectiveUnitRefund, returnedQtyByProduct } from '@/lib/pricing';
import { cn, formatDateTime, formatLKR } from '@/lib/format';
import { ModeBadge, StatusBadge, counterShort } from './badges';

const round2 = (n: number) => Math.round(n * 100) / 100;

export function ReturnPanel({
  invoice,
  returns,
  dealer,
  onClear,
  onLookup
}: {
  invoice: Invoice | null;
  returns: ReturnRecord[];
  dealer: Debtor | null;
  onClear: () => void;
  onLookup: (invoiceNo: string) => boolean;
}) {
  const { ops, perms } = useTenant();
  const { openCreditNote } = useUI();
  const { toast, toastError } = useToast();
  const canReturn = perms.isOwner || perms.actions.returns;

  const [lookup, setLookup] = useState('');
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [restock, setRestock] = useState(true);
  const [busy, setBusy] = useState(false);

  const rows = useMemo(() => {
    if (!invoice) return [];
    const already = returnedQtyByProduct(invoice.id, returns);
    return invoice.items.map((item) => {
      const returned = already[item.productId] || 0;
      return {
        item,
        returned,
        remaining: Math.max(0, item.qty - returned),
        unitRefund: round2(effectiveUnitRefund(invoice, item))
      };
    });
  }, [invoice, returns]);

  const totalUnits = rows.reduce((s, r) => s + (quantities[r.item.productId] || 0), 0);
  const creditTotal = Math.round(rows.reduce((s, r) => s + r.unitRefund * (quantities[r.item.productId] || 0), 0));
  const totalRemaining = rows.reduce((s, r) => s + r.remaining, 0);
  const deduct = dealer ? Math.min(creditTotal, Math.max(0, dealer.balance)) : 0;
  const excess = creditTotal - deduct;

  const setQty = (pid: string, value: number, max: number) =>
    setQuantities((q) => ({ ...q, [pid]: Math.max(0, Math.min(max, Math.floor(Number.isFinite(value) ? value : 0))) }));

  const submit = async () => {
    if (!invoice) return;
    const payload = Object.fromEntries(Object.entries(quantities).filter(([, q]) => q > 0));
    if (!Object.keys(payload).length) {
      toast('Enter at least 1 unit quantity to return.', 'warning');
      return;
    }
    setBusy(true);
    try {
      const record = await ops.processReturn({ invoiceId: invoice.id, quantities: payload, restockInventory: restock });
      toast(
        `Credit note ${record.creditNoteNo} issued — ${formatLKR(record.totalCreditNote)} (${restock ? 'restocked to sellable inventory' : 'routed to repair quarantine'})`,
        'success'
      );
      setQuantities({});
      openCreditNote(record);
    } catch (e) {
      toastError(e);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className="p-4 sm:p-5 space-y-4">
      <SectionHeader
        icon={RotateCcw}
        title="Process Wholesale / Retail Return"
        subtitle="Generate a Credit Note and choose whether returned watches go back into sellable stock"
      />

      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (!lookup.trim()) return;
          if (onLookup(lookup.trim())) setLookup('');
          else toast(`Invoice "${lookup.trim()}" was not found.`, 'warning');
        }}
      >
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden />
          <label htmlFor="return-lookup" className="sr-only">
            Find invoice by number
          </label>
          <input
            id="return-lookup"
            value={lookup}
            onChange={(e) => setLookup(e.target.value)}
            placeholder="Enter / scan invoice no (e.g. CW-2026-1042)"
            className="w-full bg-slate-50 border border-slate-300 rounded-xl pl-9 pr-3 py-2 text-xs font-mono text-slate-900 placeholder:font-sans placeholder-slate-400 focus:outline-none focus:border-amber-500 focus:bg-white"
          />
        </div>
        <button type="submit" className="px-3 py-2 rounded-xl bg-white border border-slate-300 hover:bg-amber-50 text-xs font-bold text-slate-800 shadow-2xs">
          Find
        </button>
      </form>

      {!invoice ? (
        <EmptyState icon={RotateCcw} title="No invoice selected" hint="Pick an invoice from the ledger and press “Return”, or look it up by number above." />
      ) : (
        <>
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono font-extrabold text-amber-700">{invoice.invoiceNo}</span>
                <ModeBadge mode={invoice.mode} />
                <StatusBadge status={invoice.status} />
              </div>
              <button type="button" onClick={onClear} className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-200" aria-label="Clear selected invoice">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="font-bold text-slate-900">{invoice.partyName}</p>
            <p className="text-[11px] text-slate-500">
              {formatDateTime(invoice.createdAt)} • {counterShort(invoice.counterId)} • {PAYMENT_LABELS[invoice.paymentMethod]} • Net {formatLKR(invoice.grandTotal)}
              {invoice.cartDiscount > 0 && ` (bill discount ${formatLKR(invoice.cartDiscount)} pro-rated)`}
            </p>
          </div>

          {totalRemaining === 0 ? (
            <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl p-3 font-semibold">
              Every billed unit on this invoice has already been returned. No further credit notes can be issued.
            </div>
          ) : (
            <div className="space-y-2.5">
              {rows.map(({ item, returned, remaining, unitRefund }) => {
                const q = quantities[item.productId] || 0;
                const inputId = `rq-${item.productId}`;
                return (
                  <div
                    key={item.productId}
                    className={cn('border rounded-xl p-3 text-xs space-y-2', q > 0 ? 'bg-amber-50/70 border-amber-300' : 'bg-slate-50 border-slate-200', remaining === 0 && 'opacity-60')}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-bold text-slate-900 truncate" title={item.name}>
                          {item.name}
                        </p>
                        <p className="text-[10px] font-mono text-slate-400">{item.sku}</p>
                      </div>
                      <div className="text-right shrink-0">
                        <span className="text-[9px] uppercase font-bold text-slate-500 block">Refund / unit</span>
                        <span className="font-extrabold text-emerald-700">{formatLKR(unitRefund)}</span>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200">
                      <p className="text-[11px] text-slate-600">
                        Billed <strong className="text-slate-900">{item.qty}</strong> @ {formatLKR(item.unitPrice)}
                        {item.discount > 0 && <> (−{formatLKR(item.discount)})</>} • Returned <strong className={returned ? 'text-rose-600' : 'text-slate-900'}>{returned}</strong> •
                        Remaining <strong className="text-slate-900">{remaining}</strong>
                      </p>
                      <div className="flex items-center gap-1.5">
                        <label htmlFor={inputId} className="text-slate-600 font-medium text-[11px]">
                          Return Qty
                        </label>
                        <input
                          id={inputId}
                          type="number"
                          inputMode="numeric"
                          min={0}
                          max={remaining}
                          value={q || ''}
                          placeholder="0"
                          disabled={remaining === 0 || busy || !canReturn}
                          onChange={(e) => setQty(item.productId, Number(e.target.value), remaining)}
                          className="w-16 bg-white border border-slate-300 rounded-lg px-2 py-1 text-center font-bold text-slate-900 focus:outline-none focus:border-amber-500 disabled:bg-slate-100 disabled:cursor-not-allowed"
                        />
                        <button
                          type="button"
                          disabled={remaining === 0 || busy || !canReturn || q === remaining}
                          onClick={() => setQty(item.productId, remaining, remaining)}
                          className="px-2 py-1 rounded-lg border border-slate-300 bg-white text-[10px] font-bold text-slate-600 hover:bg-slate-100 disabled:opacity-40"
                        >
                          All
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {totalRemaining > 0 && (
            <>
              <label className="flex items-start gap-2 text-xs font-medium text-slate-700 cursor-pointer bg-white border border-slate-200 rounded-xl p-3">
                <input
                  type="checkbox"
                  checked={restock}
                  disabled={busy || !canReturn}
                  onChange={(e) => setRestock(e.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded border-slate-300 accent-amber-600"
                />
                <span>
                  <span className="font-bold text-slate-900">Condition OK — Restore returned units to sellable inventory</span>
                  <span className={cn('flex items-center gap-1 mt-1 text-[11px]', restock ? 'text-emerald-700' : 'text-rose-600')}>
                    {restock ? <PackageCheck className="w-3.5 h-3.5" aria-hidden /> : <PackageX className="w-3.5 h-3.5" aria-hidden />}
                    {restock ? 'Units will be added back to sellable stock.' : 'Defective — units will be routed to repair quarantine (not sellable).'}
                  </span>
                </span>
              </label>

              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-700">Credit Note Total ({totalUnits} pcs)</span>
                  <span className="text-lg font-black text-amber-700" aria-live="polite">
                    {formatLKR(creditTotal)}
                  </span>
                </div>
                {dealer ? (
                  <div className="pt-1.5 border-t border-amber-200 text-[11px] text-slate-600 space-y-0.5">
                    <p className="font-semibold text-slate-800">Debtors ledger impact — {dealer.name}</p>
                    <div className="flex justify-between">
                      <span>Current balance</span>
                      <span className="font-semibold">{formatLKR(dealer.balance)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Credit note deduction</span>
                      <span className="font-semibold text-emerald-700">− {formatLKR(deduct)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Balance after return</span>
                      <span className="font-extrabold text-slate-900">{formatLKR(dealer.balance - deduct)}</span>
                    </div>
                    {excess > 0 && (
                      <p className="text-amber-800 font-semibold pt-1">
                        {formatLKR(excess)} exceeds the outstanding balance — settle the difference as a cash / bank refund.
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="pt-1.5 border-t border-amber-200 text-[11px] text-slate-600">
                    {invoice.partyId
                      ? 'The original dealer is no longer registered — no ledger balance will be adjusted.'
                      : `Walk-in sale: refund ${formatLKR(creditTotal)} to the customer via ${PAYMENT_LABELS[invoice.paymentMethod]} per shop policy.`}
                  </p>
                )}
              </div>

              {!canReturn && (
                <div role="note" className="flex items-start gap-2 text-[11px] text-rose-700 bg-rose-50 border border-rose-200 rounded-xl p-3 font-semibold">
                  <Lock className="w-4 h-4 shrink-0" aria-hidden />
                  Your profile is not allowed to process returns or issue credit notes. Ask the owner to enable “Allow wholesale returns & credit notes” in Users & Roles.
                </div>
              )}

              <button
                type="button"
                onClick={submit}
                disabled={!canReturn || busy || totalUnits === 0}
                className="w-full py-3 rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold text-xs shadow-2xs transition flex items-center justify-center gap-2"
              >
                {busy ? <Spinner className="border-white/40! border-t-white!" /> : <RotateCcw className="w-4 h-4" aria-hidden />}
                {busy ? 'Issuing credit note…' : 'Issue Credit Note & Update Ledger'}
              </button>
              {canReturn && totalUnits === 0 && (
                <p className="text-[10px] text-center text-slate-500 flex items-center justify-center gap-1">
                  <AlertTriangle className="w-3 h-3" aria-hidden /> Enter a return quantity on at least one line.
                </p>
              )}
            </>
          )}
        </>
      )}
    </Card>
  );
}
