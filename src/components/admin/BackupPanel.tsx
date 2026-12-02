'use client';
// Data Backup & Demo Management — export / import (validated) / reset demo data.
import React, { useRef, useState } from 'react';
import { AlertTriangle, DatabaseBackup, Download, FileJson, Lock, RefreshCcw, Upload } from 'lucide-react';
import { useTenant } from '@/lib/data/TenantProvider';
import { useToast } from '@/components/ui/Toast';
import { Badge, Button, Card, Field, Input, Modal, SectionHeader } from '@/components/ui/primitives';
import { downloadBlob, formatDateTime, pad } from '@/lib/format';
import { backupSchema, zodMessage } from '@/lib/schemas';
import { TENANT_NODES, type TenantNode } from '@/lib/types';

const NODE_LABELS: Record<TenantNode, string> = {
  settings: 'Settings',
  watches: 'Watches (SKUs)',
  invoices: 'Invoices',
  returns: 'Credit notes',
  debtors: 'Debtors',
  creditors: 'Creditors',
  ledgerTransactions: 'Ledger transactions',
  expenses: 'Expenses',
  stockAdjustments: 'Stock adjustments',
  permissions: 'Access profiles',
  joinRequests: 'Join requests'
};

interface PendingImport {
  fileName: string;
  json: unknown;
  counts: Array<{ node: TenantNode; current: number; incoming: number }>;
  env: string;
  superUserId: string;
  exportedAt: number;
  shopName: string;
}

