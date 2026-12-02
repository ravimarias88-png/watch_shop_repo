'use client';
// ============================================================================
// Sales Invoices & Wholesale Returns (RMA / Credit Notes)
// ============================================================================
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import type { Invoice } from '@/lib/types';
import { useTenant } from '@/lib/data/TenantProvider';
import { InvoiceLedger } from './InvoiceLedger';
import { ReturnPanel } from './ReturnPanel';
import { CreditNotesList } from './CreditNotesList';

export function ReturnsView() {
  const { data, lists } = useTenant();
  const searchParams = useSearchParams();
  const urlQuery = searchParams.get('q') || '';
  const [query, setQuery] = useState(urlQuery);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const findByNo = useCallback(
    (no: string) => {
      const n = no.trim().toLowerCase();
      return n ? lists.invoices.find((i) => i.invoiceNo.toLowerCase() === n) || null : null;
    },
    [lists.invoices]
  );

  // Deep links (?q=) from the command palette / alerts
  useEffect(() => {
    setQuery(urlQuery);
    const exact = findByNo(urlQuery);
    if (exact) setSelectedId(exact.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlQuery]);

  const counters = useMemo(() => {
    const set = new Set<string>(data.settings.counters);
    lists.invoices.forEach((i) => i.counterId && set.add(i.counterId));
    return Array.from(set).sort();
  }, [data.settings.counters, lists.invoices]);

  const selected = selectedId ? data.invoices[selectedId] || null : null;
  const dealer = selected?.partyId ? data.debtors[selected.partyId] || null : null;

  const select = useCallback((id: string) => {
    setSelectedId(id);
    if (typeof window !== 'undefined' && !window.matchMedia('(min-width: 1024px)').matches) {
      requestAnimationFrame(() => panelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
    }
  }, []);

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div ref={panelRef} className="lg:col-span-5 order-2 lg:order-1 lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto scroll-mt-20">
          <ReturnPanel
            key={selectedId ?? 'none'}
            invoice={selected}
            returns={lists.returns}
            dealer={dealer}
            onClear={() => setSelectedId(null)}
            onLookup={(no) => {
              const inv = findByNo(no);
              if (inv) select(inv.id);
              return !!inv;
            }}
          />
        </div>
        <div className="lg:col-span-7 order-1 lg:order-2 min-w-0">
          <InvoiceLedger
            invoices={lists.invoices}
            counters={counters}
            query={query}
            onQueryChange={setQuery}
            selectedId={selectedId}
            onSelect={(inv: Invoice) => select(inv.id)}
          />
        </div>
      </div>
      <CreditNotesList returns={lists.returns} onOpenInvoice={(id) => data.invoices[id] && select(id)} />
    </div>
  );
}
