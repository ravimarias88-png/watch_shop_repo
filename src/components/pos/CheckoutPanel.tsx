'use client';
// Right-hand checkout panel: tier toggle, customer / dealer binding, cart
// lines, discounts, totals, payment method and the Complete Sale action.
import React, { useEffect, useState } from 'react';
import { Banknote, BookOpen, Building2, CreditCard, Lock, Printer, Store, Trash, UserCheck } from 'lucide-react';
import type { PaymentMethod, SaleMode } from '@/lib/types';
import { PAYMENT_LABELS } from '@/lib/types';
import { useTenant } from '@/lib/data/TenantProvider';
import { useUI } from '@/lib/ui/UIProvider';
import { usePos } from '@/lib/pos/PosProvider';
import { useToast } from '@/components/ui/Toast';
import type { CartTotals } from '@/lib/pricing';
import { Spinner } from '@/components/ui/primitives';
import { cn, formatLKR } from '@/lib/format';
import { CartLineRow } from './CartLineRow';
import { DealerPicker } from './DealerPicker';

const PAYMENT_OPTIONS: Array<{ id: PaymentMethod; short: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'CASH', short: 'Cash', icon: Banknote },
  { id: 'CARD', short: 'Card', icon: CreditCard },
  { id: 'BANK_TRANSFER', short: 'Bank', icon: Building2 },
  { id: 'CREDIT', short: 'Credit', icon: BookOpen }
];

