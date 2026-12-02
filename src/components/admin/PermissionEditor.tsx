'use client';
// One user row: header (identity, counter, active) + expandable access editor
// with the Module-Level Access Matrix and Action-Level Permission toggles.
import React, { useMemo, useState } from 'react';
import { ChevronDown, Crown, Lock, RotateCcw, Save, ShieldCheck, Sparkles, UserCog } from 'lucide-react';
import { useTenant } from '@/lib/data/TenantProvider';
import { useToast } from '@/components/ui/Toast';
import { Badge, Button, Card, Field, Input, Select, Toggle } from '@/components/ui/primitives';
import { cn, relativeTime } from '@/lib/format';
import { defaultActionsFor, defaultModulesFor } from '@/lib/permissions';
import type { ActionKey, ModuleKey, PermissionEntry, Role } from '@/lib/types';
import { ACTION_KEYS, ACTION_LABELS, MODULE_KEYS, MODULE_LABELS } from '@/lib/types';
import { MatrixCheckbox } from './shared';

const MODULE_HINTS: Record<ModuleKey, string> = {
  dashboard: 'Live KPIs & owner command centre',
  pos: 'Dual-mode billing terminal',
  inventory: 'Catalogue, stock & barcode labels',
  returns: 'RMA desk & credit-note slips',
  debtors: 'Dealer receivables ledger',
  creditors: 'Supplier payables ledger',
  expenses: 'Daily shop expense book',
  reports: 'P&L and analytics exports',
  users: 'Manage staff access (this page)',
  settings: 'Business profile, backups & counters'
};

const comparable = (e: PermissionEntry) => JSON.stringify({ ...e, updatedAt: 0 });

export function isOwnerEntry(e: PermissionEntry, superUserId: string) {
  return e.role === 'Owner' || e.userId === superUserId;
}

