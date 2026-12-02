'use client';
// ============================================================================
// Multi-counter POS cart state: 4 held bill tabs (Bill 1–4) per cashier
// counter, persisted per terminal so a refresh never loses a bill.
// ============================================================================
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { CartLine, HeldBill, PaymentMethod, SaleMode, WatchItem } from '../types';
import { useTenant } from '../data/TenantProvider';
import { useUI } from '../ui/UIProvider';
import { useToast } from '@/components/ui/Toast';

export const BILL_COUNT = 4;

const newBill = (index: number, mode: SaleMode = 'RETAIL'): HeldBill => ({
  id: `bill-${index + 1}`,
  label: `Bill ${index + 1}`,
  mode,
  lines: [],
  cartDiscount: 0,
  paymentMethod: mode === 'WHOLESALE' ? 'CREDIT' : 'CASH',
  debtorId: null,
  customerName: 'Walk-in Customer',
  customerPhone: ''
});

interface CounterBills {
  bills: HeldBill[];
  activeIndex: number;
}

interface PosContextValue {
  bills: HeldBill[];
  activeIndex: number;
  activeBill: HeldBill;
  setActiveIndex: (i: number) => void;
  updateBill: (patch: Partial<HeldBill>) => void;
  setMode: (mode: SaleMode) => void;
  setPaymentMethod: (pm: PaymentMethod) => void;
  addItem: (watch: WatchItem, qty?: number) => boolean;
  addByCode: (code: string) => WatchItem | null;
  setLineQty: (productId: string, qty: number) => void;
  updateLine: (productId: string, patch: Partial<CartLine>) => void;
  removeLine: (productId: string) => void;
  clearBill: () => void;
  totalOpenLines: number;
}

const PosContext = createContext<PosContextValue | null>(null);

export function PosProvider({ children }: { children: React.ReactNode }) {
  const { session, data } = useTenant();
  const { activeCounter } = useUI();
  const { toast } = useToast();
  const storageKey = `cw:pos:${session.env}:${session.superUserId}:${session.uid}`;
  const defaultMode: SaleMode = /wholesale/i.test(activeCounter) ? 'WHOLESALE' : 'RETAIL';

  const [state, setState] = useState<Record<string, CounterBills>>({});
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      setState(JSON.parse(localStorage.getItem(storageKey) || '{}'));
    } catch {
      setState({});
    }
    setHydrated(true);
  }, [storageKey]);

  useEffect(() => {
    if (hydrated) localStorage.setItem(storageKey, JSON.stringify(state));
  }, [state, hydrated, storageKey]);

  const counterState: CounterBills = state[activeCounter] || {
    bills: Array.from({ length: BILL_COUNT }, (_, i) => newBill(i, defaultMode)),
    activeIndex: 0
  };
  const activeBill = counterState.bills[counterState.activeIndex] || counterState.bills[0];

  const mutate = useCallback(
    (fn: (cs: CounterBills) => CounterBills) => {
      setState((prev) => {
        const cur = prev[activeCounter] || { bills: Array.from({ length: BILL_COUNT }, (_, i) => newBill(i, defaultMode)), activeIndex: 0 };
        return { ...prev, [activeCounter]: fn(cur) };
      });
    },
    [activeCounter, defaultMode]
  );

  const mutateBill = useCallback(
    (fn: (b: HeldBill) => HeldBill) =>
      mutate((cs) => ({ ...cs, bills: cs.bills.map((b, i) => (i === cs.activeIndex ? fn(b) : b)) })),
    [mutate]
  );

  const addItem = useCallback(
    (watch: WatchItem, qty = 1) => {
      const live = data.watches[watch.id] || watch;
      if (live.stock <= 0) {
        toast(`Out of stock: ${live.brand} ${live.model}`, 'error');
        return false;
      }
      const existing = activeBill.lines.find((l) => l.productId === live.id);
      if (existing && existing.qty + qty > live.stock) {
        toast(`Maximum available stock (${live.stock}) reached for ${live.sku}.`, 'warning');
        return false;
      }
      mutateBill((b) => {
        const ex = b.lines.find((l) => l.productId === live.id);
        if (ex) return { ...b, lines: b.lines.map((l) => (l.productId === live.id ? { ...l, qty: Math.min(live.stock, l.qty + qty) } : l)) };
        return { ...b, lines: [...b.lines, { productId: live.id, qty: Math.min(live.stock, qty), itemDiscount: 0, unitPriceOverride: null }] };
      });
      return true;
    },
    [data.watches, activeBill.lines, mutateBill, toast]
  );

  const value = useMemo<PosContextValue>(
    () => ({
      bills: counterState.bills,
      activeIndex: counterState.activeIndex,
      activeBill,
      setActiveIndex: (i) => mutate((cs) => ({ ...cs, activeIndex: Math.max(0, Math.min(BILL_COUNT - 1, i)) })),
      updateBill: (patch) => mutateBill((b) => ({ ...b, ...patch })),
      setMode: (mode) =>
        mutateBill((b) => ({
          ...b,
          mode,
          paymentMethod: mode === 'WHOLESALE' ? 'CREDIT' : b.paymentMethod === 'CREDIT' ? 'CASH' : b.paymentMethod,
          // Price overrides are tier-specific; clear them on tier switch so every line recalculates
          lines: b.lines.map((l) => ({ ...l, unitPriceOverride: null }))
        })),
      setPaymentMethod: (pm) => mutateBill((b) => ({ ...b, paymentMethod: pm })),
      addItem,
      addByCode: (code) => {
        const q = code.trim().toLowerCase();
        if (!q) return null;
        const match = Object.values(data.watches).find((w) => w.barcode.toLowerCase() === q || w.sku.toLowerCase() === q);
        if (match && addItem(match)) return match;
        return null;
      },
      setLineQty: (pid, qty) =>
        mutateBill((b) => {
          const w = data.watches[pid];
          const capped = Math.max(1, Math.min(w ? w.stock : qty, Math.floor(qty) || 1));
          if (w && qty > w.stock) toast(`Only ${w.stock} pcs of ${w.sku} in stock.`, 'warning');
          return { ...b, lines: b.lines.map((l) => (l.productId === pid ? { ...l, qty: capped } : l)) };
        }),
      updateLine: (pid, patch) => mutateBill((b) => ({ ...b, lines: b.lines.map((l) => (l.productId === pid ? { ...l, ...patch } : l)) })),
      removeLine: (pid) => mutateBill((b) => ({ ...b, lines: b.lines.filter((l) => l.productId !== pid) })),
      clearBill: () => mutate((cs) => ({ ...cs, bills: cs.bills.map((b, i) => (i === cs.activeIndex ? newBill(i, b.mode) : b)) })),
      totalOpenLines: counterState.bills.reduce((s, b) => s + b.lines.length, 0)
    }),
    [counterState, activeBill, mutate, mutateBill, addItem, data.watches, toast]
  );

  return <PosContext.Provider value={value}>{children}</PosContext.Provider>;
}

export function usePos() {
  const ctx = useContext(PosContext);
  if (!ctx) throw new Error('usePos must be used inside <PosProvider>');
  return ctx;
}

