// Shared helpers for the Shop Expenses module.
import type { Expense, ExpenseCategory } from '@/lib/types';
import { toDateKey } from '@/lib/format';

export type ExpenseRange = 'TODAY' | 'WEEK' | 'MONTH' | 'ALL';
export type CategoryFilter = 'ALL' | ExpenseCategory;

export const RANGE_LABELS: Record<ExpenseRange, string> = {
  TODAY: 'Today',
  WEEK: 'This Week',
  MONTH: 'This Month',
  ALL: 'All Time'
};

/** Literal Tailwind classes per category (kept literal for the v4 scanner). */
export const CATEGORY_STYLE: Record<ExpenseCategory, { dot: string; bar: string; chip: string; chipActive: string }> = {
  'Utilities & Rent': {
    dot: 'bg-sky-500',
    bar: 'bg-sky-500',
    chip: 'bg-sky-50 border-sky-200 text-sky-800 hover:bg-sky-100',
    chipActive: 'bg-sky-600 border-sky-600 text-white'
  },
  'Logistics & Courier': {
    dot: 'bg-amber-500',
    bar: 'bg-amber-500',
    chip: 'bg-amber-50 border-amber-200 text-amber-800 hover:bg-amber-100',
    chipActive: 'bg-amber-600 border-amber-600 text-white'
  },
  'Staff Welfare & Batta': {
    dot: 'bg-emerald-500',
    bar: 'bg-emerald-500',
    chip: 'bg-emerald-50 border-emerald-200 text-emerald-800 hover:bg-emerald-100',
    chipActive: 'bg-emerald-600 border-emerald-600 text-white'
  },
  'Packaging & Thermal Rolls': {
    dot: 'bg-violet-500',
    bar: 'bg-violet-500',
    chip: 'bg-violet-50 border-violet-200 text-violet-800 hover:bg-violet-100',
    chipActive: 'bg-violet-600 border-violet-600 text-white'
  },
  'Shop Maintenance': {
    dot: 'bg-slate-500',
    bar: 'bg-slate-500',
    chip: 'bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200',
    chipActive: 'bg-slate-700 border-slate-700 text-white'
  }
};

/** Inclusive [from, to] YYYY-MM-DD bounds for a range (null = unbounded). */
export function rangeBounds(range: ExpenseRange, dayStart: number): { from: string; to: string } | null {
  const today = new Date(dayStart);
  if (range === 'TODAY') {
    const k = toDateKey(today);
    return { from: k, to: k };
  }
  if (range === 'WEEK') {
    // Monday-start business week
    const start = new Date(today);
    start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
    const end = new Date(start);
    end.setDate(end.getDate() + 6);
    return { from: toDateKey(start), to: toDateKey(end) };
  }
  if (range === 'MONTH') {
    const start = new Date(today.getFullYear(), today.getMonth(), 1);
    const end = new Date(today.getFullYear(), today.getMonth() + 1, 0);
    return { from: toDateKey(start), to: toDateKey(end) };
  }
  return null;
}

export const inBounds = (e: Pick<Expense, 'date'>, b: { from: string; to: string } | null) => !b || (e.date >= b.from && e.date <= b.to);

export const sumAmount = (rows: Array<Pick<Expense, 'amount'>>) => rows.reduce((s, e) => s + e.amount, 0);

export function matchesSearch(e: Expense, q: string): boolean {
  if (!q) return true;
  const needle = q.toLowerCase();
  const digits = needle.replace(/lkr|[,\s]/g, '');
  return (
    e.title.toLowerCase().includes(needle) ||
    e.category.toLowerCase().includes(needle) ||
    e.recordedBy.toLowerCase().includes(needle) ||
    e.date.includes(needle) ||
    (/^\d+$/.test(digits) && String(Math.round(e.amount)).includes(digits))
  );
}

/** Long label for a YYYY-MM-DD key, e.g. "Mon, 01 Dec 2026". */
export function dateKeyLabel(key: string): string {
  const [y, m, d] = key.split('-').map(Number);
  if (!y || !m || !d) return key;
  return new Date(y, m - 1, d).toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' });
}
