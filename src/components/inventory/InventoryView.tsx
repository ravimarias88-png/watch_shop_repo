'use client';
// Inventory & Barcodes — full-bleed watch catalogue with filters, valuation
// summary, add/edit/adjust modals and the stock audit trail.
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { AlertTriangle, ArrowDownUp, Boxes, Download, Package, PackageX, Plus, Search, ShieldAlert, Wallet, X } from 'lucide-react';
import { Button, Card, EmptyState, Segmented, Select, Toggle } from '@/components/ui/primitives';
import { useTenant } from '@/lib/data/TenantProvider';
import { useUI } from '@/lib/ui/UIProvider';
import { useToast } from '@/components/ui/Toast';
import { isLowStock, sold30dMap } from '@/lib/pricing';
import { cn, downloadCSV, formatLKR, formatNumber, todayKey } from '@/lib/format';
import { WATCH_CATEGORIES, type WatchCategory, type WatchItem } from '@/lib/types';
import { InventoryCard } from './InventoryCard';
import { AddWatchModal, EditWatchModal } from './WatchFormModals';
import { StockAdjustModal } from './StockAdjustModal';
import { AuditTrail } from './AuditTrail';

type CategoryFilter = 'ALL' | WatchCategory;
type SortKey = 'sku' | 'stock' | 'sales' | 'price';

const SORT_LABELS: Record<SortKey, string> = {
  sku: 'Sort: SKU (A → Z)',
  stock: 'Sort: Stock (lowest first)',
  sales: 'Sort: 30-day sales (best first)',
  price: 'Sort: Retail price (highest first)'
};

