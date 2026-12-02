'use client';
// Shop operational expense ledger: search, category + date-range filters,
// grouped-by-day list with daily subtotals, CSV export and owner-only delete.
import React, { useEffect, useMemo, useState } from 'react';
import { Download, Receipt, Search, Trash2, X } from 'lucide-react';
import { useTenant } from '@/lib/data/TenantProvider';
import { useToast } from '@/components/ui/Toast';
import { Badge, Button, Card, EmptyState, Input, Modal, Segmented, Select } from '@/components/ui/primitives';
import { cn, formatDateTime, formatLKR, relativeTime } from '@/lib/format';
import { EXPENSE_CATEGORIES, type Expense, type ExpenseCategory } from '@/lib/types';
import { CATEGORY_STYLE, RANGE_LABELS, dateKeyLabel, sumAmount, type CategoryFilter, type ExpenseRange } from './expenseUtils';

const PAGE = 40;

export function ExpenseLedger({
  rows,
  todayKey,
  search,
  onSearch,
  category,
  onCategory,
  range,
  onRange,
  onExport
}: {
  rows: Expense[];
  todayKey: string;
  search: string;
  onSearch: (v: string) => void;
  category: CategoryFilter;
  onCategory: (v: CategoryFilter) => void;
  range: ExpenseRange;
  onRange: (v: ExpenseRange) => void;
  onExport: () => void;
}) {
  const { perms, ops } = useTenant();
  const { toast, toastError } = useToast();
  const [visible, setVisible] = useState(PAGE);
  const [pendingDelete, setPendingDelete] = useState<Expense | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Reset pagination whenever the filter set changes
  useEffect(() => setVisible(PAGE), [search, category, range]);

  const total = useMemo(() => sumAmount(rows), [rows]);

  const groups = useMemo(() => {
    // Day subtotals reflect the whole day, not just the visible page
    const daily = new Map<string, number>();
    rows.forEach((r) => daily.set(r.date, (daily.get(r.date) || 0) + r.amount));
    const out: Array<{ date: string; items: Expense[]; subtotal: number }> = [];
    rows.slice(0, visible).forEach((e) => {
      const last = out[out.length - 1];
      if (last && last.date === e.date) last.items.push(e);
      else out.push({ date: e.date, items: [e], subtotal: daily.get(e.date) || 0 });
    });
    return out;
  }, [rows, visible]);

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      await ops.deleteExpense(pendingDelete.id);
      toast(`Deleted expense: ${pendingDelete.title}`);
      setPendingDelete(null);
    } catch (e) {
      toastError(e);
    } finally {
      setDeleting(false);
    }
  };

  const filtersActive = !!search || category !== 'ALL';

  return (
    <Card className="p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div>
          <h4 className="text-sm font-bold text-slate-900">Shop Operational Expense Ledger</h4>
          <p className="text-[11px] text-slate-500">
            {rows.length} entr{rows.length === 1 ? 'y' : 'ies'} • {RANGE_LABELS[range]}
            {category !== 'ALL' && <> • {category}</>}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="px-3 py-1 rounded-full bg-rose-50 border border-rose-200 text-rose-700 text-xs font-extrabold" aria-live="polite">
            Total: {formatLKR(total)}
          </span>
          <Button variant="secondary" size="sm" icon={Download} onClick={onExport} disabled={!rows.length}>
            CSV
          </Button>
        </div>
      </div>

      {/* Filter bar */}
      <div className="flex flex-col gap-2 mb-3 lg:flex-row lg:items-center">
        <div className="relative flex-1 min-w-0">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden />
          <Input
            type="search"
            value={search}
            onChange={(e) => onSearch(e.target.value)}
            placeholder="Search description, category, amount, staff…"
            className="pl-8"
            aria-label="Search expenses"
          />
        </div>
        <Select
          value={category}
          onChange={(e) => onCategory(e.target.value as CategoryFilter)}
          className="lg:w-56"
          aria-label="Filter by category"
        >
          <option value="ALL">All categories</option>
          {EXPENSE_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </Select>
        <Segmented<ExpenseRange>
          value={range}
          onChange={onRange}
          activeClass="bg-amber-600 text-white shadow-2xs"
          options={(Object.keys(RANGE_LABELS) as ExpenseRange[]).map((r) => ({ value: r, label: RANGE_LABELS[r] }))}
        />
      </div>
      {filtersActive && (
        <div className="flex flex-wrap items-center gap-1.5 mb-3">
          {search && (
            <button type="button" onClick={() => onSearch('')} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 border border-slate-200 text-[10px] font-bold text-slate-700 hover:bg-slate-200">
              “{search}” <X className="w-3 h-3" aria-label="Clear search" />
            </button>
          )}
          {category !== 'ALL' && (
            <button type="button" onClick={() => onCategory('ALL')} className={cn('inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-bold', CATEGORY_STYLE[category].chip)}>
              {category} <X className="w-3 h-3" aria-label="Clear category" />
            </button>
          )}
        </div>
      )}

      {rows.length === 0 ? (
        <EmptyState
          icon={Receipt}
          title={filtersActive ? 'No expenses match these filters' : `No expenses recorded ${range === 'ALL' ? 'yet' : `for ${RANGE_LABELS[range].toLowerCase()}`}`}
          hint={filtersActive ? 'Try clearing the search or category filter.' : 'Use the quick entry form to record a shop cost.'}
        />
      ) : (
        <div className="space-y-4">
          {groups.map((g) => (
            <section key={g.date} aria-label={dateKeyLabel(g.date)}>
              <div className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200/80 text-[11px]">
                <span className="font-bold text-slate-700 flex items-center gap-1.5">
                  {dateKeyLabel(g.date)}
                  {g.date === todayKey && <Badge tone="amber">Today</Badge>}
                </span>
                <span className="font-extrabold text-rose-600">-{formatLKR(g.subtotal)}</span>
              </div>
              <ul className="divide-y divide-slate-100 text-xs">
                {g.items.map((ex) => (
                  <li key={ex.id} className="py-3 px-1 flex items-center justify-between gap-3">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <span className={cn('mt-1 w-2 h-2 rounded-full shrink-0', CATEGORY_STYLE[ex.category as ExpenseCategory]?.dot || 'bg-slate-400')} aria-hidden />
                      <div className="min-w-0">
                        <p className="font-bold text-slate-900 truncate">{ex.title}</p>
                        <p className="text-slate-500 text-[11px] truncate">
                          {ex.category} • {ex.recordedBy || '—'} •{' '}
                          <time dateTime={new Date(ex.createdAt).toISOString()} title={formatDateTime(ex.createdAt)}>
                            {relativeTime(ex.createdAt)}
                          </time>
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="font-extrabold text-rose-600">-{formatLKR(ex.amount)}</span>
                      {perms.isOwner && (
                        <button
                          type="button"
                          onClick={() => setPendingDelete(ex)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
                          aria-label={`Delete expense ${ex.title}`}
                          title="Delete entry (owner only)"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))}
          {rows.length > visible && (
            <div className="text-center">
              <Button variant="secondary" size="sm" onClick={() => setVisible((v) => v + PAGE)}>
                Show {Math.min(PAGE, rows.length - visible)} more of {rows.length - visible} remaining
              </Button>
            </div>
          )}
        </div>
      )}

      <Modal
        open={!!pendingDelete}
        onClose={() => !deleting && setPendingDelete(null)}
        title="Delete expense entry?"
        subtitle="This permanently removes it from the ledger, Net Cash Surplus and P&L reports."
        size="sm"
      >
        {pendingDelete && (
          <div className="space-y-4 text-xs">
            <div className="rounded-xl border border-rose-200 bg-rose-50/60 p-3 space-y-1">
              <p className="font-bold text-slate-900">{pendingDelete.title}</p>
              <p className="text-slate-600">
                {pendingDelete.category} • {dateKeyLabel(pendingDelete.date)}
              </p>
              <p className="font-extrabold text-rose-600">{formatLKR(pendingDelete.amount)}</p>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setPendingDelete(null)} disabled={deleting}>
                Cancel
              </Button>
              <Button variant="danger" icon={Trash2} onClick={confirmDelete} disabled={deleting}>
                {deleting ? 'Deleting…' : 'Delete'}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </Card>
  );
}