export function PermissionEditor({ entry, expanded, onToggleExpand }: { entry: PermissionEntry; expanded: boolean; onToggleExpand: () => void }) {
  const { ops, session, perms, data } = useTenant();
  const { toast, toastError } = useToast();
  const [draft, setDraft] = useState<PermissionEntry>(entry);
  const [saving, setSaving] = useState(false);

  const owner = isOwnerEntry(entry, session.superUserId);
  const isSelf = entry.userId === session.uid;
  // Non-owners (e.g. a Manager with Users & Roles) cannot edit the owner profile at all.
  const readOnly = owner && !perms.isOwner;
  const dirty = useMemo(() => comparable(draft) !== comparable(entry), [draft, entry]);
  const counters = data.settings.counters;
  const counterOptions = counters.includes(draft.assignedCounter) || !draft.assignedCounter ? counters : [...counters, draft.assignedCounter];

  const enabledModules = MODULE_KEYS.filter((k) => draft.modules[k]).length;
  const enabledActions = ACTION_KEYS.filter((k) => draft.actions[k]).length;

  const patch = (p: Partial<PermissionEntry>) => setDraft((d) => ({ ...d, ...p }));
  const setModule = (k: ModuleKey, v: boolean) => setDraft((d) => ({ ...d, modules: { ...d.modules, [k]: v } }));
  const setAction = (k: ActionKey, v: boolean) => setDraft((d) => ({ ...d, actions: { ...d.actions, [k]: v } }));
  const lockedModule = (k: ModuleKey) => readOnly || (owner && k === 'users');

  const save = async () => {
    if (owner && (!draft.active || !draft.modules.users)) {
      toastError(new Error('The owner account must stay active with Users & Roles access.'));
      return;
    }
    if (!draft.displayName.trim()) {
      toastError(new Error('Display name is required.'));
      return;
    }
    if (!MODULE_KEYS.some((k) => draft.modules[k])) {
      toastError(new Error('Enable at least one module, or deactivate the account instead.'));
      return;
    }
    setSaving(true);
    try {
      await ops.savePermission({ ...draft, displayName: draft.displayName.trim(), roleTitle: draft.roleTitle.trim() || draft.role });
      toast(`Access profile saved for ${draft.displayName.trim()}`);
    } catch (e) {
      toastError(e);
    } finally {
      setSaving(false);
    }
  };

  const applyRoleDefaults = (role: Role) => setDraft((d) => ({ ...d, role, modules: defaultModulesFor(role), actions: defaultActionsFor(role) }));

  return (
    <Card className={cn('overflow-hidden transition', dirty && 'border-amber-300 ring-1 ring-amber-200', !draft.active && 'bg-slate-50')}>
      {/* Row header */}
      <div className="p-4 flex flex-col lg:flex-row lg:items-center gap-3">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <div
            className={cn(
              'w-10 h-10 rounded-xl flex items-center justify-center text-sm font-black shrink-0 border',
              owner ? 'bg-gradient-to-br from-amber-500 to-amber-600 text-white border-amber-500' : 'bg-slate-50 text-slate-700 border-slate-200'
            )}
            aria-hidden
          >
            {owner ? <Crown className="w-4 h-4" /> : (draft.displayName || '?').slice(0, 1).toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold text-slate-900 flex flex-wrap items-center gap-1.5">
              <span className="truncate">{draft.displayName || 'Unnamed user'}</span>
              <Badge tone={owner ? 'amber' : draft.role === 'Manager' ? 'sky' : 'slate'}>{draft.role}</Badge>
              {isSelf && <Badge tone="emerald">You</Badge>}
              {!draft.active && <Badge tone="rose">Inactive</Badge>}
              {dirty && <Badge tone="amber">Unsaved changes</Badge>}
            </p>
            <p className="text-[11px] text-slate-500 truncate">
              {draft.email || 'no email'} • {draft.roleTitle}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="text-[11px] text-slate-600 font-semibold flex items-center gap-2">
            <span className="whitespace-nowrap">Counter</span>
            <Select
              className="!w-auto min-w-[180px] !py-1.5"
              value={draft.assignedCounter}
              disabled={readOnly}
              onChange={(e) => patch({ assignedCounter: e.target.value })}
              aria-label={`Assigned counter for ${draft.displayName}`}
            >
              {!draft.assignedCounter && <option value="">— Select counter —</option>}
              {counterOptions.map((c) => (
                <option key={c} value={c}>
                  {c}
                  {!counters.includes(c) ? ' (removed)' : ''}
                </option>
              ))}
            </Select>
          </label>
          <div className="flex items-center gap-2 text-[11px] font-semibold text-slate-600" title={owner ? 'The owner account cannot be deactivated' : undefined}>
            <span>{draft.active ? 'Active' : 'Inactive'}</span>
            <Toggle checked={draft.active} disabled={owner || readOnly} onChange={(v) => patch({ active: v })} label={`Account active for ${draft.displayName}`} />
            {owner && <Lock className="w-3 h-3 text-slate-400" aria-label="Locked" />}
          </div>
          <Button variant="ghost" size="sm" onClick={onToggleExpand} aria-expanded={expanded} aria-controls={`perm-editor-${entry.userId}`}>
            <UserCog className="w-3.5 h-3.5" /> {expanded ? 'Hide access' : 'Edit access'}
            <ChevronDown className={cn('w-3.5 h-3.5 transition-transform', expanded && 'rotate-180')} />
          </Button>
        </div>
      </div>

      {/* Summary strip */}
      <div className="px-4 pb-3 -mt-1 flex flex-wrap items-center gap-2 text-[10px] text-slate-500">
        <span className="font-semibold">
          {enabledModules}/{MODULE_KEYS.length} modules • {enabledActions}/{ACTION_KEYS.length} actions
        </span>
        <span>• updated {relativeTime(entry.updatedAt)}</span>
        {dirty && !expanded && (
          <span className="ml-auto flex gap-2">
            <Button size="sm" variant="secondary" icon={RotateCcw} onClick={() => setDraft(entry)} disabled={saving}>
              Reset
            </Button>
            <Button size="sm" icon={Save} onClick={save} disabled={saving}>
              {saving ? 'Saving…' : 'Save'}
            </Button>
          </span>
        )}
      </div>

      {expanded && (
        <div id={`perm-editor-${entry.userId}`} className="border-t border-slate-100 bg-[#FCFCFD] p-4 space-y-5">
          {owner && (
            <div className="flex items-start gap-2 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2.5 text-[11px] text-amber-900">
              <ShieldCheck className="w-4 h-4 shrink-0 mt-px text-amber-600" />
              <span>
                The owner profile is locked: it always keeps full access, cannot be deactivated and cannot lose <strong>Users &amp; Roles</strong>.
                {readOnly ? ' Only the owner can edit this profile.' : ' You may still edit the display name, title and default counter.'}
              </span>
            </div>
          )}

          {/* Identity */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <Field label="Display name">
              <Input value={draft.displayName} disabled={readOnly} onChange={(e) => patch({ displayName: e.target.value })} maxLength={60} />
            </Field>
            <Field label="Role title" hint="Shown in the header & receipts">
              <Input value={draft.roleTitle} disabled={readOnly} onChange={(e) => patch({ roleTitle: e.target.value })} maxLength={80} />
            </Field>
            <Field label="Role" hint={owner ? 'Owner role is fixed' : 'Changing role does not change access until you apply defaults'}>
              <div className="flex gap-2">
                <Select value={draft.role} disabled={owner || readOnly} onChange={(e) => patch({ role: e.target.value as Role })}>
                  {owner && <option value="Owner">Owner</option>}
                  <option value="Manager">Manager</option>
                  <option value="Cashier">Cashier</option>
                </Select>
                {!owner && (
                  <Button variant="secondary" size="sm" className="whitespace-nowrap" onClick={() => applyRoleDefaults(draft.role)} title="Reset module & action access to the defaults for this role">
                    Apply defaults
                  </Button>
                )}
              </div>
            </Field>
          </div>

          {/* Module matrix */}
          <section aria-labelledby={`mods-${entry.userId}`}>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <h5 id={`mods-${entry.userId}`} className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                Module-Level Access Matrix
              </h5>
              {!owner && !readOnly && (
                <div className="flex gap-1.5">
                  <Button size="sm" variant="ghost" onClick={() => patch({ modules: Object.fromEntries(MODULE_KEYS.map((k) => [k, true])) as Record<ModuleKey, boolean> })}>
                    Enable all
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => patch({ modules: Object.fromEntries(MODULE_KEYS.map((k) => [k, false])) as Record<ModuleKey, boolean> })}>
                    Clear all
                  </Button>
                </div>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-2">
              {MODULE_KEYS.map((k) => (
                <MatrixCheckbox key={k} label={MODULE_LABELS[k]} description={MODULE_HINTS[k]} checked={draft.modules[k]} disabled={lockedModule(k)} onChange={(v) => setModule(k, v)} />
              ))}
            </div>
          </section>

          {/* Action toggles */}
          <section aria-labelledby={`acts-${entry.userId}`}>
            <h5 id={`acts-${entry.userId}`} className="text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-2">
              Action-Level Permission Toggles
            </h5>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {ACTION_KEYS.map((k) => (
                <div key={k} className={cn('flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl border bg-white', draft.actions[k] ? 'border-amber-200' : 'border-slate-200')}>
                  <span className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                    {k === 'aiToggle' && <Sparkles className="w-3.5 h-3.5 text-amber-500" />}
                    {ACTION_LABELS[k]}
                  </span>
                  <Toggle checked={draft.actions[k]} disabled={readOnly} onChange={(v) => setAction(k, v)} label={`${ACTION_LABELS[k]} for ${draft.displayName}`} />
                </div>
              ))}
            </div>
            {owner && <p className="text-[10px] text-slate-400 mt-2">Note: the signed-in owner always has every action regardless of these toggles.</p>}
          </section>

          <div className="flex flex-wrap items-center justify-end gap-2 pt-1 border-t border-slate-100">
            <span className="text-[11px] text-slate-500 mr-auto pt-3">{dirty ? 'You have unsaved changes for this profile.' : 'All changes saved.'}</span>
            <Button variant="secondary" icon={RotateCcw} onClick={() => setDraft(entry)} disabled={!dirty || saving} className="mt-3">
              Reset
            </Button>
            <Button icon={Save} onClick={save} disabled={!dirty || saving || readOnly} className="mt-3">
              {saving ? 'Saving…' : 'Save access profile'}
            </Button>
          </div>
        </div>
      )}
    </Card>
  );
}
