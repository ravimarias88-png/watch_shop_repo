'use client';
// ============================================================================
// Tenant data backends. Both expose the same API so the rest of the app is
// agnostic to whether it runs on Firebase RTDB (production) or the local
// demo store (no Firebase config). Paths are RELATIVE to /{env}/{superUserId}.
// ============================================================================
import {
  get,
  increment as rtdbIncrement,
  off,
  onValue,
  ref,
  runTransaction,
  set,
  update
} from 'firebase/database';
import { getFirebase } from '../firebase/client';
import { tenantRoot } from '../firebase/paths';
import { stripUndefined } from '../firebase/mappers';
import type { Env, TenantData } from '../types';
import { TENANT_NODES } from '../types';

export interface IncrementOp {
  __op: 'inc';
  by: number;
}
export const inc = (by: number): IncrementOp => ({ __op: 'inc', by });
const isInc = (v: unknown): v is IncrementOp => !!v && typeof v === 'object' && (v as IncrementOp).__op === 'inc';

/** Multi-path update map, e.g. { 'watches/w1/stock': inc(-2), 'invoices/inv-9': {...} } */
export type Updates = Record<string, unknown>;

export type SequenceKey = 'invoiceSeq' | 'returnSeq';

export interface TenantBackend {
  readonly kind: 'rtdb' | 'local';
  /** Subscribe to a path relative to the tenant root (e.g. 'watches' or 'permissions/uid'). */
  subscribe(path: string, cb: (raw: unknown) => void, onError?: (err: Error) => void): () => void;
  update(updates: Updates): Promise<void>;
  reserveSequence(key: SequenceKey): Promise<number>;
  readAll(): Promise<Partial<TenantData> | null>;
  replaceAll(data: TenantData): Promise<void>;
}

// ---------------------------------------------------------------------------
// Firebase Realtime Database backend
// ---------------------------------------------------------------------------
export function createRtdbBackend(env: Env, superUserId: string): TenantBackend {
  const { db } = getFirebase();
  const root = tenantRoot(env, superUserId);
  return {
    kind: 'rtdb',
    subscribe(path, cb, onError) {
      const r = ref(db, `${root}/${path}`);
      const unsub = onValue(
        r,
        (snap) => cb(snap.val()),
        (err) => {
          console.error(`[rtdb] ${path}`, err);
          onError?.(err);
        }
      );
      return () => {
        unsub();
        off(r);
      };
    },
    async update(updates) {
      const prefixed: Record<string, unknown> = {};
      Object.entries(updates).forEach(([path, value]) => {
        prefixed[`${root}/${path}`] = isInc(value) ? rtdbIncrement(value.by) : stripUndefined(value);
      });
      await update(ref(db), prefixed);
    },
    async reserveSequence(key) {
      const result = await runTransaction(ref(db, `${root}/settings/${key}`), (cur) => (Number(cur) || (key === 'invoiceSeq' ? 1000 : 100)) + 1);
      return Number(result.snapshot.val());
    },
    async readAll() {
      const snap = await get(ref(db, root));
      return (snap.val() as Partial<TenantData>) || null;
    },
    async replaceAll(data) {
      await set(ref(db, root), stripUndefined(data));
    }
  };
}

// ---------------------------------------------------------------------------
// Local demo backend (localStorage + cross-tab `storage` events = real-time
// sync between browser tabs acting as different cashier counters).
// ---------------------------------------------------------------------------
const LOCAL_PREFIX = 'cw:tenant:';
export const localTenantKey = (env: Env, superUserId: string) => `${LOCAL_PREFIX}${env}:${superUserId}`;

function setDeep(obj: Record<string, any>, path: string[], value: unknown) {
  let cur = obj;
  for (let i = 0; i < path.length - 1; i++) {
    const k = path[i];
    if (cur[k] == null || typeof cur[k] !== 'object') cur[k] = {};
    cur = cur[k];
  }
  const last = path[path.length - 1];
  if (isInc(value)) cur[last] = (Number(cur[last]) || 0) + value.by;
  else if (value === null || value === undefined) delete cur[last];
  else cur[last] = JSON.parse(JSON.stringify(value));
}

export function createLocalBackend(env: Env, superUserId: string): TenantBackend {
  const key = localTenantKey(env, superUserId);
  const listeners = new Map<string, Set<(raw: unknown) => void>>();

  const read = (): Record<string, any> | null => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  };
  const write = (data: Record<string, any>) => {
    try {
      localStorage.setItem(key, JSON.stringify(data));
    } catch (e) {
      throw new Error(`Local storage write failed: ${(e as Error).message}`);
    }
  };
  const getPath = (data: Record<string, any>, path: string) =>
    path.split('/').filter(Boolean).reduce<any>((cur, k) => (cur == null ? null : cur[k]), data) ?? null;

  /** Notify every listener whose path overlaps one of the touched top-level nodes. */
  const emit = (nodes: Iterable<string>) => {
    const data = read() || {};
    const touched = new Set(nodes);
    listeners.forEach((cbs, path) => {
      if (touched.has(path.split('/')[0])) cbs.forEach((cb) => cb(getPath(data, path)));
    });
  };

  const onStorage = (e: StorageEvent) => {
    if (e.key === key) emit(TENANT_NODES);
  };

  return {
    kind: 'local',
    subscribe(path, cb) {
      if (!listeners.size) window.addEventListener('storage', onStorage);
      if (!listeners.has(path)) listeners.set(path, new Set());
      listeners.get(path)!.add(cb);
      // async initial emit, like onValue (skipped if unsubscribed meanwhile — StrictMode safe)
      queueMicrotask(() => {
        if (listeners.get(path)?.has(cb)) cb(getPath(read() || {}, path));
      });
      return () => {
        listeners.get(path)?.delete(cb);
        if (listeners.get(path)?.size === 0) listeners.delete(path);
        if (!listeners.size) window.removeEventListener('storage', onStorage);
      };
    },
    async update(updates) {
      const data = read() || {};
      const touched = new Set<string>();
      Object.entries(updates).forEach(([path, value]) => {
        const parts = path.split('/').filter(Boolean);
        touched.add(parts[0]);
        setDeep(data, parts, value);
      });
      write(data);
      emit(touched);
    },
    async reserveSequence(seqKey) {
      const data = read() || {};
      data.settings = data.settings || {};
      const next = (Number(data.settings[seqKey]) || (seqKey === 'invoiceSeq' ? 1000 : 100)) + 1;
      data.settings[seqKey] = next;
      write(data);
      emit(['settings']);
      return next;
    },
    async readAll() {
      return read() as Partial<TenantData> | null;
    },
    async replaceAll(data) {
      write(JSON.parse(JSON.stringify(data)));
      emit(TENANT_NODES);
    }
  };
}
