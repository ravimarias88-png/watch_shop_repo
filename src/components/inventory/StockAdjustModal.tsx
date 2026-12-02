'use client';
// Audited stock inflow / outflow adjustment modal.
import React, { useState } from 'react';
import { ArrowDownCircle, ArrowUpCircle, ClipboardCheck } from 'lucide-react';
import { Button, Field, Input, Modal, Segmented, Select, Textarea } from '@/components/ui/primitives';
import { useTenant } from '@/lib/data/TenantProvider';
import { useToast } from '@/components/ui/Toast';
import { cn } from '@/lib/format';
import type { WatchItem } from '@/lib/types';

export const ADJUSTMENT_REASONS = [
  'New Import Shipment',
  'Damaged Stock',
  'Showroom Transfer',
  'Stock Count Correction',
  'Return to Supplier',
  'Other'
] as const;

type Direction = 'IN' | 'OUT';

const DEFAULT_REASON: Record<Direction, (typeof ADJUSTMENT_REASONS)[number]> = {
  IN: 'New Import Shipment',
  OUT: 'Damaged Stock'
};

export function StockAdjustModal({ watch, onClose }: { watch: WatchItem; onClose: () => void }) {
  const { ops, data } = useTenant();
  const { toast, toastError } = useToast();
  const live = data.watches[watch.id] || watch;
  const [direction, setDirection] = useState<Direction>('IN');
  const [qty, setQty] = useState('1');
  const [reason, setReason] = useState<string>(DEFAULT_REASON.IN);
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [touched, setTouched] = useState(false);

  const qtyNum = Number(qty);
  const qtyValid = Number.isInteger(qtyNum) && qtyNum > 0;
  const delta = qtyValid ? (direction === 'IN' ? qtyNum : -qtyNum) : 0;
  const after = live.stock + delta;
  const qtyError = !qtyValid ? 'Enter a whole number of at least 1' : after < 0 ? `Only ${live.stock} pcs in stock` : null;
  const noteError = note.trim().length < 3 ? 'A reason note is mandatory for the audit trail (min 3 chars)' : null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (qtyError || noteError) return;
    setSaving(true);
    try {
      const adj = await ops.adjustStock({ productId: live.id, delta, reason, note: note.trim() });
      toast(`${live.sku}: ${delta > 0 ? '+' : ''}${delta} pcs (${reason}) — now ${adj.stockAfter} in stock`);
      onClose();
    } catch (err) {
      toastError(err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open onClose={onClose} title="Stock Adjustment" subtitle="Every adjustment is written to the audit trail with your name." size="md">
      <form onSubmit={submit} className="space-y-4 text-xs" noValidate>
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-3">
          <p className="font-bold text-slate-900 truncate">
            {live.brand} {live.model}
          </p>
          <p className="font-mono text-[11px] text-slate-500 mt-0.5">
            {live.sku} • {live.barcode}
          </p>
          <div className="mt-2 grid grid-cols-3 gap-2 text-center">
            <div className="bg-white border border-slate-200 rounded-lg py-1.5">
              <span className="block text-[9px] uppercase font-bold text-slate-500">Current</span>
              <span className="text-sm font-extrabold text-slate-900">{live.stock}</span>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg py-1.5">
              <span className="block text-[9px] uppercase font-bold text-slate-500">Change</span>
              <span className={cn('text-sm font-extrabold', delta > 0 ? 'text-emerald-700' : delta < 0 ? 'text-rose-600' : 'text-slate-400')}>
                {delta > 0 ? `+${delta}` : delta}
              </span>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg py-1.5">
              <span className="block text-[9px] uppercase font-bold text-slate-500">After</span>
              <span className={cn('text-sm font-extrabold', after < 0 ? 'text-rose-600' : after <= live.lowStockThreshold ? 'text-amber-700' : 'text-slate-900')}>
                {after}
              </span>
            </div>
          </div>
        </div>

        <div>
          <span className="text-slate-600 font-semibold block mb-1">Direction</span>
          <Segmented<Direction>
            value={direction}
            onChange={(d) => {
              setDirection(d);
              if (reason === DEFAULT_REASON[direction]) setReason(DEFAULT_REASON[d]);
            }}
            options={[
              {
                value: 'IN',
                label: (
                  <span className="inline-flex items-center gap-1 text-emerald-700">
                    <ArrowUpCircle className="w-3.5 h-3.5" /> Inflow
                  </span>
                )
              },
              {
                value: 'OUT',
                label: (
                  <span className="inline-flex items-center gap-1 text-rose-600">
                    <ArrowDownCircle className="w-3.5 h-3.5" /> Outflow
                  </span>
                )
              }
            ]}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="Quantity (pcs) *" error={touched ? qtyError : null}>
            <Input type="number" min={1} step={1} value={qty} onChange={(e) => setQty(e.target.value)} autoFocus />
          </Field>
          <Field label="Reason *">
            <Select value={reason} onChange={(e) => setReason(e.target.value)}>
              {ADJUSTMENT_REASONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        <Field label="Audit Note *" error={touched ? noteError : null} hint="e.g. Shipment ref, damage description, transfer destination">
          <Textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} placeholder="Describe why this stock is being adjusted…" />
        </Field>

        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant={direction === 'IN' ? 'success' : 'primary'} icon={ClipboardCheck} disabled={saving}>
            {saving ? 'Recording…' : 'Record Adjustment'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
