'use client';
// Add / edit Debtor (wholesale dealer) and add Creditor (supplier) modal.
import React, { useState } from 'react';
import { Save, UserPlus } from 'lucide-react';
import { Button, Field, Input, Modal } from '@/components/ui/primitives';
import { useTenant } from '@/lib/data/TenantProvider';
import { useToast } from '@/components/ui/Toast';
import { partySchema } from '@/lib/schemas';
import { DAY_MS, toDateKey } from '@/lib/format';
import type { Creditor, Debtor, PartyType } from '@/lib/types';

interface PartyForm {
  name: string;
  contact: string;
  phone: string;
  city: string;
  creditLimit: string;
  dueDate: string;
}
type Errors = Partial<Record<keyof PartyForm, string>>;

export function PartyFormModal({
  partyType,
  debtor,
  creditor,
  onClose
}: {
  partyType: PartyType;
  /** Present when editing an existing dealer. */
  debtor?: Debtor | null;
  /** Present when editing an existing supplier. */
  creditor?: Creditor | null;
  onClose: () => void;
}) {
  const { ops } = useTenant();
  const { toast, toastError } = useToast();
  const isDebtor = partyType === 'DEBTOR';
  const party = isDebtor ? debtor : creditor;
  const editing = !!party;
  const [form, setForm] = useState<PartyForm>(() => ({
    name: party?.name || '',
    contact: party?.contact || '',
    phone: party?.phone || '',
    city: party?.city || '',
    creditLimit: party ? String(party.creditLimit) : '',
    dueDate: isDebtor ? '' : creditor?.dueDate || toDateKey(Date.now() + 30 * DAY_MS)
  }));
  const [errors, setErrors] = useState<Errors>({});
  const [saving, setSaving] = useState(false);

  const set = (k: keyof PartyForm, v: string) => {
    setForm((f) => ({ ...f, [k]: v }));
    setErrors((e) => (e[k] ? { ...e, [k]: undefined } : e));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      name: form.name.trim(),
      contact: form.contact.trim(),
      phone: form.phone.trim(),
      city: form.city.trim(),
      creditLimit: form.creditLimit === '' ? 0 : Number(form.creditLimit),
      ...(isDebtor ? {} : { dueDate: form.dueDate })
    };
    const res = partySchema.safeParse(payload);
    if (!res.success) {
      const errs: Errors = {};
      res.error.issues.forEach((i) => {
        const k = i.path[0] as keyof PartyForm | undefined;
        if (k && !errs[k]) errs[k] = i.message;
      });
      setErrors(errs);
      return;
    }
    if (!isDebtor && !/^\d{4}-\d{2}-\d{2}$/.test(form.dueDate)) {
      setErrors({ dueDate: 'Select the next payment due date' });
      return;
    }
    setSaving(true);
    try {
      if (isDebtor && debtor) {
        await ops.updateDebtor(debtor.id, res.data);
        toast(`${res.data.name} updated`);
      } else if (!isDebtor && creditor) {
        await ops.updateCreditor(creditor.id, res.data);
        toast(`${res.data.name} updated`);
      } else if (isDebtor) {
        const d = await ops.addDebtor(res.data);
        toast(`Dealer ${d.name} (${d.city}) added`);
      } else {
        const c: Creditor = await ops.addCreditor(res.data);
        toast(`Supplier ${c.name} added`);
      }
      onClose();
    } catch (err) {
      toastError(err);
    } finally {
      setSaving(false);
    }
  };

  const title = editing ? `Edit ${isDebtor ? 'Dealer' : 'Supplier'} — ${party?.name}` : isDebtor ? 'Add Wholesale Dealer' : 'Add Watch Supplier';

  return (
    <Modal open onClose={onClose} title={title} subtitle={isDebtor ? 'Island-wide wholesale buyer credit account' : 'Local distributor or overseas watch importer'} size="md">
      <form onSubmit={submit} className="space-y-3 text-xs" noValidate>
        <Field label="Business Name *" error={errors.name}>
          <Input autoFocus value={form.name} onChange={(e) => set('name', e.target.value)} maxLength={80} placeholder={isDebtor ? 'e.g. Kandy Time Centre' : 'e.g. Pettah Watch Importers (Pvt) Ltd'} />
        </Field>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="Contact Person *" error={errors.contact}>
            <Input value={form.contact} onChange={(e) => set('contact', e.target.value)} maxLength={60} placeholder="e.g. Mr. Perera" />
          </Field>
          <Field label="Phone *" error={errors.phone}>
            <Input type="tel" value={form.phone} onChange={(e) => set('phone', e.target.value)} maxLength={24} placeholder="077 123 4567" />
          </Field>
          <Field label={isDebtor ? 'City *' : 'Location / Origin *'} error={errors.city}>
            <Input value={form.city} onChange={(e) => set('city', e.target.value)} maxLength={60} placeholder={isDebtor ? 'e.g. Kurunegala' : 'e.g. Pettah / Dubai'} />
          </Field>
          <Field label={isDebtor ? 'Credit Limit (LKR) *' : 'Supplier Credit Line (LKR)'} error={errors.creditLimit}>
            <Input type="number" inputMode="decimal" min={0} step="any" value={form.creditLimit} onChange={(e) => set('creditLimit', e.target.value)} placeholder="500000" />
          </Field>
          {!isDebtor && (
            <Field label="Next Payment Due Date *" error={errors.dueDate} className="sm:col-span-2">
              <Input type="date" value={form.dueDate} onChange={(e) => set('dueDate', e.target.value)} />
            </Field>
          )}
        </div>
        {editing && debtor && Number(form.creditLimit) < debtor.balance && form.creditLimit !== '' && (
          <p className="text-[11px] text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
            The new limit is below the current outstanding balance — further credit billing will be blocked until payments are received.
          </p>
        )}
        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" icon={editing ? Save : UserPlus} disabled={saving}>
            {saving ? 'Saving…' : editing ? 'Save Changes' : isDebtor ? 'Add Dealer' : 'Add Supplier'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
