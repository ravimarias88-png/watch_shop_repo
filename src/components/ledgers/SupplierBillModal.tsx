'use client';
// Record Purchase Bill — stock-in from a supplier. Each line increments the
// watch's sellable stock (with an audit entry and updated cost price) and the
// bill total is added to the supplier's payable balance, in one atomic commit.
import React, { useMemo, useState } from 'react';
import { Info, PackagePlus, Plus, Trash2 } from 'lucide-react';
import { Button, Field, Input, Modal, Select } from '@/components/ui/primitives';
import { useTenant } from '@/lib/data/TenantProvider';
import { useToast } from '@/components/ui/Toast';
import { DAY_MS, formatLKR, formatNumber, toDateKey } from '@/lib/format';

interface BillLine {
  key: number;
  productId: string;
  qty: string;
  unitCost: string;
}

let lineSeq = 0;
const newLine = (): BillLine => ({ key: ++lineSeq, productId: '', qty: '1', unitCost: '' });

const lineTotal = (l: BillLine) => {
  const q = Number(l.qty);
  const c = Number(l.unitCost);
  return Number.isFinite(q) && Number.isFinite(c) && q > 0 && c > 0 ? q * c : 0;
};

export function SupplierBillModal({ creditorId, onClose }: { creditorId?: string; onClose: () => void }) {
  const { lists, data, ops } = useTenant();
  const { toast, toastError } = useToast();
  const [supplierId, setSupplierId] = useState(creditorId || lists.creditors[0]?.id || '');
  const [referenceNo, setReferenceNo] = useState('');
  const [dueDate, setDueDate] = useState(() => toDateKey(Date.now() + 30 * DAY_MS));
  const [lines, setLines] = useState<BillLine[]>(() => [newLine()]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const supplier = data.creditors[supplierId];

  const totals = useMemo(
    () => ({
      amount: lines.reduce((s, l) => s + lineTotal(l), 0),
      units: lines.reduce((s, l) => s + (Number(l.qty) > 0 ? Number(l.qty) : 0), 0)
    }),
    [lines]
  );

  const updateLine = (key: number, patch: Partial<BillLine>) => {
    setError(null);
    setLines((ls) => ls.map((l) => (l.key === key ? { ...l, ...patch } : l)));
  };
  const selectWatch = (key: number, productId: string) => {
    const w = data.watches[productId];
    updateLine(key, { productId, unitCost: w ? String(w.costPrice) : '' });
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supplierId) return setError('Select a supplier.');
    if (referenceNo.trim().length < 2) return setError('Enter the supplier bill number.');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) return setError('Select a payment due date.');
    const filled = lines.filter((l) => l.productId);
    if (!filled.length) return setError('Add at least one watch line.');
    const ids = new Set<string>();
    for (const l of filled) {
      if (ids.has(l.productId)) return setError(`${data.watches[l.productId]?.sku || 'A watch'} appears on more than one line — combine them into one line.`);
      ids.add(l.productId);
      const q = Number(l.qty);
      if (!Number.isInteger(q) || q <= 0) return setError(`Quantity for ${data.watches[l.productId]?.sku} must be a whole number of at least 1.`);
      if (!(Number(l.unitCost) > 0)) return setError(`Unit cost for ${data.watches[l.productId]?.sku} must be greater than 0.`);
    }
    setError(null);
    setSaving(true);
    try {
      const tx = await ops.recordSupplierBill({
        creditorId: supplierId,
        referenceNo: referenceNo.trim(),
        dueDate,
        lines: filled.map((l) => ({ productId: l.productId, qty: Number(l.qty), unitCost: Number(l.unitCost) }))
      });
      toast(`Purchase bill ${tx.referenceNo} recorded — ${formatNumber(totals.units)} pcs stocked in, ${formatLKR(tx.amount)} added to ${supplier?.name || 'supplier'} payable`);
      onClose();
    } catch (err) {
      toastError(err);
    } finally {
      setSaving(false);
    }
  };

  const watchOptions = lists.watches;

  return (
    <Modal open onClose={onClose} title="Record Purchase Bill" subtitle="Supplier stock-in with automatic inventory & payable update" size="4xl">
      <form onSubmit={submit} className="space-y-4 text-xs" noValidate>
        <div className="flex items-start gap-2 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2.5 text-[11px] text-amber-900">
          <Info className="w-4 h-4 shrink-0 mt-px text-amber-600" />
          <p>
            Saving this bill <strong>auto-increments inventory stock</strong> for every watch line (logged as &ldquo;Supplier Purchase&rdquo; in the stock audit trail and
            updating each SKU&apos;s cost price), and <strong>adds the bill total to the supplier&apos;s payable balance</strong> with the due date below — all in one
            atomic update.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Field label="Supplier *">
            <Select value={supplierId} onChange={(e) => setSupplierId(e.target.value)}>
              {!supplierId && <option value="">Select supplier…</option>}
              {lists.creditors.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} — {c.city}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Supplier Bill No. *">
            <Input value={referenceNo} onChange={(e) => setReferenceNo(e.target.value)} maxLength={40} className="font-mono" placeholder="e.g. PWI-2026-0912" />
          </Field>
          <Field label="Payment Due Date *">
            <Input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
          </Field>
        </div>

        {supplier && (
          <p className="text-[11px] text-slate-500">
            Current payable <strong className="text-rose-600">{formatLKR(supplier.balance)}</strong> • after this bill{' '}
            <strong className="text-rose-700">{formatLKR(supplier.balance + totals.amount)}</strong>
            {supplier.creditLimit > 0 && supplier.balance + totals.amount > supplier.creditLimit && (
              <span className="ml-1 font-bold text-rose-700">(exceeds credit line of {formatLKR(supplier.creditLimit)})</span>
            )}
          </p>
        )}

        <div className="border border-slate-200 rounded-xl overflow-hidden">
          <div className="hidden sm:grid grid-cols-[1fr_90px_130px_130px_36px] gap-2 bg-slate-50 px-3 py-2 text-[10px] uppercase font-bold text-slate-500">
            <span>Watch (SKU)</span>
            <span className="text-right">Qty</span>
            <span className="text-right">Unit Cost (LKR)</span>
            <span className="text-right">Line Total</span>
            <span className="sr-only">Remove</span>
          </div>
          <div className="divide-y divide-slate-100">
            {lines.map((l, idx) => {
              const taken = new Set(lines.filter((o) => o.key !== l.key && o.productId).map((o) => o.productId));
              const w = data.watches[l.productId];
              return (
                <div key={l.key} className="grid grid-cols-2 sm:grid-cols-[1fr_90px_130px_130px_36px] gap-2 px-3 py-2 items-center">
                  <div className="col-span-2 sm:col-span-1 min-w-0">
                    <Select aria-label={`Watch for line ${idx + 1}`} value={l.productId} onChange={(e) => selectWatch(l.key, e.target.value)} className="font-mono">
                      <option value="">Select watch…</option>
                      {watchOptions.map((o) => (
                        <option key={o.id} value={o.id} disabled={taken.has(o.id)}>
                          {o.sku} — {o.brand} {o.model}
                        </option>
                      ))}
                    </Select>
                    {w && (
                      <span className="text-[10px] text-slate-400 mt-0.5 block">
                        In stock {w.stock} • last cost {formatLKR(w.costPrice)}
                      </span>
                    )}
                  </div>
                  <Input aria-label={`Quantity for line ${idx + 1}`} type="number" min={1} step={1} value={l.qty} onChange={(e) => updateLine(l.key, { qty: e.target.value })} className="text-right" />
                  <Input
                    aria-label={`Unit cost for line ${idx + 1}`}
                    type="number"
                    min={0}
                    step="any"
                    inputMode="decimal"
                    value={l.unitCost}
                    onChange={(e) => updateLine(l.key, { unitCost: e.target.value })}
                    className="text-right"
                    placeholder="0"
                  />
                  <span className="text-right font-extrabold text-slate-900 whitespace-nowrap">{formatLKR(lineTotal(l))}</span>
                  <button
                    type="button"
                    onClick={() => setLines((ls) => (ls.length > 1 ? ls.filter((x) => x.key !== l.key) : [newLine()]))}
                    className="justify-self-end p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                    aria-label={`Remove line ${idx + 1}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 px-3 py-2.5 border-t border-slate-200">
            <Button type="button" variant="soft" size="sm" icon={Plus} onClick={() => setLines((ls) => [...ls, newLine()])} disabled={lines.length >= watchOptions.length}>
              Add Line
            </Button>
            <div className="text-right">
              <span className="text-[10px] uppercase font-bold text-slate-500 block">
                Bill Total • {formatNumber(totals.units)} pcs
              </span>
              <span className="text-base font-black text-rose-600">{formatLKR(totals.amount)}</span>
            </div>
          </div>
        </div>

        {error && <p className="text-[11px] font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2" role="alert">{error}</p>}

        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" icon={PackagePlus} disabled={saving || !lists.creditors.length}>
            {saving ? 'Recording…' : 'Record Bill & Stock-In'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
