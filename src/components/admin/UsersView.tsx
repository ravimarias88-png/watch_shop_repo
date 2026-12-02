'use client';
// Users & Roles — Owner + cashier access profiles, access matrix audit,
// pending join requests and tenant-ID onboarding instructions.
import React, { useMemo, useState } from 'react';
import { Check, Eye, Fingerprint, Inbox, KeyRound, ShieldCheck, UserCheck, UserPlus, Users, UserX, X } from 'lucide-react';
import { useTenant } from '@/lib/data/TenantProvider';
import { useToast } from '@/components/ui/Toast';
import { Badge, Button, Card, EmptyState, SectionHeader, Select, StatCard } from '@/components/ui/primitives';
import { cn, relativeTime } from '@/lib/format';
import type { JoinRequest, ModuleKey, Role } from '@/lib/types';
import { MODULE_KEYS, MODULE_LABELS } from '@/lib/types';
import { CopyButton } from './shared';
import { PermissionEditor, isOwnerEntry } from './PermissionEditor';

export function UsersView() {
  const { lists, session, perms, viewAsUserId } = useTenant();
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set());

  const stats = useMemo(() => {
    const active = lists.permissions.filter((p) => p.active).length;
    const cashiers = lists.permissions.filter((p) => p.role === 'Cashier').length;
    return { total: lists.permissions.length, active, inactive: lists.permissions.length - active, cashiers };
  }, [lists.permissions]);

  const toggle = (id: string) =>
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <div className="space-y-5">
      <Card className="p-4">
        <SectionHeader
          icon={Users}
          title="Users & Roles"
          subtitle="Manage the Owner and cashier counter accounts, their default counter and granular module / action access."
          actions={
            viewAsUserId ? (
              <Badge tone="sky">
                <Eye className="w-3 h-3" /> Previewing another profile
              </Badge>
            ) : undefined
          }
        />
      </Card>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Profiles" value={stats.total} icon={Users} />
        <StatCard label="Active" value={stats.active} icon={UserCheck} tone="emerald" />
        <StatCard label="Inactive" value={stats.inactive} icon={UserX} tone={stats.inactive ? 'rose' : 'slate'} />
        <StatCard label="Pending requests" value={lists.joinRequests.length} icon={UserPlus} tone={lists.joinRequests.length ? 'amber' : 'slate'} />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <TenantIdCard />
        <Card className="p-4 space-y-2">
          <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <Eye className="w-4 h-4 text-amber-600" /> Role Switcher (owner preview)
          </h4>
          <p className="text-xs text-slate-600 leading-relaxed">
            Use the <strong>Role Switcher</strong> in the top header to preview the app exactly as any profile below sees it — sidebar modules, blocked pages and
            disabled actions (discounts, price overrides, credit billing…) all follow that profile&apos;s matrix. Switch back to <em>Owner</em> to edit access.
          </p>
          <p className="text-[11px] text-slate-500">
            Changes saved here sync in real time: open staff sessions pick up new access instantly, and deactivated accounts lose access to shop data
            immediately.
          </p>
          {!perms.isOwner && (
            <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">
              You are not the owner (or are previewing a profile) — the owner profile is read-only for you.
            </p>
          )}
        </Card>
      </div>

      <JoinRequestsPanel />

      <section className="space-y-3" aria-labelledby="profiles-heading">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 id="profiles-heading" className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-amber-600" /> Access profiles
          </h3>
          <div className="flex gap-2">
            <Button size="sm" variant="ghost" onClick={() => setExpanded(new Set(lists.permissions.map((p) => p.userId)))}>
              Expand all
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setExpanded(new Set())}>
              Collapse all
            </Button>
          </div>
        </div>
        {lists.permissions.length === 0 ? (
          <EmptyState icon={Users} title="No access profiles yet" hint="Share your Tenant ID with staff so they can register and request access." />
        ) : (
          lists.permissions.map((p) => (
            <PermissionEditor key={`${p.userId}:${p.updatedAt}`} entry={p} expanded={expanded.has(p.userId)} onToggleExpand={() => toggle(p.userId)} />
          ))
        )}
      </section>

      <MatrixOverview />

      <p className="text-[10px] text-slate-400 text-center">Signed in as {session.profile.displayName} • {session.env} environment</p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Tenant ID card
