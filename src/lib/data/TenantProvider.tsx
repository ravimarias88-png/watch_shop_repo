'use client';
// ============================================================================
// TenantProvider — binds every tenant node to real-time listeners (RTDB
// onValue / local storage events), exposes typed data + bound operations, and
// computes effective permissions (incl. the Owner's "view as" role switcher).
// Listeners are detached on unmount / tenant change.
// ============================================================================
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type {
  Creditor,
  Debtor,
  Expense,
  Invoice,
  JoinRequest,
  LedgerTransaction,
  PermissionEntry,
  ReturnRecord,
  StockAdjustment,
  TenantData,
  TenantNode,
  WatchItem
} from '../types';
import { ACTION_KEYS, MODULE_KEYS, TENANT_NODES } from '../types';
import { NODE_MAPPERS, mapPermission } from '../firebase/mappers';
import { createDefaultSettings, createEmptyTenant, createSeedTenant, DEMO_TENANT_ID } from '../seed';
import { OWNER_PERMISSIONS } from '../permissions';
import { createLocalBackend, createRtdbBackend, type TenantBackend } from './backend';
import * as Ops from './operations';
import type { Actor, EffectivePermissions, OpContext } from './operations';
import type { Session } from '../auth/AuthProvider';
import { useAuth } from '../auth/AuthProvider';

export type AccessState = 'loading' | 'granted' | 'pending' | 'inactive' | 'error';

const emptyTenant = (): TenantData => ({
  settings: createDefaultSettings(),
  watches: {},
  invoices: {},
  returns: {},
  debtors: {},
  creditors: {},
  ledgerTransactions: {},
  expenses: {},
  stockAdjustments: {},
  permissions: {},
  joinRequests: {}
});

export interface TenantLists {
  watches: WatchItem[];
  invoices: Invoice[];
  returns: ReturnRecord[];
  debtors: Debtor[];
  creditors: Creditor[];
  ledger: LedgerTransaction[];
  expenses: Expense[];
  stockAdjustments: StockAdjustment[];
  permissions: PermissionEntry[];
  joinRequests: JoinRequest[];
}

type BoundOps = {
  checkout: (i: Parameters<typeof Ops.checkout>[1]) => ReturnType<typeof Ops.checkout>;
  addWatch: (i: Parameters<typeof Ops.addWatch>[1]) => ReturnType<typeof Ops.addWatch>;
  updateWatch: (id: string, patch: Parameters<typeof Ops.updateWatch>[2]) => ReturnType<typeof Ops.updateWatch>;
  adjustStock: (i: Parameters<typeof Ops.adjustStock>[1]) => ReturnType<typeof Ops.adjustStock>;
  processReturn: (i: Parameters<typeof Ops.processReturn>[1]) => ReturnType<typeof Ops.processReturn>;
  addDebtor: (i: Parameters<typeof Ops.addDebtor>[1]) => ReturnType<typeof Ops.addDebtor>;
  updateDebtor: (id: string, i: Parameters<typeof Ops.updateDebtor>[2]) => ReturnType<typeof Ops.updateDebtor>;
  addCreditor: (i: Parameters<typeof Ops.addCreditor>[1]) => ReturnType<typeof Ops.addCreditor>;
  updateCreditor: (id: string, i: Parameters<typeof Ops.updateCreditor>[2]) => ReturnType<typeof Ops.updateCreditor>;
  recordSettlement: (i: Parameters<typeof Ops.recordSettlement>[1]) => ReturnType<typeof Ops.recordSettlement>;
  recordSupplierBill: (i: Parameters<typeof Ops.recordSupplierBill>[1]) => ReturnType<typeof Ops.recordSupplierBill>;
  addExpense: (i: Parameters<typeof Ops.addExpense>[1]) => ReturnType<typeof Ops.addExpense>;
  deleteExpense: (id: string) => ReturnType<typeof Ops.deleteExpense>;
  updateSettings: (i: Parameters<typeof Ops.updateSettings>[1]) => ReturnType<typeof Ops.updateSettings>;
  updateCounters: (c: string[]) => ReturnType<typeof Ops.updateCounters>;
  setAiEnabled: (v: boolean) => ReturnType<typeof Ops.setAiEnabled>;
  savePermission: (e: PermissionEntry) => ReturnType<typeof Ops.savePermission>;
  approveJoinRequest: (r: JoinRequest, counter: string, role: Parameters<typeof Ops.approveJoinRequest>[3]) => ReturnType<typeof Ops.approveJoinRequest>;
  rejectJoinRequest: (userId: string) => ReturnType<typeof Ops.rejectJoinRequest>;
  exportBackup: () => ReturnType<typeof Ops.buildBackup>;
  restoreBackup: (json: unknown) => ReturnType<typeof Ops.restoreBackup>;
  resetDemoData: () => Promise<void>;
};

