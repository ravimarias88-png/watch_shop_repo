'use client';
// Renders a ReportTable (the same structure used by CSV / PDF exports).
import React, { useMemo } from 'react';
import { Inbox } from 'lucide-react';
import { cn } from '@/lib/format';
import { Card } from '@/components/ui/primitives';
import type { ReportTable, RowTone } from './engine';
import { cellKind, formatCell, isNumericKind } from './engine';

const toneRow: Record<RowTone, string> = {
  rose: 'bg-rose-50/60',
  amber: 'bg-amber-50/60',
  emerald: 'bg-emerald-50/60'
};

const STATUS_TONE: Array<[RegExp, string]> = [
  [/^(OUT OF STOCK|CRITICAL|DEAD|OVERDUE.*|LIMIT.*)$/, 'bg-rose-50 text-rose-700 border-rose-200'],
  [/^(LOW|SLOW|DUE TODAY|DUE IN.*)$/, 'bg-amber-50 text-amber-800 border-amber-200'],
  [/^(CURRENT|SCHEDULED)$/, 'bg-emerald-50 text-emerald-800 border-emerald-200'],
  [/^NO DUE DATE$/, 'bg-slate-100 text-slate-600 border-slate-200']
];

function statusClass(v: string): string | null {
  for (const [re, cls] of STATUS_TONE) if (re.test(v)) return cls;
  return null;
}

export function ReportTableView({ table }: { table: ReportTable }) {
  const numeric = useMemo(
    () =>
      table.columns.map((_, i) => {
        const sample = table.rows.find((r) => typeof r[i] === 'number')?.[i] ?? table.totals?.[i] ?? '';
        return isNumericKind(cellKind(table, i, sample));
      }),
    [table]
  );
  const barMax = useMemo(() => {
    if (table.barColumn == null) return 0;
    return table.rows.reduce((m, r) => {
      const v = r[table.barColumn!];
      return typeof v === 'number' ? Math.max(m, Math.abs(v)) : m;
    }, 0);
  }, [table]);
  const statusCol = table.columns.findIndex((c) => c === 'Status');

  return (
    <Card className="overflow-hidden break-inside-avoid">
      <div className="px-4 py-3 border-b border-slate-100 flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h4 className="text-sm font-bold text-slate-900">{table.title}</h4>
          {table.subtitle && <p className="text-[11px] text-slate-500 mt-0.5">{table.subtitle}</p>}
        </div>
        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">{table.rows.length} row{table.rows.length === 1 ? '' : 's'}</span>
      </div>
      {table.rows.length === 0 ? (
        <div className="p-4">
          <div className="text-center py-8 border border-dashed border-slate-300 rounded-xl bg-slate-50">
            <Inbox className="w-5 h-5 text-slate-400 mx-auto mb-1.5" />
            <p className="text-xs font-semibold text-slate-500">{table.emptyHint || 'No data for the selected filters.'}</p>
          </div>
        </div>
      ) : (
        <div className="overflow-x-auto max-h-[560px] print:max-h-none print:overflow-visible">
          <table className="w-full text-xs">
            <thead className="sticky top-0 z-[1] bg-slate-50 text-slate-500">
              <tr>
                {table.columns.map((c, i) => (
                  <th key={c + i} scope="col" className={cn('px-3 py-2 font-bold uppercase tracking-wide text-[10px] whitespace-nowrap border-b border-slate-200', numeric[i] ? 'text-right' : 'text-left')}>
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {table.rows.map((row, ri) => {
                const tone = table.rowTones?.[ri];
                return (
                  <tr key={ri} className={cn('hover:bg-amber-50/40 transition-colors', tone && toneRow[tone])}>
                    {row.map((v, ci) => {
                      const kind = cellKind(table, ci, v);
                      const text = formatCell(v, kind);
                      const isBar = ci === table.barColumn && typeof v === 'number' && barMax > 0;
                      const negative = typeof v === 'number' && v < 0 && kind === 'money';
                      const status = ci === statusCol && typeof v === 'string' ? statusClass(v) : null;
                      return (
                        <td
                          key={ci}
                          className={cn(
                            'px-3 py-2 whitespace-nowrap',
                            numeric[ci] ? 'text-right tabular-nums' : 'text-left',
                            ci === 0 && 'font-semibold text-slate-800',
                            /SKU|Credit Note|Invoice/.test(table.columns[ci]) && 'font-mono text-[11px]',
                            negative ? 'text-rose-600' : 'text-slate-700'
                          )}
                        >
                          {status ? (
                            <span className={cn('inline-flex px-2 py-0.5 rounded-full border text-[10px] font-bold', status)}>{text}</span>
                          ) : isBar ? (
                            <div className="flex items-center justify-end gap-2">
                              <div className="hidden sm:block w-20 h-1.5 bg-slate-100 rounded-full overflow-hidden" aria-hidden>
                                <div className="h-full bg-amber-500 rounded-full ml-auto" style={{ width: `${Math.max(2, (Math.abs(v as number) / barMax) * 100)}%` }} />
                              </div>
                              <span className="font-semibold text-slate-900">{text}</span>
                            </div>
                          ) : (
                            text
                          )}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
            {table.totals && (
              <tfoot className="bg-amber-50/70 border-t-2 border-amber-200">
                <tr>
                  {table.totals.map((v, ci) => (
                    <td key={ci} className={cn('px-3 py-2 font-extrabold text-slate-900 whitespace-nowrap', numeric[ci] ? 'text-right tabular-nums' : 'text-left')}>
                      {formatCell(v, cellKind(table, ci, v))}
                    </td>
                  ))}
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      )}
    </Card>
  );
}