// ---------------------------------------------------------------------------
function TenantIdCard() {
  const { session } = useTenant();
  return (
    <Card className="p-4 space-y-3">
      <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
        <Fingerprint className="w-4 h-4 text-amber-600" /> Shop Tenant ID
      </h4>
      <div className="flex flex-wrap items-center gap-2 bg-amber-50/60 border border-amber-200 rounded-xl px-3 py-2">
        <code className="font-mono text-xs text-amber-900 break-all flex-1 min-w-0">{session.superUserId}</code>
        <CopyButton value={session.superUserId} label="Copy ID" />
      </div>
      <ol className="text-xs text-slate-600 space-y-1 list-decimal list-inside leading-relaxed">
        <li>
          Staff open the sign-up screen, choose <strong>Cashier</strong> or <strong>Manager</strong> and paste this Tenant ID.
        </li>
        <li>
          They must pick the same environment (<strong>{session.env}</strong>) — Live and Test tenants are isolated.
        </li>
        <li>Their request appears below under Pending Join Requests; approve it and assign a counter to grant access.</li>
      </ol>
      <p className="text-[10px] text-slate-400 flex items-center gap-1">
        <KeyRound className="w-3 h-3" /> Treat this ID like an invite code; requests still require your approval.
      </p>
    </Card>
  );
}

// ---------------------------------------------------------------------------
// Pending join requests
// ---------------------------------------------------------------------------
function JoinRequestsPanel() {
  const { lists } = useTenant();
  return (
    <Card className="p-4 space-y-3">
      <SectionHeader
        icon={UserPlus}
        title={
          <span className="flex items-center gap-2">
            Pending Join Requests {lists.joinRequests.length > 0 && <Badge tone="amber">{lists.joinRequests.length}</Badge>}
          </span>
        }
        subtitle="Staff who registered with your Tenant ID and are waiting for approval."
      />
      {lists.joinRequests.length === 0 ? (
        <EmptyState icon={Inbox} title="No pending requests" hint="New staff registrations will appear here in real time." />
      ) : (
        <div className="space-y-2">
          {lists.joinRequests.map((r) => (
            <JoinRequestRow key={r.userId} req={r} />
          ))}
        </div>
      )}
    </Card>
  );
}

