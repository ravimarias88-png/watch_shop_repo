'use client';
// Reports & P&L module — filter bar, 8 report tabs, print / PDF / CSV export.
import React, { useCallback, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Boxes,
  CreditCard,
  Gauge,
  PieChart,
  Receipt,
  RotateCcw,
  Scale,
  TrendingUp,
  Users
} from 'lucide-react';
import { useTenant } from '@/lib/data/TenantProvider';
import { useToast } from '@/components/ui/Toast';
import { Card, StatCard } from '@/components/ui/primitives';
import { cn, formatDateTime } from '@/lib/format';
import { REPORT_TABS, buildReports, presetRange, type Period, type ReportFilters, type ReportKey } from './engine';
import { exportViewCSV, exportViewPDF, formatKpi, type ExportMeta } from './exporters';
import { ReportFilterBar } from './ReportFilterBar';
import { ReportTableView } from './ReportTableView';
import { DailyBars, ShareBar } from './Charts';

const TAB_ICONS: Record<ReportKey, React.ComponentType<{ className?: string }>> = {
  pnl: Scale,
  fast: TrendingUp,
  stock: Boxes,
  counters: Users,
  payments: CreditCard,
  brands: PieChart,
  aging: Gauge,
  returns: RotateCcw
};

export function ReportsView() {
  const { data, lists, session } = useTenant();
  const { toast, toastError } = useToast();
  const [period, setPeriod] = useState<Period>('DAILY');
  const [filters, setFilters] = useState<ReportFilters>(() => ({ ...presetRange('DAILY'), mode: 'ALL', counter: 'ALL' }));
  const [tab, setTab] = useState<ReportKey>('pnl');
  const [pdfBusy, setPdfBusy] = useState(false);

  const counters = data.settings.counters;
  // If the selected counter was renamed/removed in settings, fall back to "All".
  const effectiveFilters = useMemo<ReportFilters>(
    () => (filters.counter !== 'ALL' && !counters.includes(filters.counter) ? { ...filters, counter: 'ALL' } : filters),
    [filters, counters]
  );

  const bundle = useMemo(
    () =>
      buildReports({
        invoices: lists.invoices,
        returns: lists.returns,
        expenses: lists.expenses,
        watches: lists.watches,
        debtors: lists.debtors,
        creditors: lists.creditors,
        permissions: lists.permissions,
        settings: data.settings,
        filters: effectiveFilters
      }),
    [lists, data.settings, effectiveFilters]
  );
  const view = bundle.views[tab];

  const meta = useMemo<ExportMeta>(
    () => ({
      shopName: data.settings.shopName || 'Capital Watch',
      address: data.settings.address,
      contactNumber: data.settings.contactNumber,
      generatedBy: session.profile.displayName,
      env: session.env
    }),
    [data.settings.shopName, data.settings.address, data.settings.contactNumber, session.profile.displayName, session.env]
  );

  const onPeriod = useCallback((p: Exclude<Period, 'CUSTOM'>) => {
    setPeriod(p);
    setFilters((f) => ({ ...f, ...presetRange(p) }));
  }, []);

  const onChange = useCallback((patch: Partial<ReportFilters>) => {
    if (patch.from || patch.to) setPeriod('CUSTOM');
    setFilters((f) => {
      const next = { ...f, ...patch };
      if (next.from > next.to) {
        if (patch.from) next.to = next.from;
        else next.from = next.to;
      }
      return next;
    });
  }, []);

  const onPrint = useCallback(() => window.print(), []);
  const onCsv = useCallback(() => {
    try {
      exportViewCSV(view, bundle, meta);
      toast(`${view.label} exported as CSV`);
    } catch (e) {
      toastError(e);
    }
  }, [view, bundle, meta, toast, toastError]);
  const onPdf = useCallback(async () => {
    setPdfBusy(true);
    try {
      await exportViewPDF(view, bundle, meta);
      toast(`${view.label} downloaded as PDF`);
    } catch (e) {
      toastError(e);
    } finally {
      setPdfBusy(false);
    }
  }, [view, bundle, meta, toast, toastError]);

  return (
    <div className="space-y-5">
      <ReportFilterBar
        period={period}
        filters={effectiveFilters}
        counters={counters}
        onPeriod={onPeriod}
        onChange={onChange}
        onPrint={onPrint}
        onPdf={onPdf}
        onCsv={onCsv}
        pdfBusy={pdfBusy}
      />

      {/* Report tabs */}
      <nav className="no-print -mx-1 overflow-x-auto" aria-label="Report views">
        <div className="flex gap-2 px-1 pb-1 min-w-max" role="tablist">
          {REPORT_TABS.map((t) => {
            const Icon = TAB_ICONS[t.key];
            const active = tab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(t.key)}
                className={cn(
                  'flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold transition whitespace-nowrap',
                  active ? 'bg-amber-50 border-amber-300 text-amber-900 shadow-2xs' : 'bg-white border-slate-200 text-slate-600 hover:text-slate-900 hover:border-slate-300'
                )}
              >
                <Icon className={cn('w-3.5 h-3.5', active ? 'text-amber-600' : 'text-slate-400')} />
                {t.short}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Printable report */}
      <div className="print-area space-y-4" role="tabpanel" aria-label={view.label}>
        {/* Print-only letterhead */}
        <div className="hidden print:block border-b-2 border-amber-500 pb-2 mb-2">
          <p className="text-lg font-black text-slate-900">{meta.shopName}</p>
          <p className="text-[10px] text-slate-500">
            {meta.address} • {meta.contactNumber}
          </p>
          <p className="text-[10px] text-slate-500">Generated {formatDateTime(Date.now())} by {meta.generatedBy} ({meta.env})</p>
        </div>

        <Card className="p-4 flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-amber-600" /> {view.label}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">{view.description}</p>
          </div>
          <div className="text-right text-[11px] text-slate-500">
            <p className="font-semibold text-slate-700">{bundle.filterLabel}</p>
            <p>
              {bundle.counts.invoices} bill(s) • {bundle.counts.returns} credit note(s) • {bundle.counts.expenses} expense(s)
            </p>
          </div>
        </Card>

        <div className={cn('grid grid-cols-1 sm:grid-cols-2 gap-4', view.kpis.length >= 5 ? 'lg:grid-cols-5' : 'lg:grid-cols-4')}>
          {view.kpis.map((k) => (
            <StatCard key={k.label} label={<span className="uppercase font-semibold">{k.label}</span>} value={formatKpi(k)} tone={k.tone} footer={k.hint ? <span className="text-slate-500">{k.hint}</span> : undefined} />
          ))}
        </div>

        {tab === 'pnl' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <DailyBars points={bundle.daily} className="lg:col-span-2" />
            <ShareBar title="Revenue Mix" slices={bundle.revenueMix} />
          </div>
        )}
        {tab === 'payments' && <ShareBar title="Payment Method Share" slices={bundle.paymentShares} />}
        {tab === 'aging' && view.kpis[1].value > 0 && (
          <div className="flex items-start gap-2 bg-rose-50 border border-rose-200 rounded-xl px-4 py-3 text-xs text-rose-800">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-px" />
            <span>Some dealers are overdue or near their credit limit — follow up from the Debtors ledger before issuing further credit bills.</span>
          </div>
        )}
        {(tab === 'counters' || tab === 'payments') && effectiveFilters.mode !== 'ALL' && (
          <p className="text-[11px] text-slate-500 flex items-center gap-1.5">
            <Receipt className="w-3.5 h-3.5" /> Showing {effectiveFilters.mode.toLowerCase()} bills only.
          </p>
        )}

        <div className="space-y-4">
          {view.tables.map((t) => (
            <ReportTableView key={t.title} table={t} />
          ))}
        </div>
      </div>
    </div>
  );
}
