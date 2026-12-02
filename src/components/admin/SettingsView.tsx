'use client';
// System Settings — business profile, AI master toggle, cashier counters,
// environment info and data backup / demo management.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, Building2, Cloud, Database, Lock, MonitorSmartphone, Plus, RotateCcw, Save, Server, Settings2, Sparkles, Trash2 } from 'lucide-react';
import { useTenant } from '@/lib/data/TenantProvider';
import { useToast } from '@/components/ui/Toast';
import { Badge, Button, Card, Field, Input, SectionHeader, Textarea, Toggle } from '@/components/ui/primitives';
import { cn, relativeTime } from '@/lib/format';
import { settingsSchema, type SettingsInput } from '@/lib/schemas';
import { BackupPanel } from './BackupPanel';
import { CopyButton } from './shared';

type ProfileForm = { [K in keyof SettingsInput]: string };
const FIELDS: Array<keyof SettingsInput> = ['shopName', 'ownerName', 'contactNumber', 'address', 'warrantyFooter', 'debtorCreditDays'];

export function SettingsView() {
  const { data } = useTenant();
  return (
    <div className="space-y-5">
      <Card className="p-4">
        <SectionHeader
          icon={Settings2}
          title="System Settings"
          subtitle="Business profile printed on receipts, AI features, cashier counters and the tenant database lifecycle."
          actions={<span className="text-[11px] text-slate-500">Last updated {relativeTime(data.settings.updatedAt)}</span>}
        />
      </Card>
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 items-start">
        <div className="xl:col-span-2 space-y-5">
          <BusinessProfileForm />
          <CountersEditor />
        </div>
        <div className="space-y-5">
          <AiToggleCard />
          <EnvironmentCard />
        </div>
      </div>
      <BackupPanel />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Business profile
// ---------------------------------------------------------------------------
function BusinessProfileForm() {
  const { data, ops } = useTenant();
  const { toast, toastError } = useToast();
  const source = useMemo<ProfileForm>(
    () => ({
      shopName: data.settings.shopName,
      ownerName: data.settings.ownerName,
      contactNumber: data.settings.contactNumber,
      address: data.settings.address,
      warrantyFooter: data.settings.warrantyFooter,
      debtorCreditDays: String(data.settings.debtorCreditDays ?? 30)
    }),
    [data.settings.shopName, data.settings.ownerName, data.settings.contactNumber, data.settings.address, data.settings.warrantyFooter, data.settings.debtorCreditDays]
  );
  const [form, setForm] = useState<ProfileForm>(source);
  const [errors, setErrors] = useState<Partial<Record<keyof SettingsInput, string>>>({});
  const [saving, setSaving] = useState(false);
  const baseRef = useRef<ProfileForm>(source);

  // Real-time sync: adopt remote changes unless the user has local edits.
  useEffect(() => {
    setForm((cur) => (FIELDS.every((k) => cur[k] === baseRef.current[k]) ? source : cur));
    baseRef.current = source;
  }, [source]);

  const dirty = FIELDS.some((k) => form[k] !== source[k]);
  const set = (k: keyof SettingsInput, v: string) => {
    setForm((f) => ({ ...f, [k]: v }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = settingsSchema.safeParse(form);
    if (!res.success) {
      const next: Partial<Record<keyof SettingsInput, string>> = {};
      for (const issue of res.error.issues) {
        const k = issue.path[0] as keyof SettingsInput;
        if (k && !next[k]) next[k] = friendly(k, issue.message);
      }
      setErrors(next);
      toastError(new Error('Please fix the highlighted fields.'));
      return;
    }
    setSaving(true);
    try {
      await ops.updateSettings(res.data);
      setErrors({});
      toast('Business profile saved');
    } catch (err) {
      toastError(err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card className="p-4">
      <form onSubmit={save} className="space-y-4" noValidate>
        <SectionHeader icon={Building2} title="Business Profile" subtitle="Printed on 80mm receipts, credit-note slips and report letterheads." />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Field label="Shop Name" error={errors.shopName}>
            <Input value={form.shopName} onChange={(e) => set('shopName', e.target.value)} maxLength={60} required />
          </Field>
          <Field label="Owner Name" error={errors.ownerName}>
            <Input value={form.ownerName} onChange={(e) => set('ownerName', e.target.value)} maxLength={60} required />
          </Field>
          <Field label="Phone Number" error={errors.contactNumber}>
            <Input type="tel" value={form.contactNumber} onChange={(e) => set('contactNumber', e.target.value)} maxLength={24} required />
          </Field>
          <Field label="Debtor credit days" hint="Dealers are flagged overdue after this many days without settlement" error={errors.debtorCreditDays}>
            <Input type="number" min={1} max={180} value={form.debtorCreditDays} onChange={(e) => set('debtorCreditDays', e.target.value)} required />
          </Field>
          <Field label="Address" className="md:col-span-2" error={errors.address}>
            <Input value={form.address} onChange={(e) => set('address', e.target.value)} maxLength={160} required />
          </Field>
          <Field label="Warranty Terms Text" className="md:col-span-2" hint={`${form.warrantyFooter.length}/500 • printed at the bottom of every receipt`} error={errors.warrantyFooter}>
            <Textarea value={form.warrantyFooter} onChange={(e) => set('warrantyFooter', e.target.value)} maxLength={500} rows={3} required />
          </Field>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-3">
          <span className={cn('text-[11px] mr-auto', dirty ? 'text-amber-700 font-semibold' : 'text-slate-500')}>{dirty ? 'Unsaved changes' : 'All changes saved'}</span>
          <Button
            type="button"
            variant="secondary"
            icon={RotateCcw}
            disabled={!dirty || saving}
            onClick={() => {
              setForm(source);
              setErrors({});
            }}
          >
            Reset
          </Button>
          <Button type="submit" icon={Save} disabled={!dirty || saving}>
            {saving ? 'Saving…' : 'Save profile'}
          </Button>
        </div>
      </form>
    </Card>
  );
}

function friendly(k: keyof SettingsInput, msg: string): string {
  const labels: Record<keyof SettingsInput, string> = {
    shopName: 'Shop name must be 2–60 characters',
    ownerName: 'Owner name must be 2–60 characters',
    contactNumber: 'Enter a valid phone number (7–24 characters)',
    address: 'Address must be 5–160 characters',
    warrantyFooter: 'Warranty text must be 10–500 characters',
    debtorCreditDays: 'Enter a whole number of days between 1 and 180'
  };
  return labels[k] || msg;
}

// ---------------------------------------------------------------------------
// AI master toggle
// ---------------------------------------------------------------------------
function AiToggleCard() {
  const { data, ops, perms } = useTenant();
  const { toast, toastError } = useToast();
  const [busy, setBusy] = useState(false);
  const enabled = data.settings.aiFeaturesEnabled;
  const canToggle = perms.isOwner || perms.actions.aiToggle;

  const change = async (v: boolean) => {
    setBusy(true);
    try {
      await ops.setAiEnabled(v);
      toast(v ? 'AI features enabled for all counters' : 'AI features hidden across the app', v ? 'success' : 'info');
    } catch (e) {
      toastError(e);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className={cn('p-4 space-y-3', enabled && 'border-amber-200')}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-500" /> AI Features
          </h4>
          <p className="text-[11px] text-slate-500 mt-0.5">Master toggle (aiFeaturesEnabled) — applies to every user instantly.</p>
        </div>
        <Toggle checked={enabled} onChange={change} disabled={!canToggle || busy} label="AI features master toggle" />
      </div>
      <Badge tone={enabled ? 'amber' : 'slate'}>{enabled ? 'Enabled' : 'Disabled'}</Badge>
      <ul className="text-[11px] text-slate-600 space-y-1 list-disc list-inside">
        <li>Dashboard AI insight & revenue-mix commentary</li>
        <li>Inventory Restock Radar (velocity-based reorder suggestions)</li>
        <li>POS margin guardrail warnings on heavy discounts</li>
      </ul>
      <p className="text-[10px] text-slate-400">When disabled, all AI panels, badges and suggestions are hidden; core POS, ledgers and reports are unaffected.</p>
      {!canToggle && (
        <p className="text-[11px] text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 flex items-center gap-1.5">
          <Lock className="w-3 h-3" /> Your profile lacks “Allow toggling AI Features”.
        </p>
      )}
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Cashier counters editor
// ---------------------------------------------------------------------------
function CountersEditor() {
  const { data, ops, lists } = useTenant();
  const { toast, toastError } = useToast();
  const source = data.settings.counters;
  const sourceKey = source.join('\u0000');
  const [items, setItems] = useState<string[]>(source);
  const [saving, setSaving] = useState(false);
  const baseRef = useRef(sourceKey);

  useEffect(() => {
    setItems((cur) => (cur.join('\u0000') === baseRef.current ? source : cur));
    baseRef.current = sourceKey;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sourceKey]);

  const trimmed = items.map((c) => c.trim());
  const dirty = trimmed.join('\u0000') !== sourceKey;
  const dupes = trimmed.filter((c, i) => c && trimmed.indexOf(c) !== i);
  const blanks = trimmed.some((c) => !c);
  const orphaned = lists.permissions.filter((p) => p.assignedCounter && !trimmed.includes(p.assignedCounter));
  const valid = trimmed.length >= 1 && !blanks && dupes.length === 0;

  const update = (i: number, v: string) => setItems((arr) => arr.map((c, j) => (j === i ? v : c)));
  const remove = (i: number) => setItems((arr) => (arr.length <= 1 ? arr : arr.filter((_, j) => j !== i)));
  const move = (i: number, d: -1 | 1) =>
    setItems((arr) => {
      const j = i + d;
      if (j < 0 || j >= arr.length) return arr;
      const next = [...arr];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  const add = () => setItems((arr) => [...arr, `Cashier ${String(arr.length + 1).padStart(2, '0')} - New Counter`]);

  const save = async () => {
    if (!valid) return;
    setSaving(true);
    try {
      await ops.updateCounters(trimmed);
      toast('Cashier counters updated');
    } catch (e) {
      toastError(e);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card className="p-4 space-y-3">
      <SectionHeader
        icon={MonitorSmartphone}
        title="Cashier Counters"
        subtitle="Counters appear in POS, held bills, reports and user assignments. At least one is required."
        actions={
          <Button size="sm" variant="soft" icon={Plus} onClick={add} disabled={items.length >= 10}>
            Add counter
          </Button>
        }
      />
      <ol className="space-y-2">
        {items.map((c, i) => {
          const isDupe = c.trim() && dupes.includes(c.trim());
          const assigned = lists.permissions.filter((p) => p.assignedCounter === source[i] && source[i] !== c.trim() && source[i]);
          return (
            <li key={i} className="flex items-center gap-2">
              <span className="w-6 text-center text-[11px] font-bold text-slate-400 tabular-nums">{i + 1}</span>
              <div className="flex-1 min-w-0">
                <Input
                  value={c}
                  onChange={(e) => update(i, e.target.value)}
                  maxLength={60}
                  aria-label={`Counter ${i + 1} name`}
                  aria-invalid={!c.trim() || !!isDupe}
                  className={cn((!c.trim() || isDupe) && '!border-rose-400')}
                />
                {assigned.length > 0 && <p className="text-[10px] text-amber-700 mt-0.5">Renamed — {assigned.map((p) => p.displayName).join(', ')} will need re-assigning in Users &amp; Roles.</p>}
              </div>
              <Button size="sm" variant="ghost" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Move counter ${i + 1} up`}>
                <ArrowUp className="w-3.5 h-3.5" />
              </Button>
              <Button size="sm" variant="ghost" onClick={() => move(i, 1)} disabled={i === items.length - 1} aria-label={`Move counter ${i + 1} down`}>
                <ArrowDown className="w-3.5 h-3.5" />
              </Button>
              <Button size="sm" variant="danger" onClick={() => remove(i)} disabled={items.length <= 1} aria-label={`Remove counter ${i + 1}`}>
                <Trash2 className="w-3.5 h-3.5" />
              </Button>
            </li>
          );
        })}
      </ol>
      {(blanks || dupes.length > 0) && <p className="text-[11px] text-rose-600 font-semibold">{blanks ? 'Counter names cannot be empty. ' : ''}{dupes.length ? 'Counter names must be unique.' : ''}</p>}
      {orphaned.length > 0 && dirty && (
        <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">
          {orphaned.map((p) => p.displayName).join(', ')} {orphaned.length === 1 ? 'is' : 'are'} assigned to a counter that will no longer exist — update their default counter in Users &amp; Roles after saving. Historical invoices keep their original counter name.
        </p>
      )}
      <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
        <Button variant="secondary" icon={RotateCcw} disabled={!dirty || saving} onClick={() => setItems(source)}>
          Reset
        </Button>
        <Button icon={Save} disabled={!dirty || !valid || saving} onClick={save}>
          {saving ? 'Saving…' : 'Save counters'}
        </Button>
      </div>
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Environment info
// ---------------------------------------------------------------------------
function EnvironmentCard() {
  const { session, backend, lists } = useTenant();
  const path = `/${session.env}/${session.superUserId}`;
  const rows: Array<[string, React.ReactNode]> = [
    ['Environment', <Badge key="env" tone={session.env === 'Live' ? 'emerald' : 'sky'}>{session.env}</Badge>],
    [
      'Mode',
      <span key="mode" className="inline-flex items-center gap-1 font-semibold text-slate-800">
        {session.mode === 'firebase' ? <Cloud className="w-3.5 h-3.5 text-amber-600" /> : <Server className="w-3.5 h-3.5 text-slate-500" />}
        {session.mode === 'firebase' ? 'Firebase (Realtime Database)' : 'Demo (local browser storage)'}
      </span>
    ],
    ['Backend', <span key="be" className="font-mono text-[11px] text-slate-700">{backend?.kind ?? '—'}</span>],
    ['Signed in as', <span key="me" className="text-slate-800">{session.profile.displayName} ({session.isOwner ? 'Owner' : session.profile.role})</span>]
  ];
  return (
    <Card className="p-4 space-y-3">
      <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
        <Database className="w-4 h-4 text-amber-600" /> Environment
      </h4>
      <dl className="space-y-2 text-xs">
        {rows.map(([k, v]) => (
          <div key={k} className="flex items-center justify-between gap-3">
            <dt className="text-slate-500">{k}</dt>
            <dd className="text-right">{v}</dd>
          </div>
        ))}
      </dl>
      <div>
        <p className="text-[11px] text-slate-500 mb-1">RTDB tenant path</p>
        <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5">
          <code className="font-mono text-[11px] text-slate-800 break-all flex-1 min-w-0">{path}</code>
          <CopyButton value={path} label="Copy" />
        </div>
      </div>
      <div className="grid grid-cols-3 gap-2 text-center">
        {[
          ['SKUs', lists.watches.length],
          ['Invoices', lists.invoices.length],
          ['Users', lists.permissions.length]
        ].map(([k, v]) => (
          <div key={k} className="bg-slate-50 border border-slate-200 rounded-lg py-1.5">
            <p className="text-sm font-extrabold text-slate-900 tabular-nums">{v}</p>
            <p className="text-[10px] text-slate-500">{k}</p>
          </div>
        ))}
      </div>
      <p className="text-[10px] text-slate-400">Switch Live / Test from the header environment selector. Each environment is a fully isolated dataset.</p>
    </Card>
  );
}
