'use client';
// Receive Dealer Payment / Pay Watch Supplier modal.
import React, { useState } from 'react';
import { Banknote, CheckCircle2 } from 'lucide-react';
import { Button, Field, Input, Modal, Segmented } from '@/components/ui/primitives';
import { useTenant } from '@/lib/data/TenantProvider';
import { useToast } from '@/components/ui/Toast';
import { formatLKR } from '@/lib/format';
import type { PartyType } from '@/lib/types';

type SettlementMethod = 'CASH' | 'BANK_TRANSFER' | 'CHEQUE' | 'CARD';
const METHOD_LABELS: Record<SettlementMethod, string> = {
  CASH: 'Cash',
  BANK_TRANSFER: 'Bank Transfer',
  CHEQUE: 'Cheque',
  CARD: 'Card'
};

export function SettlementModal({
  partyType,
  party,
  onClose
}: {
  partyType: PartyType;
  party: { id: string; name: string; balance: number; contact?: string };
  onClose: () => void;
}) {
  const { ops, data } = useTenant();
  const { toast, toastError } = useToast();
  const isDebtor = partyType === 'DEBTOR';
  const live = (isDebtor ? data.debtors[party.id] : data.creditors[party.id]) || party;
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState<SettlementMethod>('CASH');
  const [referenceNo, setReferenceNo] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [touched, setTouched] = useState(false);

  const amt = Number(amount);
  const error =
    amount === '' || !Number.isFinite(amt) || amt <= 0
      ? 'Enter an amount greater than 0'
      : amt > live.balance
      ? `Cannot exceed the outstanding balance of ${formatLKR(live.balance)}`
      : null;
  const remaining = Math.max(0, live.balance - (Number.isFinite(amt) && amt > 0 ? amt : 0));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (error) return;
    setSaving(true);
    try {
      const tx = await ops.recordSettlement({ partyType, partyId: live.id, amount: amt, method, referenceNo: referenceNo.trim(), note: note.trim() });
      toast(`${isDebtor ? 'Received' : 'Paid'} ${formatLKR(tx.amount)} ${isDebtor ? 'from' : 'to'} ${live.name} • Ref ${tx.referenceNo}`);
      onClose();
    } catch (err) {
      toastError(err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open onClose={onClose} title={isDebtor ? 'Receive Dealer Payment' : 'Pay Watch Supplier'} size="sm">
      <form onSubmit={submit} className="space-y-4 text-xs" noValidate>
        <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200">
          <p className="font-bold text-slate-900">{live.name}</p>
          <p className="text-slate-600 mt-0.5">
            {isDebtor ? 'Outstanding Due' : 'Current Payable'}:{' '}
            <span className={isDebtor ? 'text-amber-700 font-extrabold' : 'text-rose-600 font-extrabold'}>{formatLKR(live.balance)}</span>
          </p>
        </div>

        <Field label="Settlement Amount (LKR) *" error={touched ? error : null} hint={!error ? `Balance after: ${formatLKR(remaining)}` : undefined}>
          <div className="flex gap-2">
            <Input
              type="number"
              inputMode="decimal"
              min={1}
              max={live.balance}
              step="any"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="Enter amount..."
              className="font-bold"
              autoFocus
            />
            <Button type="button" variant="soft" size="sm" onClick={() => setAmount(String(live.balance))} disabled={live.balance <= 0} className="shrink-0">
              Full
            </Button>
          </div>
        </Field>

        <div>
          <span className="text-slate-600 font-semibold block mb-1">Payment Method</span>
          <Segmented<SettlementMethod>
            value={method}
            onChange={setMethod}
            options={(Object.keys(METHOD_LABELS) as SettlementMethod[]).map((m) => ({ value: m, label: METHOD_LABELS[m] }))}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label={method === 'CHEQUE' ? 'Cheque No.' : 'Reference No.'} hint="Auto-generated if blank">
            <Input value={referenceNo} onChange={(e) => setReferenceNo(e.target.value)} maxLength={40} className="font-mono" placeholder={isDebtor ? 'RCPT-…' : 'PAY-…'} />
          </Field>
          <Field label="Note">
            <Input value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} placeholder={isDebtor ? 'Dealer payment received' : 'Supplier payment made'} />
          </Field>
        </div>

        <Button type="submit" variant={isDebtor ? 'success' : 'primary'} icon={isDebtor ? CheckCircle2 : Banknote} disabled={saving || live.balance <= 0} className="w-full">
          {saving ? 'Recording…' : 'Confirm Settlement'}
        </Button>
      </form>
    </Modal>
  );
}
