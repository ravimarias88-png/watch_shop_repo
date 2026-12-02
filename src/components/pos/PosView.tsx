'use client';
// ============================================================================
// POS Billing — dual-mode (Retail / Wholesale) counter terminal.
// Left 7 cols: scanner + catalogue. Right 5 cols: checkout. On < lg the
// panels stack and a sticky bottom bar keeps the Net Payable visible.
// ============================================================================
import React, { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import type { WatchItem } from '@/lib/types';
import { WATCH_CATEGORIES } from '@/lib/types';
import { useTenant } from '@/lib/data/TenantProvider';
import { useUI } from '@/lib/ui/UIProvider';
import { usePos } from '@/lib/pos/PosProvider';
import { useToast } from '@/components/ui/Toast';
import { computeCartTotals } from '@/lib/pricing';
import { marginGuardrail } from '@/lib/ai/insights';
import { BillTabs } from './BillTabs';
import { ScannerBar, type CategoryFilter } from './ScannerBar';
import { CatalogGrid } from './CatalogGrid';
import { CheckoutPanel } from './CheckoutPanel';
import { MarginGuardrail, MobileTotalsBar } from './PosExtras';
import { useCompleteSale } from './useCompleteSale';

const SCAN_CHAR = /^[a-zA-Z0-9-]$/;

const matchesQuery = (w: WatchItem, q: string) =>
  !q || w.brand.toLowerCase().includes(q) || w.model.toLowerCase().includes(q) || w.sku.toLowerCase().includes(q) || w.barcode.toLowerCase().includes(q);

const isEditable = (el: Element | null) =>
  !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || (el as HTMLElement).isContentEditable);

const isDesktop = () => typeof window !== 'undefined' && window.matchMedia('(min-width: 1024px)').matches;

