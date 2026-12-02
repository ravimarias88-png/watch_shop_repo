'use client';
// Add New Watch SKU + Edit SKU modals.
import React, { useMemo, useState } from 'react';
import { CheckCircle2, Printer, Save, Tag } from 'lucide-react';
import { Button, Field, Input, Modal, Select } from '@/components/ui/primitives';
import { useTenant } from '@/lib/data/TenantProvider';
import { useUI } from '@/lib/ui/UIProvider';
import { useToast } from '@/components/ui/Toast';
import { watchCreateSchema } from '@/lib/schemas';
import { formatLKR } from '@/lib/format';
import { WATCH_CATEGORIES, type WatchCategory, type WatchItem } from '@/lib/types';
import { ImageField, WarrantyField } from './FormFields';

interface WatchFormState {
  brand: string;
  model: string;
  category: WatchCategory;
  sku: string;
  barcode: string;
  costPrice: string;
  wholesalePrice: string;
  retailPrice: string;
  stock: string;
  lowStockThreshold: string;
  warrantyMonths: number;
  imageUrl: string;
}

type FieldErrors = Partial<Record<keyof WatchFormState, string>>;

const emptyForm = (): WatchFormState => ({
  brand: '',
  model: '',
  category: 'MEN',
  sku: '',
  barcode: '',
  costPrice: '',
  wholesalePrice: '',
  retailPrice: '',
  stock: '0',
  lowStockThreshold: '5',
  warrantyMonths: 12,
  imageUrl: ''
});

const toPayload = (f: WatchFormState) => ({
  brand: f.brand.trim(),
  model: f.model.trim(),
  category: f.category,
  sku: f.sku.trim().toUpperCase(),
  barcode: f.barcode.trim(),
  costPrice: f.costPrice === '' ? 0 : Number(f.costPrice),
  wholesalePrice: f.wholesalePrice === '' ? 0 : Number(f.wholesalePrice),
  retailPrice: f.retailPrice === '' ? 0 : Number(f.retailPrice),
  stock: f.stock === '' ? 0 : Number(f.stock),
  lowStockThreshold: f.lowStockThreshold === '' ? 0 : Number(f.lowStockThreshold),
  warrantyMonths: Number(f.warrantyMonths) || 0,
  imageUrl: f.imageUrl.trim()
});

/** Client-side pre-validation with the shared Zod schema → per-field messages. */
function validate(f: WatchFormState): FieldErrors {
  const res = watchCreateSchema.safeParse(toPayload(f));
  if (res.success) return {};
  const errs: FieldErrors = {};
  for (const issue of res.error.issues) {
    const key = issue.path[0] as keyof WatchFormState | undefined;
    if (key && !errs[key]) errs[key] = issue.message;
  }
  return errs;
}

function MarginHint({ cost, wholesale, retail }: { cost: string; wholesale: string; retail: string }) {
  const c = Number(cost);
  const w = Number(wholesale);
  const r = Number(retail);
  if (!(c > 0) || !(w > 0) || !(r > 0)) return null;
  const wm = ((w - c) / w) * 100;
  const rm = ((r - c) / r) * 100;
  return (
    <p className="col-span-full text-[10px] text-slate-500 -mt-1">
      Margins — Wholesale <span className={wm < 0 ? 'text-rose-600 font-bold' : 'text-emerald-700 font-bold'}>{wm.toFixed(1)}%</span> • Retail{' '}
      <span className={rm < 0 ? 'text-rose-600 font-bold' : 'text-amber-700 font-bold'}>{rm.toFixed(1)}%</span>
    </p>
  );
}

function PriceFields({
  form,
  set,
  errors,
  disabled
}: {
  form: WatchFormState;
  set: <K extends keyof WatchFormState>(k: K, v: WatchFormState[K]) => void;
  errors: FieldErrors;
  disabled?: boolean;
}) {
  return (
    <>
      <Field label="Cost Price (LKR) *" error={errors.costPrice}>
        <Input type="number" inputMode="decimal" min={0} step="any" placeholder="2200" value={form.costPrice} disabled={disabled} onChange={(e) => set('costPrice', e.target.value)} />
      </Field>
      <Field label="Wholesale Price (LKR) *" error={errors.wholesalePrice}>
        <Input type="number" inputMode="decimal" min={0} step="any" placeholder="3500" value={form.wholesalePrice} disabled={disabled} onChange={(e) => set('wholesalePrice', e.target.value)} />
      </Field>
      <Field label="Retail Price (LKR) *" error={errors.retailPrice}>
        <Input type="number" inputMode="decimal" min={0} step="any" placeholder="7500" value={form.retailPrice} disabled={disabled} onChange={(e) => set('retailPrice', e.target.value)} />
      </Field>
      <MarginHint cost={form.costPrice} wholesale={form.wholesalePrice} retail={form.retailPrice} />
    </>
  );
}

