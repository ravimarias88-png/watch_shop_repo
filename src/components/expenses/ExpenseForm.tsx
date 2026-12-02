'use client';
// Quick expense entry form → ops.addExpense (Zod-validated, permission-checked).
import React, { useEffect, useRef, useState } from 'react';
import { PlusCircle } from 'lucide-react';
import { useTenant } from '@/lib/data/TenantProvider';
import { useToast } from '@/components/ui/Toast';
import { Button, Card, Field, Input, Select, Spinner } from '@/components/ui/primitives';
import { expenseSchema } from '@/lib/schemas';
import { EXPENSE_CATEGORIES, type ExpenseCategory } from '@/lib/types';
import { cn, formatLKR } from '@/lib/format';
import { CATEGORY_STYLE } from './expenseUtils';

type FieldKey = 'title' | 'category' | 'amount' | 'date';

const QUICK_PICKS: Array<{ title: string; category: ExpenseCategory }> = [
  { title: 'Courier charges to Kandy dealer', category: 'Logistics & Courier' },
  { title: 'Staff lunch & tea batta', category: 'Staff Welfare & Batta' },
  { title: '80mm thermal paper rolls', category: 'Packaging & Thermal Rolls' },
  { title: 'Electricity bill (CEB)', category: 'Utilities & Rent' },
  { title: 'Showcase glass & light repair', category: 'Shop Maintenance' }
];

export function ExpenseForm({ todayKey }: { todayKey: string }) {
  const { ops } = useTenant();
  const { toast, toastError } = useToast();
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>(EXPENSE_CATEGORIES[0]);
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(todayKey);
  const [errors, setErrors] = useState<Partial<Record<FieldKey, string>>>({});
  const [busy, setBusy] = useState(false);

  // Midnight rollover: keep the default date on "today" unless the user picked another day.
  const prevToday = useRef(todayKey);
  useEffect(() => {
    const prev = prevToday.current;
    prevToday.current = todayKey;
    setDate((d) => (d === prev ? todayKey : d));
  }, [todayKey]);

  const clearError = (k: FieldKey) => setErrors((e) => (e[k] ? { ...e, [k]: undefined } : e));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const candidate = { title, category, amount: amount === '' ? NaN : Number(amount), date };
    const parsed = expenseSchema.safeParse(candidate);
    if (!parsed.success) {
      const next: Partial<Record<FieldKey, string>> = {};
      parsed.error.issues.forEach((i) => {
        const k = i.path[0] as FieldKey | undefined;
        if (k && !next[k]) next[k] = k === 'amount' ? 'Enter an amount greater than 0' : i.message;
      });
      setErrors(next);
      return;
    }
    setBusy(true);
    try {
      const saved = await ops.addExpense(parsed.data);
      toast(`Expense recorded: ${saved.title} (${formatLKR(saved.amount)})`);
      setTitle('');
      setAmount('');
      setErrors({});
    } catch (err) {
      toastError(err);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className="p-5">
      <form onSubmit={submit} noValidate className="space-y-3 text-xs" aria-label="Record shop expense">
        <div>
          <h4 className="text-sm font-bold text-slate-900">Record Shop Expense</h4>
          <p className="text-[11px] text-slate-500 mt-0.5">Quick entry for daily Pettah shop running costs.</p>
        </div>

        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1.5">Quick picks</span>
          <div className="flex flex-wrap gap-1.5">
            {QUICK_PICKS.map((p) => (
              <button
                key={p.title}
                type="button"
                onClick={() => {
                  setTitle(p.title);
                  setCategory(p.category);
                  clearError('title');
                }}
                className={cn('px-2 py-1 rounded-lg border text-[10px] font-semibold transition', CATEGORY_STYLE[p.category].chip)}
              >
                {p.title}
              </button>
            ))}
          </div>
        </div>

        <Field label="Expense Description *" error={errors.title}>
          <Input
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              clearError('title');
            }}
            placeholder="e.g. Courier charges to Kandy"
            maxLength={120}
            aria-invalid={!!errors.title}
            autoComplete="off"
          />
        </Field>

        <Field label="Category" error={errors.category}>
          <Select value={category} onChange={(e) => setCategory(e.target.value as ExpenseCategory)}>
            {EXPENSE_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Amount (LKR) *" error={errors.amount}>
            <Input
              type="number"
              inputMode="decimal"
              min={1}
              step="any"
              value={amount}
              onChange={(e) => {
                setAmount(e.target.value);
                clearError('amount');
              }}
              placeholder="3500"
              className="font-bold"
              aria-invalid={!!errors.amount}
            />
          </Field>
          <Field label="Date" error={errors.date} hint={date === todayKey ? 'Today' : undefined}>
            <Input
              type="date"
              value={date}
              max={todayKey}
              onChange={(e) => {
                setDate(e.target.value);
                clearError('date');
              }}
              aria-invalid={!!errors.date}
            />
          </Field>
        </div>

        <Button type="submit" className="w-full py-2.5" disabled={busy} icon={busy ? undefined : PlusCircle}>
          {busy ? (
            <>
              <Spinner className="w-3.5 h-3.5" /> Saving…
            </>
          ) : (
            'Add Expense Entry'
          )}
        </Button>
      </form>
    </Card>
  );
}