export function CheckoutPanel({
  totals,
  submitting,
  onSubmit,
  onRefocus
}: {
  totals: CartTotals;
  submitting: boolean;
  onSubmit: () => void;
  onRefocus: () => void;
}) {
  const { data, lists, perms } = useTenant();
  const { activeCounter } = useUI();
  const { activeBill: bill, setMode, setPaymentMethod, updateBill, setLineQty, updateLine, removeLine, clearBill } = usePos();
  const { toast } = useToast();
  const [confirmClear, setConfirmClear] = useState(false);

  const canDiscount = perms.isOwner || perms.actions.discounts;
  const canOverride = perms.isOwner || perms.actions.priceOverride;
  const canCredit = perms.isOwner || perms.actions.creditBilling;
  const isWholesale = bill.mode === 'WHOLESALE';
  const creditDisabled = !isWholesale || !canCredit;

  // Keep the payment method valid for the current tier & permission profile
  useEffect(() => {
    if (bill.paymentMethod === 'CREDIT' && creditDisabled) setPaymentMethod('CASH');
  }, [bill.paymentMethod, creditDisabled, setPaymentMethod]);

  useEffect(() => {
    if (!confirmClear) return;
    const t = setTimeout(() => setConfirmClear(false), 3000);
    return () => clearTimeout(t);
  }, [confirmClear]);

  const dealer = isWholesale && bill.debtorId ? data.debtors[bill.debtorId] : undefined;
  const available = dealer ? dealer.creditLimit - dealer.balance : 0;
  const creditExceeded = isWholesale && bill.paymentMethod === 'CREDIT' && !!dealer && totals.grandTotal > available;
  const counterShort = activeCounter.split(' - ')[0];

  const switchMode = (mode: SaleMode) => {
    if (mode === bill.mode) return;
    setMode(mode);
    if (bill.lines.length) toast(`${mode === 'WHOLESALE' ? 'Wholesale dealer' : 'Retail walk-in'} rates applied to ${bill.lines.length} line${bill.lines.length === 1 ? '' : 's'}.`, 'info');
  };

  const blockedReason = !bill.lines.length
    ? 'Add at least one watch'
    : isWholesale && !bill.debtorId
    ? 'Select a dealer'
    : null;

  return (
    <div id="pos-checkout" className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-sm flex flex-col gap-4 lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto">
      <div>
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-sm font-bold text-slate-900">
            {bill.label} <span className="text-slate-400 font-medium">• {counterShort}</span>
          </h2>
          {bill.lines.length > 0 && (
            <button
              type="button"
              disabled={submitting}
              onClick={() => {
                if (!confirmClear) return setConfirmClear(true);
                clearBill();
                setConfirmClear(false);
                toast(`${bill.label} cleared.`, 'info');
                onRefocus();
              }}
              className={cn(
                'text-[11px] font-bold px-2 py-1 rounded-lg flex items-center gap-1 transition disabled:opacity-40',
                confirmClear ? 'bg-rose-600 text-white' : 'text-slate-500 hover:text-rose-600 hover:bg-rose-50'
              )}
            >
              <Trash className="w-3 h-3" aria-hidden /> {confirmClear ? 'Tap again to clear' : 'Clear bill'}
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 gap-1.5 bg-slate-100 p-1 rounded-xl border border-slate-200" role="radiogroup" aria-label="Sale mode">
          <button
            type="button"
            role="radio"
            aria-checked={!isWholesale}
            disabled={submitting}
            onClick={() => switchMode('RETAIL')}
            className={cn(
              'py-2.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition',
              !isWholesale ? 'bg-amber-600 text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
            )}
          >
            <Store className="w-4 h-4" aria-hidden /> Retail (Walk-in)
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={isWholesale}
            disabled={submitting}
            onClick={() => switchMode('WHOLESALE')}
            className={cn(
              'py-2.5 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition',
              isWholesale ? 'bg-emerald-600 text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'
            )}
          >
            <UserCheck className="w-4 h-4" aria-hidden /> Wholesale (Dealer)
          </button>
        </div>

        <div className="mt-3.5">
          {isWholesale ? (
            <DealerPicker
              debtors={lists.debtors}
              value={bill.debtorId}
              onChange={(id) => updateBill({ debtorId: id })}
              billTotal={totals.grandTotal}
              usingCredit={bill.paymentMethod === 'CREDIT'}
              disabled={submitting}
            />
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <label className="block">
                <span className="text-[11px] font-semibold text-slate-600 block mb-1">Customer Name</span>
                <input
                  type="text"
                  value={bill.customerName}
                  maxLength={80}
                  onChange={(e) => updateBill({ customerName: e.target.value })}
                  onFocus={(e) => e.currentTarget.value === 'Walk-in Customer' && e.currentTarget.select()}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-amber-500 focus:bg-white"
                />
              </label>
              <label className="block">
                <span className="text-[11px] font-semibold text-slate-600 block mb-1">Mobile (Warranty)</span>
                <input
                  type="tel"
                  inputMode="tel"
                  placeholder="07X XXX XXXX"
                  maxLength={20}
                  value={bill.customerPhone}
                  onChange={(e) => updateBill({ customerPhone: e.target.value.replace(/[^\d+\s-]/g, '') })}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-amber-500 focus:bg-white"
                />
              </label>
            </div>
          )}
        </div>

        <div className="mt-4 space-y-2.5 max-h-[22rem] overflow-y-auto pr-1" aria-label="Bill lines">
          {bill.lines.length === 0 ? (
            <div className="text-center py-10 border border-dashed border-slate-300 rounded-xl bg-slate-50">
              <p className="text-xs text-slate-500">Cart is empty. Scan a barcode or click any watch card.</p>
            </div>
          ) : (
            bill.lines.map((line) => (
              <CartLineRow
                key={line.productId}
                line={line}
                watch={data.watches[line.productId]}
                mode={bill.mode}
                canDiscount={canDiscount}
                canOverride={canOverride}
                disabled={submitting}
                onQty={(q) => setLineQty(line.productId, q)}
                onUpdate={(patch) => updateLine(line.productId, patch)}
                onRemove={() => {
                  removeLine(line.productId);
                  onRefocus();
                }}
              />
            ))
          )}
        </div>
      </div>

      <div className="pt-4 border-t border-slate-200 space-y-3">
        <label className="flex items-center justify-between gap-3 text-xs">
          <span className="font-medium text-slate-600 flex items-center gap-1">
            Overall Bill Discount (LKR)
            {!canDiscount && <Lock className="w-3 h-3 text-slate-400" aria-label="Locked" />}
          </span>
          <input
            type="number"
            inputMode="numeric"
            min={0}
            max={totals.subtotal}
            step={100}
            value={bill.cartDiscount || ''}
            placeholder="0"
            disabled={!canDiscount || submitting || !bill.lines.length}
            title={canDiscount ? undefined : 'Discounts are not enabled for your profile'}
            onChange={(e) => {
              const n = Number(e.target.value);
              updateBill({ cartDiscount: Number.isFinite(n) && n > 0 ? Math.min(n, totals.subtotal) : 0 });
            }}
            className="w-28 bg-slate-50 border border-slate-300 rounded-lg px-2.5 py-1 text-right font-semibold text-slate-900 focus:outline-none focus:border-amber-500 disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed"
          />
        </label>

        <dl className="text-[11px] text-slate-600 space-y-1">
          <div className="flex justify-between">
            <dt>Gross ({bill.mode === 'WHOLESALE' ? 'wholesale' : 'retail'} tier)</dt>
            <dd className="font-semibold text-slate-800">{formatLKR(totals.gross)}</dd>
          </div>
          {totals.lineDiscounts > 0 && (
            <div className="flex justify-between">
              <dt>Line discounts</dt>
              <dd className="font-semibold text-rose-600">− {formatLKR(totals.lineDiscounts)}</dd>
            </div>
          )}
          {totals.cartDiscount > 0 && (
            <div className="flex justify-between">
              <dt>Bill discount</dt>
              <dd className="font-semibold text-rose-600">− {formatLKR(totals.cartDiscount)}</dd>
            </div>
          )}
        </dl>

        <div className="flex items-center justify-between">
          <span className="text-sm font-bold text-slate-700">Net Payable ({totals.totalItems} pcs)</span>
          <span className="text-xl font-black text-emerald-700" aria-live="polite">
            {formatLKR(totals.grandTotal)}
          </span>
        </div>

        <div className="grid grid-cols-4 gap-1.5 text-[11px]" role="radiogroup" aria-label="Payment method">
          {PAYMENT_OPTIONS.map((pm) => {
            const Icon = pm.icon;
            const disabled = submitting || (pm.id === 'CREDIT' && creditDisabled);
            const active = bill.paymentMethod === pm.id;
            return (
              <button
                key={pm.id}
                type="button"
                role="radio"
                aria-checked={active}
                aria-label={PAYMENT_LABELS[pm.id]}
                disabled={disabled}
                title={
                  pm.id === 'CREDIT' && creditDisabled
                    ? !isWholesale
                      ? 'Debtor Credit is only available for wholesale dealer bills'
                      : 'Credit billing is not enabled for your profile'
                    : PAYMENT_LABELS[pm.id]
                }
                onClick={() => setPaymentMethod(pm.id)}
                className={cn(
                  'py-2 px-1 rounded-xl border font-bold flex flex-col items-center gap-1 transition disabled:opacity-40 disabled:cursor-not-allowed',
                  active ? 'bg-amber-50 border-amber-500 text-amber-900' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                )}
              >
                <Icon className="w-3.5 h-3.5" aria-hidden />
                <span>{pm.short}</span>
              </button>
            );
          })}
        </div>

        {creditExceeded && (
          <p role="alert" className="text-[11px] font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-lg p-2">
            Credit limit check failed: {formatLKR(totals.grandTotal)} exceeds {dealer?.name}&apos;s available credit of {formatLKR(Math.max(0, available))}.
          </p>
        )}

        <button
          type="button"
          disabled={!!blockedReason || submitting}
          onClick={onSubmit}
          aria-keyshortcuts="F9"
          className="w-full py-3.5 rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-40 disabled:cursor-not-allowed text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-sm transition"
        >
          {submitting ? <Spinner className="border-white/40! border-t-white!" /> : <Printer className="w-4 h-4" aria-hidden />}
          {submitting ? 'Completing sale…' : `Complete Sale & Print Invoice (${counterShort})`}
        </button>
        {blockedReason && bill.lines.length > 0 && <p className="text-[10px] text-center text-amber-700 font-semibold">{blockedReason} to complete this bill.</p>}
      </div>
    </div>
  );
}