const stamp = (d = new Date()) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}`;

const countNode = (data: Record<string, unknown> | undefined, node: TenantNode): number => {
  if (node === 'settings') return data?.settings ? 1 : 0;
  const v = data?.[node];
  return v && typeof v === 'object' ? Object.keys(v as object).length : 0;
};

export function BackupPanel() {
  const { ops, session, data, perms } = useTenant();
  const { toast, toastError } = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<PendingImport | null>(null);
  const [restoring, setRestoring] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [resetText, setResetText] = useState('');
  const [resetting, setResetting] = useState(false);
  const [exporting, setExporting] = useState(false);

  const isOwner = perms.isOwner;

  const exportBackup = () => {
    setExporting(true);
    try {
      const file = ops.exportBackup();
      const blob = new Blob([JSON.stringify(file, null, 2)], { type: 'application/json' });
      downloadBlob(`capital-watch-backup-${session.env}-${stamp()}.json`, blob);
      toast('Backup exported — store it somewhere safe');
    } catch (e) {
      toastError(e);
    } finally {
      setExporting(false);
    }
  };

  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 50 * 1024 * 1024) {
      toastError(new Error('Backup file is too large (max 50 MB).'));
      return;
    }
    try {
      const text = await file.text();
      let json: unknown;
      try {
        json = JSON.parse(text);
      } catch {
        throw new Error('This file is not valid JSON.');
      }
      const res = backupSchema.safeParse(json);
      if (!res.success) throw new Error(`Invalid Capital Watch backup: ${zodMessage(res.error)}`);
      const incoming = res.data.data as unknown as Record<string, unknown>;
      const current = data as unknown as Record<string, unknown>;
      setPending({
        fileName: file.name,
        json,
        counts: TENANT_NODES.map((node) => ({ node, current: countNode(current, node), incoming: countNode(incoming, node) })),
        env: res.data.env,
        superUserId: res.data.superUserId,
        exportedAt: res.data.exportedAt,
        shopName: res.data.data.settings.shopName
      });
    } catch (err) {
      toastError(err);
    }
  };

  const confirmRestore = async () => {
    if (!pending) return;
    setRestoring(true);
    try {
      await ops.restoreBackup(pending.json);
      toast(`Backup restored from ${pending.fileName}`);
      setPending(null);
    } catch (e) {
      toastError(e);
    } finally {
      setRestoring(false);
    }
  };

  const confirmReset = async () => {
    if (resetText !== 'RESET') return;
    setResetting(true);
    try {
      await ops.resetDemoData();
      toast('Demo data restored to the clean Capital Watch seed');
      setResetOpen(false);
      setResetText('');
    } catch (e) {
      toastError(e);
    } finally {
      setResetting(false);
    }
  };

  return (
    <Card className="p-4 space-y-4">
      <SectionHeader icon={DatabaseBackup} title="Data Backup & Demo Management" subtitle={`Tenant dataset at /${session.env}/${session.superUserId}`} />

      {!isOwner && (
        <div className="flex items-start gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-[11px] text-slate-600">
          <Lock className="w-3.5 h-3.5 shrink-0 mt-px text-slate-500" />
          <span>Import and reset are destructive and restricted to the shop owner. You can still export a backup.</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="border border-slate-200 rounded-xl p-3.5 flex flex-col gap-2">
          <p className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
            <Download className="w-4 h-4 text-emerald-600" /> Export Backup
          </p>
          <p className="text-[11px] text-slate-500 flex-1">Downloads the complete tenant dataset (inventory, invoices, ledgers, expenses, access profiles) as a timestamped JSON file.</p>
          <Button variant="success" icon={Download} onClick={exportBackup} disabled={exporting}>
            Export Backup
          </Button>
        </div>

        <div className="border border-slate-200 rounded-xl p-3.5 flex flex-col gap-2">
          <p className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
            <Upload className="w-4 h-4 text-amber-600" /> Import Backup
          </p>
          <p className="text-[11px] text-slate-500 flex-1">Validates a Capital Watch backup file and replaces the current tenant data after you review a summary.</p>
          <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={onFile} aria-label="Choose backup JSON file" />
          <Button variant="soft" icon={FileJson} onClick={() => fileRef.current?.click()} disabled={!isOwner} title={!isOwner ? 'Owner only' : undefined}>
            Choose backup file…
          </Button>
        </div>

        <div className="border border-rose-200 bg-rose-50/30 rounded-xl p-3.5 flex flex-col gap-2">
          <p className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
            <RefreshCcw className="w-4 h-4 text-rose-600" /> Reset Demo Data
          </p>
          <p className="text-[11px] text-slate-500 flex-1">Restores this tenant to the clean Capital Watch demo seed (30 days of sample sales). Your owner access is preserved.</p>
          <Button variant="danger" icon={RefreshCcw} onClick={() => setResetOpen(true)} disabled={!isOwner} title={!isOwner ? 'Owner only' : undefined}>
            Reset Demo Data
          </Button>
        </div>
      </div>

      {/* Import confirmation */}
      <Modal open={!!pending} onClose={() => !restoring && setPending(null)} title="Restore backup?" subtitle={pending?.fileName} size="lg">
        {pending && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <div className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
                <p className="text-slate-500">Shop</p>
                <p className="font-bold text-slate-900 truncate">{pending.shopName}</p>
              </div>
              <div className="bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
                <p className="text-slate-500">Exported</p>
                <p className="font-bold text-slate-900">{formatDateTime(pending.exportedAt)}</p>
              </div>
            </div>
            {(pending.env !== session.env || pending.superUserId !== session.superUserId) && (
              <div className="flex items-start gap-2 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 text-[11px] text-amber-900">
                <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600" />
                <span>
                  This backup came from {pending.env !== session.env ? <strong>{pending.env}</strong> : 'another tenant'}
                  {pending.superUserId !== session.superUserId && (
                    <>
                      {' '}
                      (<span className="font-mono break-all">{pending.superUserId}</span>)
                    </>
                  )}
                  . It will be restored into <strong>{session.env}</strong> / <span className="font-mono break-all">{session.superUserId}</span>.
                </span>
              </div>
            )}
            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 text-slate-500">
                  <tr>
                    <th scope="col" className="px-3 py-2 text-left text-[10px] uppercase font-bold">Node</th>
                    <th scope="col" className="px-3 py-2 text-right text-[10px] uppercase font-bold">Current</th>
                    <th scope="col" className="px-3 py-2 text-right text-[10px] uppercase font-bold">In backup</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {pending.counts.map((c) => (
                    <tr key={c.node}>
                      <td className="px-3 py-1.5 text-slate-700">{NODE_LABELS[c.node]}</td>
                      <td className="px-3 py-1.5 text-right tabular-nums text-slate-500">{c.current}</td>
                      <td className="px-3 py-1.5 text-right tabular-nums font-bold text-slate-900">
                        {c.incoming}
                        {c.incoming !== c.current && <span className={c.incoming > c.current ? 'text-emerald-600 ml-1' : 'text-rose-600 ml-1'}>({c.incoming > c.current ? '+' : ''}{c.incoming - c.current})</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-[11px] text-rose-700 flex items-start gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-px" /> All current tenant data will be replaced. Export a backup first if you might need it. Your owner access profile is kept.
            </p>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setPending(null)} disabled={restoring}>
                Cancel
              </Button>
              <Button variant="primary" icon={Upload} onClick={confirmRestore} disabled={restoring}>
                {restoring ? 'Restoring…' : 'Restore backup'}
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Reset confirmation */}
      <Modal
        open={resetOpen}
        onClose={() => {
          if (resetting) return;
          setResetOpen(false);
          setResetText('');
        }}
        title="Reset demo data?"
        subtitle={`${session.env} • ${data.settings.shopName}`}
        size="md"
      >
        <div className="space-y-4">
          <div className="flex items-start gap-2 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2.5 text-[11px] text-rose-800">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>
              This permanently replaces all inventory, invoices, returns, ledgers and expenses in the <strong>{session.env}</strong> environment with the Capital Watch demo
              seed. This cannot be undone.
            </span>
          </div>
          <Field label={<>Type <span className="font-mono text-rose-700">RESET</span> to confirm</>}>
            <Input value={resetText} onChange={(e) => setResetText(e.target.value)} placeholder="RESET" autoComplete="off" autoFocus aria-label="Type RESET to confirm" />
          </Field>
          <div className="flex items-center justify-between gap-2">
            {session.env === 'Live' ? <Badge tone="rose">Live environment</Badge> : <Badge tone="sky">Test environment</Badge>}
            <div className="flex gap-2">
              <Button
                variant="secondary"
                onClick={() => {
                  setResetOpen(false);
                  setResetText('');
                }}
                disabled={resetting}
              >
                Cancel
              </Button>
              <Button variant="danger" icon={RefreshCcw} onClick={confirmReset} disabled={resetText !== 'RESET' || resetting}>
                {resetting ? 'Resetting…' : 'Reset data'}
              </Button>
            </div>
          </div>
        </div>
      </Modal>
    </Card>
  );
}