interface TenantContextValue {
  session: Session;
  ready: boolean;
  access: AccessState;
  data: TenantData;
  lists: TenantLists;
  backend: TenantBackend | null;
  /** The signed-in user's own permission entry. */
  myPermission: PermissionEntry | null;
  /** Effective permissions (respects "view as" when the owner is previewing a role). */
  perms: EffectivePermissions;
  viewAsUserId: string | null;
  setViewAsUserId: (id: string | null) => void;
  actor: Actor;
  ops: BoundOps;
}

const TenantContext = createContext<TenantContextValue | null>(null);

const byCreatedDesc = <T extends { createdAt: number }>(a: T, b: T) => b.createdAt - a.createdAt;

const NO_ACCESS: EffectivePermissions = {
  isOwner: false,
  modules: Object.fromEntries(MODULE_KEYS.map((k) => [k, false])) as EffectivePermissions['modules'],
  actions: Object.fromEntries(ACTION_KEYS.map((k) => [k, false])) as EffectivePermissions['actions']
};

function seedFor(session: Session): TenantData {
  if (session.superUserId === DEMO_TENANT_ID) {
    return createSeedTenant({ ownerId: DEMO_TENANT_ID, ownerName: 'Rasheed', ownerEmail: 'rasheed@capitalwatch.lk', includeDemoCashiers: true });
  }
  if (session.env === 'Test') {
    const t = createSeedTenant({ ownerId: session.uid, ownerName: session.profile.displayName, ownerEmail: session.profile.email, shopName: session.profile.tenantName, includeDemoCashiers: false });
    return t;
  }
  return createEmptyTenant({ ownerId: session.uid, ownerName: session.profile.displayName, ownerEmail: session.profile.email, shopName: session.profile.tenantName });
}