export function PosView() {
  const { data, lists } = useTenant();
  const ui = useUI();
  const { activeBill, activeIndex, addItem, addByCode } = usePos();
  const { toast } = useToast();

  const scannerRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const deferredQuery = useDeferredValue(query);
  const [category, setCategory] = useState<CategoryFilter>('ALL');

  const totals = useMemo(
    () => computeCartTotals(activeBill.lines, data.watches, activeBill.mode, activeBill.cartDiscount),
    [activeBill.lines, activeBill.mode, activeBill.cartDiscount, data.watches]
  );
  const { submit, submitting } = useCompleteSale(totals);

  const guardrail = useMemo(
    () => (data.settings.aiFeaturesEnabled ? marginGuardrail(activeBill.mode, totals, activeBill.lines.map((l) => l.productId), data.watches) : null),
    [data.settings.aiFeaturesEnabled, activeBill.mode, activeBill.lines, totals, data.watches]
  );

  const categoryCounts = useMemo(() => {
    const counts = { ALL: lists.watches.length } as Record<CategoryFilter, number>;
    WATCH_CATEGORIES.forEach((c) => (counts[c] = 0));
    lists.watches.forEach((w) => (counts[w.category] = (counts[w.category] || 0) + 1));
    return counts;
  }, [lists.watches]);

  const filtered = useMemo(() => {
    const q = deferredQuery.trim().toLowerCase();
    return lists.watches
      .filter((w) => (category === 'ALL' || w.category === category) && matchesQuery(w, q))
      .sort((a, b) => Number(b.stock > 0) - Number(a.stock > 0));
  }, [lists.watches, deferredQuery, category]);

  const inCart = useMemo(() => Object.fromEntries(activeBill.lines.map((l) => [l.productId, l.qty])) as Record<string, number>, [activeBill.lines]);

  // ---- Scanner focus management -------------------------------------------
  const focusScanner = useCallback((force = false) => {
    if (!force && !isDesktop()) return; // avoid popping the soft keyboard on phones/tablets
    requestAnimationFrame(() => scannerRef.current?.focus({ preventScroll: true }));
  }, []);

  useEffect(() => {
    focusScanner();
  }, [focusScanner, activeIndex]);

  const anyModalOpen = !!(ui.receiptInvoice || ui.creditNote || ui.barcodeWatch || ui.commandOpen || ui.mobileMenuOpen);
  useEffect(() => {
    if (!anyModalOpen) focusScanner();
  }, [anyModalOpen, focusScanner]);

  // ---- Scan / search handling ----------------------------------------------
  const handleScan = useCallback(
    (raw: string) => {
      const code = raw.trim();
      if (!code) return;
      const lc = code.toLowerCase();
      const exact = lists.watches.find((w) => w.barcode.toLowerCase() === lc || w.sku.toLowerCase() === lc);
      if (exact) {
        const added = addByCode(code);
        if (added) toast(`Scanned: ${added.brand} (${added.barcode})`, 'success');
        setQuery('');
        focusScanner();
        return;
      }
      // Not an exact barcode/SKU: treat as a catalogue search. A single
      // in-stock hit is added straight away (fast keyboard billing).
      const hits = lists.watches.filter((w) => (category === 'ALL' || w.category === category) && matchesQuery(w, lc));
      if (hits.length === 1 && hits[0].stock > 0) {
        if (addItem(hits[0])) toast(`Added: ${hits[0].brand} ${hits[0].model}`, 'success');
        setQuery('');
        focusScanner();
        return;
      }
      if (!hits.length) toast(`No watch matches "${code}". Check the barcode or search by brand / model.`, 'warning');
    },
    [lists.watches, addByCode, addItem, toast, focusScanner, category]
  );

  const simulateScan = useCallback(() => {
    const pool = lists.watches.filter((w) => w.stock > (inCart[w.id] || 0));
    if (!pool.length) {
      toast('No in-stock watches available to scan.', 'warning');
      return;
    }
    const pick = pool[Math.floor(Math.random() * pool.length)];
    handleScan(pick.barcode);
  }, [lists.watches, inCart, handleScan, toast]);

  const handleAdd = useCallback(
    (w: WatchItem) => {
      addItem(w);
      focusScanner();
    },
    [addItem, focusScanner]
  );

  // ---- Global keyboard: F2 / F9 + hardware scanner burst capture ------------
  const submitRef = useRef(submit);
  submitRef.current = submit;
  const modalRef = useRef(anyModalOpen);
  modalRef.current = anyModalOpen;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const dialogOpen = modalRef.current || !!document.querySelector('[role="dialog"]');
      if (e.key === 'F2') {
        e.preventDefault();
        if (dialogOpen) return;
        scannerRef.current?.focus();
        scannerRef.current?.select();
        return;
      }
      if (e.key === 'F9') {
        e.preventDefault();
        if (!dialogOpen) void submitRef.current();
        return;
      }
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || dialogOpen) return;
      if (!SCAN_CHAR.test(e.key) || isEditable(document.activeElement)) return;
      // A scanner (or the cashier) started typing while nothing editable was
      // focused: start a fresh scan buffer in the scanner input and hand focus
      // to it so the rest of the burst (and the trailing Enter) lands there.
      e.preventDefault();
      setQuery(e.key);
      scannerRef.current?.focus({ preventScroll: true });
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const checkoutBlocked = !activeBill.lines.length || (activeBill.mode === 'WHOLESALE' && !activeBill.debtorId);

  return (
    <div className="space-y-4 pb-24 lg:pb-0">
      <BillTabs disabled={submitting} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <section className="lg:col-span-7 space-y-4 min-w-0" aria-label="Watch catalogue and barcode scanner">
          <ScannerBar
            inputRef={scannerRef}
            query={query}
            onQueryChange={setQuery}
            onSubmit={handleScan}
            onSimulate={simulateScan}
            category={category}
            onCategoryChange={(c) => {
              setCategory(c);
              focusScanner();
            }}
            categoryCounts={categoryCounts}
          />
          {guardrail && <MarginGuardrail message={guardrail} />}
          <CatalogGrid watches={filtered} mode={activeBill.mode} inCart={inCart} onAdd={handleAdd} resetKey={`${category}|${deferredQuery}`} />
        </section>

        <section className="lg:col-span-5 min-w-0" aria-label="Checkout">
          <CheckoutPanel totals={totals} submitting={submitting} onSubmit={() => void submit()} onRefocus={() => focusScanner()} />
        </section>
      </div>

      <MobileTotalsBar totals={totals} lineCount={activeBill.lines.length} submitting={submitting} disabled={checkoutBlocked} onSubmit={() => void submit()} />
    </div>
  );
}