function JoinRequestRow({ req }: { req: JoinRequest }) {
  const { ops, data, lists } = useTenant();
  const { toast, toastError } = useToast();
  const counters = data.settings.counters;
  // Default to the first counter that has no active cashier yet.
  const freeCounter = counters.find((c) => !lists.permissions.some((p) => p.active && p.role === 'Cashier' && p.assignedCounter === c)) || counters[0] || '';
  const [role, setRole] = useState<Role>(req.role === 'Manager' ? 'Manager' : 'Cashier');
  const [counter, setCounter] = useState(freeCounter);
  const [busy, setBusy] = useState<'approve' | 'reject' | null>(null);

  const approve = async () => {
    if (!counter) {
      toastError(new Error('Select a counter to assign.'));
      return;
    }
    setBusy('approve');
    try {
      await ops.approveJoinRequest(req, counter, role);
      toast(`${req.displayName} approved as ${role} on ${counter}`);
    } catch (e) {
      toastError(e);
      setBusy(null);
    }
  };
  const reject = async () => {
    setBusy('reject');
    try {
      await ops.rejectJoinRequest(req.userId);
      toast(`Request from ${req.displayName} rejected`, 'info');
    } catch (e) {
      toastError(e);
      setBusy(null);
    }
  };

  return (
    <div className="flex flex-col lg:flex-row lg:items-center gap-3 border border-amber-200 bg-amber-50/40 rounded-xl p-3">
      <div className="min-w-0 flex-1">
        <p className="text-sm font-bold text-slate-900 flex flex-wrap items-center gap-1.5">
          {req.displayName} <Badge tone="slate">Requested: {req.role}</Badge>
        </p>
        <p className="text-[11px] text-slate-500 truncate">
          {req.email} • {relativeTime(req.requestedAt)}
        </p>
      </div>
      <div className="flex flex-wrap items-end gap-2">
        <label className="text-[11px] font-semibold text-slate-600">
          <span className="block mb-1">Role</span>
          <Select className="!w-auto !py-1.5" value={role} onChange={(e) => setRole(e.target.value as Role)} aria-label={`Role for ${req.displayName}`}>
            <option value="Cashier">Cashier</option>
            <option value="Manager">Manager</option>
          </Select>
        </label>
        <label className="text-[11px] font-semibold text-slate-600">
          <span className="block mb-1">Counter</span>
          <Select className="!w-auto min-w-[190px] !py-1.5" value={counter} onChange={(e) => setCounter(e.target.value)} aria-label={`Counter for ${req.displayName}`}>
            {counters.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>
        </label>
        <Button variant="success" size="sm" icon={Check} onClick={approve} disabled={busy !== null}>
          {busy === 'approve' ? 'Approving…' : 'Approve'}
        </Button>
        <Button variant="danger" size="sm" icon={X} onClick={reject} disabled={busy !== null}>
          {busy === 'reject' ? 'Rejecting…' : 'Reject'}
        </Button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Compact users × modules audit matrix
// ---------------------------------------------------------------------------
const MODULE_SHORT: Record<ModuleKey, string> = {
  dashboard: 'Dashboard',
  pos: 'POS',
  inventory: 'Inventory',
  returns: 'Returns',
  debtors: 'Debtors',
  creditors: 'Creditors',
  expenses: 'Expenses',
  reports: 'Reports',
  users: 'Users',
  settings: 'Settings'
};

function MatrixOverview() {
  const { lists, session } = useTenant();
  if (!lists.permissions.length) return null;
  return (
    <Card className="overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-100">
        <h4 className="text-sm font-bold text-slate-900">Access Matrix Overview</h4>
        <p className="text-[11px] text-slate-500">Quick audit of saved module access per profile (unsaved edits are not reflected).</p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="bg-slate-50 text-slate-500">
            <tr>
              <th scope="col" className="px-3 py-2 text-left font-bold uppercase tracking-wide text-[10px] sticky left-0 bg-slate-50">
                User
              </th>
              <th scope="col" className="px-2 py-2 text-center font-bold uppercase tracking-wide text-[10px]">
                Active
              </th>
              {MODULE_KEYS.map((k) => (
                <th key={k} scope="col" className="px-2 py-2 text-center font-bold text-[10px] whitespace-nowrap" title={MODULE_LABELS[k]}>
                  {MODULE_SHORT[k]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {lists.permissions.map((p) => {
              const owner = isOwnerEntry(p, session.superUserId);
              return (
                <tr key={p.userId} className={cn(!p.active && 'opacity-60')}>
                  <th scope="row" className="px-3 py-2 text-left font-semibold text-slate-800 whitespace-nowrap sticky left-0 bg-white">
                    {p.displayName}
                    <span className="block text-[10px] font-normal text-slate-500">
                      {p.role} • {p.assignedCounter || '—'}
                    </span>
                  </th>
                  <td className="px-2 py-2 text-center">
                    <Dot on={p.active} label={`${p.displayName} active`} />
                  </td>
                  {MODULE_KEYS.map((k) => (
                    <td key={k} className="px-2 py-2 text-center">
                      <Dot on={owner || p.modules[k]} label={`${p.displayName}: ${MODULE_LABELS[k]}`} />
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function Dot({ on, label }: { on: boolean; label: string }) {
  return (
    <span
      role="img"
      aria-label={`${label}: ${on ? 'enabled' : 'disabled'}`}
      className={cn('inline-flex w-5 h-5 rounded-md items-center justify-center border', on ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : 'bg-slate-50 border-slate-200 text-slate-300')}
    >
      {on ? <Check className="w-3 h-3" /> : <X className="w-3 h-3" />}
    </span>
  );
}
