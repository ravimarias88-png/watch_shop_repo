'use client';
// Period / custom range / sale mode / counter filter bar + export toolbar.
import React from 'react';
import { CalendarRange, FileDown, FileSpreadsheet, Printer } from 'lucide-react';
import { cn } from '@/lib/format';
import { Button, Card, Select, Spinner, inputClass } from '@/components/ui/primitives';
import type { ModeFilter, Period, ReportFilters } from './engine';

const PERIODS: Array<Exclude<Period, 'CUSTOM'>> = ['DAILY', 'WEEKLY', 'MONTHLY'];

export function ReportFilterBar({
  period,
  filters,
  counters,
  onPeriod,
  onChange,
  onPrint,
  onPdf,
  onCsv,
  pdfBusy
}: {
  period: Period;
  filters: ReportFilters;
  counters: string[];
  onPeriod: (p: Exclude<Period, 'CUSTOM'>) => void;
  onChange: (patch: Partial<ReportFilters>) => void;
  onPrint: () => void;
  onPdf: () => void;
  onCsv: () => void;
  pdfBusy: boolean;
}) {
  return (
    <Card className="p-4 space-y-3 no-print">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-slate-900">Profit &amp; Loss Financial Reports</h3>
          <p className="text-xs text-slate-500">Filter by Daily, Weekly or Monthly periods across all {counters.length} counters</p>
        </div>
        <div className="inline-flex bg-slate-100 p-1 rounded-xl border border-slate-200" role="group" aria-label="Report period">
          {PERIODS.map((p) => (
            <button
              key={p}
              type="button"
              aria-pressed={period === p}
              onClick={() => onPeriod(p)}
              className={cn('px-4 py-1.5 rounded-lg text-xs font-bold transition', period === p ? 'bg-amber-600 text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900')}
            >
              {p}
            </button>
          ))}
          {period === 'CUSTOM' && (
            <span className="px-3 py-1.5 rounded-lg text-xs font-bold bg-white text-amber-800 border border-amber-200 flex items-center gap-1">
              <CalendarRange className="w-3.5 h-3.5" /> CUSTOM
            </span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-[1fr_1fr_1fr_1.4fr_auto] gap-3 items-end">
        <label className="block text-xs">
          <span className="text-slate-600 font-semibold block mb-1">From</span>
          <input type="date" className={inputClass} value={filters.from} max={filters.to} onChange={(e) => e.target.value && onChange({ from: e.target.value })} />
        </label>
        <label className="block text-xs">
          <span className="text-slate-600 font-semibold block mb-1">To</span>
          <input type="date" className={inputClass} value={filters.to} min={filters.from} onChange={(e) => e.target.value && onChange({ to: e.target.value })} />
        </label>
        <label className="block text-xs">
          <span className="text-slate-600 font-semibold block mb-1">Sale Mode</span>
          <Select value={filters.mode} onChange={(e) => onChange({ mode: e.target.value as ModeFilter })}>
            <option value="ALL">All modes</option>
            <option value="WHOLESALE">Wholesale</option>
            <option value="RETAIL">Retail</option>
          </Select>
        </label>
        <label className="block text-xs">
          <span className="text-slate-600 font-semibold block mb-1">Cashier Counter</span>
          <Select value={filters.counter} onChange={(e) => onChange({ counter: e.target.value })}>
            <option value="ALL">All counters</option>
            {counters.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </Select>
        </label>
        <div className="col-span-2 md:col-span-4 xl:col-span-1 flex flex-wrap gap-2 justify-end">
          <Button variant="secondary" icon={Printer} onClick={onPrint}>
            Print Report
          </Button>
          <Button variant="soft" onClick={onPdf} disabled={pdfBusy} aria-busy={pdfBusy}>
            {pdfBusy ? <Spinner className="w-3.5 h-3.5" /> : <FileDown className="w-4 h-4" />} Download PDF
          </Button>
          <Button variant="primary" icon={FileSpreadsheet} onClick={onCsv}>
            Export CSV
          </Button>
        </div>
      </div>
    </Card>
  );
}