function useFormState(initial: () => WatchFormState) {
  const [form, setForm] = useState<WatchFormState>(initial);
  const [errors, setErrors] = useState<FieldErrors>({});
  const set = <K extends keyof WatchFormState>(k: K, v: WatchFormState[K]) => {
    setForm((f) => ({ ...f, [k]: v }));
    setErrors((e) => (e[k] ? { ...e, [k]: undefined } : e));
  };
  return { form, setForm, errors, setErrors, set };
}

// ---------------------------------------------------------------------------
// Add New Watch SKU
// ---------------------------------------------------------------------------
export function AddWatchModal({ onClose }: { onClose: () => void }) {
  const { ops } = useTenant();
  const { openBarcode } = useUI();
  const { toast, toastError } = useToast();
  const { form, setForm, errors, setErrors, set } = useFormState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [created, setCreated] = useState<WatchItem | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs = validate(form);
    setErrors(errs);
    if (Object.keys(errs).length) {
      toast('Please fix the highlighted fields.', 'warning');
      return;
    }
    setSaving(true);
    try {
      const watch = await ops.addWatch(toPayload(form));
      toast(`${watch.brand} ${watch.model} saved as ${watch.sku}`);
      setCreated(watch);
    } catch (err) {
      toastError(err);
    } finally {
      setSaving(false);
    }
  };

  if (created) {
    return (
      <Modal open onClose={onClose} title="Watch SKU Created" size="sm">
        <div className="space-y-4 text-xs">
          <div className="flex items-start gap-3 bg-emerald-50 border border-emerald-200 rounded-xl p-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <div className="min-w-0">
              <p className="font-bold text-slate-900 truncate">
                {created.brand} {created.model}
              </p>
              <p className="font-mono text-[11px] text-slate-600 mt-0.5">
                {created.sku} • {created.barcode} • {created.warrantyMonths}M Warranty
              </p>
              <p className="text-[11px] text-slate-600 mt-1">
                Opening stock <strong>{created.stock}</strong> pcs • Retail {formatLKR(created.retailPrice)}
              </p>
            </div>
          </div>
          <p className="text-slate-600">Print the watch-strap thermal barcode label now so the stock can be scanned at the POS counters.</p>
          <div className="grid grid-cols-2 gap-2">
            <Button
              variant="secondary"
              onClick={() => {
                setCreated(null);
                setForm(emptyForm());
              }}
            >
              Add Another
            </Button>
            <Button
              icon={Printer}
              onClick={() => {
                openBarcode(created);
                onClose();
              }}
            >
              Print barcode now
            </Button>
          </div>
          <button type="button" onClick={onClose} className="w-full text-center text-[11px] font-semibold text-slate-500 hover:text-slate-800">
            Done — skip printing
          </button>
        </div>
      </Modal>
    );
  }

  return (
    <Modal open onClose={onClose} title="Add New Watch SKU" subtitle="SKU and barcode are auto-generated when left blank." size="xl">
      <form onSubmit={submit} className="space-y-4 text-xs" noValidate>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="Brand *" error={errors.brand}>
            <Input autoFocus placeholder="e.g. Casio" value={form.brand} onChange={(e) => set('brand', e.target.value)} maxLength={40} />
          </Field>
          <Field label="Category" error={errors.category}>
            <Select value={form.category} onChange={(e) => set('category', e.target.value as WatchCategory)}>
              {WATCH_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Watch Model Name *" error={errors.model} className="sm:col-span-2">
            <Input placeholder="e.g. Men's Silver Chronograph" value={form.model} onChange={(e) => set('model', e.target.value)} maxLength={80} />
          </Field>
          <Field label="SKU (Auto if blank)" error={errors.sku} hint="A–Z, 0–9 and dashes">
            <Input className="font-mono uppercase" placeholder="CW-MN-120" value={form.sku} onChange={(e) => set('sku', e.target.value.toUpperCase())} maxLength={25} />
          </Field>
          <Field label="Barcode (Auto if blank)" error={errors.barcode} hint="4–20 alphanumeric characters">
            <Input className="font-mono" placeholder="8901109" value={form.barcode} onChange={(e) => set('barcode', e.target.value.replace(/\s/g, ''))} maxLength={20} />
          </Field>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-slate-100">
          <PriceFields form={form} set={set} errors={errors} />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-slate-100">
          <Field label="Opening Stock *" error={errors.stock}>
            <Input type="number" min={0} step={1} value={form.stock} onChange={(e) => set('stock', e.target.value)} />
          </Field>
          <Field label="Low-Stock Threshold" error={errors.lowStockThreshold}>
            <Input type="number" min={0} step={1} value={form.lowStockThreshold} onChange={(e) => set('lowStockThreshold', e.target.value)} />
          </Field>
          <WarrantyField value={form.warrantyMonths} onChange={(v) => set('warrantyMonths', v)} error={errors.warrantyMonths} />
        </div>

        <div className="pt-3 border-t border-slate-100">
          <ImageField value={form.imageUrl} onChange={(v) => set('imageUrl', v)} onError={(m) => toast(m, 'error')} alt={`${form.brand} ${form.model}`.trim()} />
        </div>

        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" icon={Tag} disabled={saving}>
            {saving ? 'Saving…' : 'Save Watch & Generate Barcode'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

// ---------------------------------------------------------------------------
// Edit SKU
// ---------------------------------------------------------------------------
export function EditWatchModal({ watch, onClose }: { watch: WatchItem; onClose: () => void }) {
  const { ops, perms } = useTenant();
  const { toast, toastError } = useToast();
  const canEditPrices = perms.isOwner || perms.actions.priceOverride;
  const initial = useMemo<WatchFormState>(
    () => ({
      brand: watch.brand,
      model: watch.model,
      category: watch.category,
      sku: watch.sku,
      barcode: watch.barcode,
      costPrice: String(watch.costPrice),
      wholesalePrice: String(watch.wholesalePrice),
      retailPrice: String(watch.retailPrice),
      stock: String(watch.stock),
      lowStockThreshold: String(watch.lowStockThreshold),
      warrantyMonths: watch.warrantyMonths,
      imageUrl: watch.imageUrl || ''
    }),
    [watch]
  );
  const { form, errors, setErrors, set } = useFormState(() => initial);
  const [saving, setSaving] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    // SKU / barcode / stock are immutable here — validate the editable fields only.
    const errs = validate({ ...form, sku: '', barcode: '', stock: '0' });
    setErrors(errs);
    if (Object.keys(errs).length) {
      toast('Please fix the highlighted fields.', 'warning');
      return;
    }
    const p = toPayload(form);
    const patch: Partial<Omit<WatchItem, 'id' | 'stock'>> = {};
    if (p.brand !== watch.brand) patch.brand = p.brand;
    if (p.model !== watch.model) patch.model = p.model;
    if (p.category !== watch.category) patch.category = p.category;
    if (p.lowStockThreshold !== watch.lowStockThreshold) patch.lowStockThreshold = p.lowStockThreshold;
    if (p.warrantyMonths !== watch.warrantyMonths) patch.warrantyMonths = p.warrantyMonths;
    if (p.imageUrl !== (watch.imageUrl || '')) patch.imageUrl = p.imageUrl;
    if (canEditPrices) {
      if (p.costPrice !== watch.costPrice) patch.costPrice = p.costPrice;
      if (p.wholesalePrice !== watch.wholesalePrice) patch.wholesalePrice = p.wholesalePrice;
      if (p.retailPrice !== watch.retailPrice) patch.retailPrice = p.retailPrice;
    }
    if (!Object.keys(patch).length) {
      toast('No changes to save.', 'info');
      onClose();
      return;
    }
    setSaving(true);
    try {
      await ops.updateWatch(watch.id, patch);
      toast(`${watch.sku} updated`);
      onClose();
    } catch (err) {
      toastError(err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={`Edit SKU — ${watch.sku}`}
      subtitle={<span className="font-mono">Barcode {watch.barcode} • Stock is changed via Stock Adjustment only</span>}
      size="xl"
    >
      <form onSubmit={submit} className="space-y-4 text-xs" noValidate>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="Brand *" error={errors.brand}>
            <Input value={form.brand} onChange={(e) => set('brand', e.target.value)} maxLength={40} />
          </Field>
          <Field label="Category" error={errors.category}>
            <Select value={form.category} onChange={(e) => set('category', e.target.value as WatchCategory)}>
              {WATCH_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Watch Model Name *" error={errors.model} className="sm:col-span-2">
            <Input value={form.model} onChange={(e) => set('model', e.target.value)} maxLength={80} />
          </Field>
        </div>

        <div className="pt-3 border-t border-slate-100 space-y-2">
          {!canEditPrices && (
            <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
              Price editing is locked for your profile. Ask the owner to enable &ldquo;price overrides&rdquo; in Users &amp; Roles.
            </p>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <PriceFields form={form} set={set} errors={errors} disabled={!canEditPrices} />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-slate-100">
          <Field label="Low-Stock Threshold" error={errors.lowStockThreshold}>
            <Input type="number" min={0} step={1} value={form.lowStockThreshold} onChange={(e) => set('lowStockThreshold', e.target.value)} />
          </Field>
          <WarrantyField value={form.warrantyMonths} onChange={(v) => set('warrantyMonths', v)} error={errors.warrantyMonths} />
        </div>

        <div className="pt-3 border-t border-slate-100">
          <ImageField value={form.imageUrl} onChange={(v) => set('imageUrl', v)} onError={(m) => toast(m, 'error')} alt={`${form.brand} ${form.model}`} />
        </div>

        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" icon={Save} disabled={saving}>
            {saving ? 'Saving…' : 'Save Changes'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