export function TenantProvider({ session, children }: { session: Session; children: React.ReactNode }) {
  const [data, setData] = useState<TenantData>(emptyTenant);
  const [loaded, setLoaded] = useState<Set<TenantNode>>(new Set());
  const [access, setAccess] = useState<AccessState>('loading');
  const [viewAsUserId, setViewAsUserId] = useState<string | null>(null);
  const dataRef = useRef(data);
  dataRef.current = data;

  const backend = useMemo<TenantBackend>(
    () => (session.mode === 'firebase' ? createRtdbBackend(session.env, session.superUserId) : createLocalBackend(session.env, session.superUserId)),
    [session.mode, session.env, session.superUserId]
  );

  // ---- Gate (Firebase non-owners must be approved before reading tenant data)
  useEffect(() => {
    setData(emptyTenant());
    setLoaded(new Set());
    setViewAsUserId(null);
    if (backend.kind === 'local' || session.isOwner) {
      setAccess('granted');
      return;
    }
    setAccess('loading');
    return backend.subscribe(
      `permissions/${session.uid}`,
      (raw) => {
        if (!raw) setAccess('pending');
        else setAccess(mapPermission(session.uid, raw).active ? 'granted' : 'inactive');
      },
      () => setAccess('pending')
    );
  }, [backend, session.isOwner, session.uid]);

  // ---- Real-time listeners for every node
  useEffect(() => {
    if (access !== 'granted') return;
    let seeding = false;
    const unsubs = TENANT_NODES.map((node) =>
      backend.subscribe(
        node,
        (raw) => {
          if (node === 'settings' && raw == null && !seeding && (backend.kind === 'local' || session.isOwner)) {
            seeding = true;
            // Preserve anything already written (e.g. staff join requests) when seeding.
            backend
              .readAll()
              .then((existing) => {
                const seed = seedFor(session);
                return backend.replaceAll({
                  ...seed,
                  joinRequests: { ...((existing?.joinRequests as TenantData['joinRequests']) || {}), ...seed.joinRequests },
                  permissions: { ...((existing?.permissions as TenantData['permissions']) || {}), ...seed.permissions }
                });
              })
              .catch((e) => console.error('Seeding failed', e));
            return;
          }
          const mapped = NODE_MAPPERS[node](raw);
          setData((prev) => ({ ...prev, [node]: mapped }));
          setLoaded((prev) => {
            if (prev.has(node)) return prev;
            const next = new Set(prev);
            next.add(node);
            return next;
          });
        },
        (err) => {
          console.error(err);
          if (node === 'settings') setAccess('error');
        }
      )
    );
    return () => unsubs.forEach((u) => u());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [backend, access]);

  // Local demo: cashier access is derived from permissions inside the data
  const myPermission = data.permissions[session.uid] || null;
  const effectiveAccess: AccessState = useMemo(() => {
    if (access !== 'granted') return access;
    if (session.isOwner) return 'granted';
    if (backend.kind === 'local' && loaded.has('permissions')) {
      if (!myPermission) return 'pending';
      return myPermission.active ? 'granted' : 'inactive';
    }
    return access;
  }, [access, session.isOwner, backend.kind, loaded, myPermission]);

  const ready = effectiveAccess !== 'granted' ? effectiveAccess !== 'loading' : loaded.size === TENANT_NODES.length;

  const perms = useMemo<EffectivePermissions>(() => {
    const viewAs = session.isOwner && viewAsUserId && viewAsUserId !== session.uid ? data.permissions[viewAsUserId] : null;
    if (viewAs) return { isOwner: false, modules: viewAs.modules, actions: viewAs.actions };
    if (session.isOwner) return { isOwner: true, ...OWNER_PERMISSIONS };
    if (myPermission) return { isOwner: false, modules: myPermission.modules, actions: myPermission.actions };
    return NO_ACCESS;
  }, [session.isOwner, session.uid, viewAsUserId, data.permissions, myPermission]);

  const actor = useMemo<Actor>(() => ({ uid: session.uid, name: session.profile.displayName }), [session.uid, session.profile.displayName]);

  const permsRef = useRef(perms);
  permsRef.current = perms;
  const ctx = useCallback((): OpContext => ({ data: dataRef.current, backend, actor, perms: permsRef.current }), [backend, actor]);

  const ops = useMemo<BoundOps>(
    () => ({
      checkout: (i) => Ops.checkout(ctx(), i),
      addWatch: (i) => Ops.addWatch(ctx(), i),
      updateWatch: (id, p) => Ops.updateWatch(ctx(), id, p),
      adjustStock: (i) => Ops.adjustStock(ctx(), i),
      processReturn: (i) => Ops.processReturn(ctx(), i),
      addDebtor: (i) => Ops.addDebtor(ctx(), i),
      updateDebtor: (id, i) => Ops.updateDebtor(ctx(), id, i),
      addCreditor: (i) => Ops.addCreditor(ctx(), i),
      updateCreditor: (id, i) => Ops.updateCreditor(ctx(), id, i),
      recordSettlement: (i) => Ops.recordSettlement(ctx(), i),
      recordSupplierBill: (i) => Ops.recordSupplierBill(ctx(), i),
      addExpense: (i) => Ops.addExpense(ctx(), i),
      deleteExpense: (id) => Ops.deleteExpense(ctx(), id),
      updateSettings: (i) => Ops.updateSettings(ctx(), i),
      updateCounters: (c) => Ops.updateCounters(ctx(), c),
      setAiEnabled: (v) => Ops.setAiEnabled(ctx(), v),
      savePermission: (e) => Ops.savePermission(ctx(), e),
      approveJoinRequest: (r, c, role) => Ops.approveJoinRequest(ctx(), r, c, role),
      rejectJoinRequest: (u) => Ops.rejectJoinRequest(ctx(), u),
      exportBackup: () => Ops.buildBackup(ctx(), session.env, session.superUserId),
      restoreBackup: (json) => Ops.restoreBackup(ctx(), json),
      resetDemoData: async () => {
        const fresh = seedFor(session);
        const c = ctx();
        const ownPerm = c.data.permissions[session.uid];
        if (ownPerm && !fresh.permissions[session.uid]) fresh.permissions[session.uid] = ownPerm;
        if (session.superUserId !== DEMO_TENANT_ID && session.env === 'Live') {
          // Live tenants reset to the Capital Watch demo catalogue (explicit owner action)
          const demo = createSeedTenant({ ownerId: session.uid, ownerName: session.profile.displayName, ownerEmail: session.profile.email, shopName: c.data.settings.shopName, includeDemoCashiers: false });
          demo.permissions = { ...c.data.permissions, ...demo.permissions };
          await Ops.replaceTenant(c, demo);
          return;
        }
        await Ops.replaceTenant(c, fresh);
      }
    }),
    [ctx, session]
  );

  const lists = useMemo<TenantLists>(
    () => ({
      watches: Object.values(data.watches).sort((a, b) => a.sku.localeCompare(b.sku)),
      invoices: Object.values(data.invoices).sort(byCreatedDesc),
      returns: Object.values(data.returns).sort(byCreatedDesc),
      debtors: Object.values(data.debtors).sort((a, b) => a.name.localeCompare(b.name)),
      creditors: Object.values(data.creditors).sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
      ledger: Object.values(data.ledgerTransactions).sort(byCreatedDesc),
      expenses: Object.values(data.expenses).sort(byCreatedDesc),
      stockAdjustments: Object.values(data.stockAdjustments).sort(byCreatedDesc),
      permissions: Object.values(data.permissions).sort((a, b) => (a.role === 'Owner' ? -1 : b.role === 'Owner' ? 1 : a.assignedCounter.localeCompare(b.assignedCounter))),
      joinRequests: Object.values(data.joinRequests).sort((a, b) => b.requestedAt - a.requestedAt)
    }),
    [data]
  );

  const value = useMemo<TenantContextValue>(
    () => ({ session, ready, access: effectiveAccess, data, lists, backend, myPermission, perms, viewAsUserId, setViewAsUserId, actor, ops }),
    [session, ready, effectiveAccess, data, lists, backend, myPermission, perms, viewAsUserId, actor, ops]
  );

  return <TenantContext.Provider value={value}>{children}</TenantContext.Provider>;
}

export function useTenant() {
  const ctx = useContext(TenantContext);
  if (!ctx) throw new Error('useTenant must be used inside <TenantProvider>');
  return ctx;
}

/** Convenience re-export so components can `useAuthSafe` without importing two modules. */
export { useAuth };