export function InventoryView() {
  const { lists, perms, ops } = useTenant();
  const { openBarcode } = useUI();
  const { toast, toastError } = useToast();
  const params = useSearchParams();
  const qParam = params.get('q') || '';
  const filterParam = params.get('filter');

  const [search, setSearch] = useState(qParam);
  const [category, setCategory] = useState<CategoryFilter>('ALL');
  const [lowOnly, setLowOnly] = useState(filterParam === 'low');
  const [sort, setSort] = useState<SortKey>('sku');
  const [addOpen, setAddOpen] = useState(false);
  const [editing, setEditing] = useState<WatchItem | null>(null);
  const [adjusting, setAdjusting] = useState<WatchItem | null>(null);
  const [busyIds, setBusyIds] = useState<ReadonlySet<string>>(new Set());

  // Re-apply deep links (Ctrl+K palette / alert centre) while already on the page.
  useEffect(() => setSearch(qParam), [qParam]);
  useEffect(() => {
    if (filterParam === 'low') setLowOnly(true);
  }, [filterParam]);

  const canAdjust = perms.isOwner || perms.actions.stockAdjust;
  const sold = useMemo(() => sold30dMap(lists.invoices, lists.returns), [lists.invoices, lists.returns]);
  const hasInvoices = lists.invoices.length > 0;
  const soldOf = useCallback((w: WatchItem) => (hasInvoices ? sold[w.id] ?? 0 : w.sold30d || 0), [sold, hasInvoices]);

  const categoryCounts = useMemo(() => {
    const counts: Record<CategoryFilter, number> = { ALL: lists.watches.length, MEN: 0, WOMEN: 0, SMART: 0, UNISEX: 0, ACCESSORY: 0 };
    lists.watches.forEach((w) => (counts[w.category] = (counts[w.category] || 0) + 1));
    return counts;
  }, [lists.watches]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const rows = lists.watches.filter((w) => {
      if (category !== 'ALL' && w.category !== category) return false;
      if (lowOnly && !isLowStock(w)) return false;
      if (!q) return true;
      return (
        w.brand.toLowerCase().includes(q) ||
        w.model.toLowerCase().includes(q) ||
        w.sku.toLowerCase().includes(q) ||
        w.barcode.toLowerCase().includes(q) ||
        `${w.brand} ${w.model}`.toLowerCase().includes(q)
      );
    });
    const sorted = [...rows];
    switch (sort) {
      case 'stock':
        sorted.sort((a, b) => a.stock - b.stock || a.sku.localeCompare(b.sku));
        break;
      case 'sales':
        sorted.sort((a, b) => soldOf(b) - soldOf(a) || a.sku.localeCompare(b.sku));
        break;
      case 'price':
        sorted.sort((a, b) => b.retailPrice - a.retailPrice || a.sku.localeCompare(b.sku));
        break;
      default:
        sorted.sort((a, b) => a.sku.localeCompare(b.sku));
    }
    return sorted;
  }, [lists.watches, search, category, lowOnly, sort, soldOf]);

  const summary = useMemo(() => {
    let units = 0;
    let quarantine = 0;
    let cost = 0;
    let wholesale = 0;
    let retail = 0;
    let low = 0;
    for (const w of lists.watches) {
      units += w.stock;
      quarantine += w.quarantineStock || 0;
      cost += w.stock * w.costPrice;
      wholesale += w.stock * w.wholesalePrice;
      retail += w.stock * w.retailPrice;
      if (isLowStock(w)) low += 1;
    }
    return { skus: lists.watches.length, units, quarantine, cost, wholesale, retail, low };
  }, [lists.watches]);

  const quickAdjust = useCallback(
    async (w: WatchItem, delta: 1 | -1) => {
      setBusyIds((s) => new Set(s).add(w.id));
      try {
        await ops.adjustStock({ productId: w.id, delta, reason: 'Quick Adjust', note: 'Inline quick adjustment from inventory card' });
      } catch (err) {
        toastError(err);
      } finally {
        setBusyIds((s) => {
          const next = new Set(s);
          next.delete(w.id);
          return next;
        });
      }
    },
    [ops, toastError]
  );

  const exportCsv = () => {
    if (!filtered.length) {
      toast('Nothing to export for the current filters.', 'info');
      return;
    }
    downloadCSV(
      `capital-watch-inventory-${todayKey()}.csv`,
      ['SKU', 'Barcode', 'Brand', 'Model', 'Category', 'Cost (LKR)', 'Wholesale (LKR)', 'Retail (LKR)', 'Stock', 'Quarantine', 'Low-Stock Threshold', 'Status', 'Warranty (Months)', 'Sold 30d', 'Stock Value @ Cost (LKR)'],
      filtered.map((w) => [
        w.sku,
        w.barcode,
        w.brand,
        w.model,
        w.category,
        w.costPrice,
        w.wholesalePrice,
        w.retailPrice,
        w.stock,
        w.quarantineStock || 0,
        w.lowStockThreshold,
        isLowStock(w) ? 'LOW STOCK' : 'IN STOCK',
        w.warrantyMonths,
        soldOf(w),
        w.stock * w.costPrice
      ])
    );
    toast(`Exported ${filtered.length} SKU(s) to CSV`);
  };

  const hasFilters = !!search.trim() || category !== 'ALL' || lowOnly;
  const clearFilters = () => {
    setSearch('');
    setCategory('ALL');
    setLowOnly(false);
  };

  const onEdit = useCallback((w: WatchItem) => setEditing(w), []);
  const onAdjust = useCallback((w: WatchItem) => setAdjusting(w), []);
  const onPrint = useCallback((w: WatchItem) => openBarcode(w), [openBarcode]);

  return (
    <div className="space-y-4">
      {/* Filter bar */}
      <Card className="p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" aria-hidden />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter inventory by brand, model, SKU or barcode..."
              aria-label="Search inventory"
              className="w-full bg-slate-50 border border-slate-300 rounded-xl pl-10 pr-9 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-amber-500 focus:bg-white"
            />
            {search && (
              <button type="button" onClick={() => setSearch('')} className="absolute right-2.5 top-2 p-0.5 rounded text-slate-400 hover:text-slate-700" aria-label="Clear search">
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="secondary" icon={Download} onClick={exportCsv}>
              CSV Export
            </Button>
            <Button icon={Plus} onClick={() => setAddOpen(true)}>
              Add New Watch SKU
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <Segmented<CategoryFilter>
            value={category}
            onChange={setCategory}
            options={(['ALL', ...WATCH_CATEGORIES] as CategoryFilter[]).map((c) => ({
              value: c,
              label: (
                <span>
                  {c} <span className="text-slate-400 font-semibold">{categoryCounts[c]}</span>
                </span>
              )
            }))}
          />
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <Toggle checked={lowOnly} onChange={setLowOnly} label="Show low stock only" />
              <span className={cn('text-[11px] font-bold', lowOnly ? 'text-rose-700' : 'text-slate-600')}>Low Stock ({summary.low})</span>
            </div>
            <div className="flex items-center gap-1.5">
              <ArrowDownUp className="w-3.5 h-3.5 text-slate-400" aria-hidden />
              <label htmlFor="inv-sort" className="sr-only">
                Sort inventory
              </label>
              <div className="w-56">
                <Select id="inv-sort" value={sort} onChange={(e) => setSort(e.target.value as SortKey)}>
                  {(Object.keys(SORT_LABELS) as SortKey[]).map((k) => (
                    <option key={k} value={k}>
                      {SORT_LABELS[k]}
                    </option>
                  ))}
                </Select>
              </div>
            </div>
          </div>
        </div>
      </Card>

      {/* Summary strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-7 gap-3">
        <SummaryTile icon={Package} label="Total SKUs" value={formatNumber(summary.skus)} />
        <SummaryTile icon={Boxes} label="Units in Stock" value={formatNumber(summary.units)} />
        <SummaryTile icon={PackageX} label="Quarantine Units" value={formatNumber(summary.quarantine)} tone={summary.quarantine > 0 ? 'amber' : 'slate'} />
        <SummaryTile icon={Wallet} label="Value @ Cost" value={formatLKR(summary.cost)} />
        <SummaryTile icon={Wallet} label="Value @ Wholesale" value={formatLKR(summary.wholesale)} tone="emerald" />
        <SummaryTile icon={Wallet} label="Value @ Retail" value={formatLKR(summary.retail)} tone="amber" />
        <button type="button" onClick={() => setLowOnly((v) => !v)} className="text-left" aria-pressed={lowOnly} title="Toggle the low-stock filter">
          <SummaryTile icon={AlertTriangle} label="Low-Stock SKUs" value={formatNumber(summary.low)} tone={summary.low > 0 ? 'rose' : 'slate'} active={lowOnly} />
        </button>
      </div>

      {!canAdjust && (
        <p className="flex items-center gap-2 text-[11px] text-slate-600 bg-white border border-slate-200 rounded-xl px-3 py-2">
          <ShieldAlert className="w-3.5 h-3.5 text-amber-600" /> Manual stock adjustments are disabled for your profile. Ask the owner to enable them in Users &amp; Roles.
        </p>
      )}

      {/* Catalogue grid */}
      <div className="flex items-center justify-between text-[11px] text-slate-500">
        <span>
          Showing <strong className="text-slate-800">{filtered.length}</strong> of {lists.watches.length} SKUs
        </span>
        {hasFilters && (
          <button type="button" onClick={clearFilters} className="font-bold text-amber-700 hover:text-amber-800">
            Clear filters
          </button>
        )}
      </div>
      {filtered.length ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4 gap-4">
          {filtered.map((w) => (
            <InventoryCard
              key={w.id}
              watch={w}
              sold30d={soldOf(w)}
              canAdjust={canAdjust}
              busy={busyIds.has(w.id)}
              onQuickAdjust={quickAdjust}
              onAdjust={onAdjust}
              onEdit={onEdit}
              onPrint={onPrint}
            />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={Package}
          title={lists.watches.length ? 'No watches match these filters' : 'Your inventory is empty'}
          hint={lists.watches.length ? 'Try a different search term, category or turn off the low-stock filter.' : 'Add your first watch SKU to start billing and printing barcode labels.'}
          action={
            lists.watches.length ? (
              <Button variant="secondary" size="sm" onClick={clearFilters}>
                Clear filters
              </Button>
            ) : (
              <Button size="sm" icon={Plus} onClick={() => setAddOpen(true)}>
                Add New Watch SKU
              </Button>
            )
          }
        />
      )}

      <AuditTrail />

      {addOpen && <AddWatchModal onClose={() => setAddOpen(false)} />}
      {editing && <EditWatchModal watch={editing} onClose={() => setEditing(null)} />}
      {adjusting && canAdjust && <StockAdjustModal watch={adjusting} onClose={() => setAdjusting(null)} />}
    </div>
  );
}

function SummaryTile({
  icon: Icon,
  label,
  value,
  tone = 'slate',
  active
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: React.ReactNode;
  tone?: 'slate' | 'emerald' | 'amber' | 'rose';
  active?: boolean;
}) {
  const valueTone = { slate: 'text-slate-900', emerald: 'text-emerald-700', amber: 'text-amber-700', rose: 'text-rose-600' }[tone];
  const iconTone = { slate: 'text-slate-400', emerald: 'text-emerald-600', amber: 'text-amber-600', rose: 'text-rose-600' }[tone];
  return (
    <div className={cn('h-full bg-white border rounded-2xl shadow-sm px-3.5 py-3', active ? 'border-rose-300 ring-2 ring-rose-100' : 'border-slate-200')}>
      <div className="flex items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-wide text-slate-500">
        <span className="truncate">{label}</span>
        <Icon className={cn('w-3.5 h-3.5 shrink-0', iconTone)} />
      </div>
      <p className={cn('text-sm sm:text-base font-extrabold mt-1 truncate', valueTone)} title={typeof value === 'string' ? value : undefined}>
        {value}
      </p>
    </div>
  );
}
