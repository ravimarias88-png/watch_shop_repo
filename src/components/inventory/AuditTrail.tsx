'use client';
// Stock adjustment audit trail (opening stock, quick adjusts, audited
// adjustments and supplier purchase stock-ins).
import React, { useMemo, useState } from 'react';
import { ChevronDown, Download, History } from 'lucide-react';
import { Badge, Button, Card, EmptyState, Select } from '@/components/ui/primitives';
import { useTenant } from '@/lib/data/TenantProvider';
import { cn, downloadCSV, formatDateTime, todayKey } from '@/lib/format';

const PAGE = 50;

export function AuditTrail({ initialSku = '' }: { initialSku?: string }) {
  const { lists } = useTenant();
  const [open, setOpen] = useState(false);
  const [sku, setSku] = useState(initialSku);
  const [limit, setLimit] = useState(PAGE);

  const skuOptions = useMemo(() => Array.from(new Set(lists.stockAdjustments.map((a) => a.sku))).sort(), [lists.stockAdjustments]);
  const rows = useMemo(() => (sku ? lists.stockAdjustments.filter((a) => a.sku === sku) : lists.stockAdjustments), [lists.stockAdjustments, sku]);
  const visible = rows.slice(0, limit);
  const netDelta = useMemo(() => rows.reduce((s, a) => s + a.delta, 0), [rows]);

  const exportCsv = () =>
    downloadCSV(
      `stock-audit-${sku || 'all'}-${todayKey()}.csv`,
      ['Date', 'SKU', 'Delta', 'Reason', 'Note', 'Performed By', 'Stock After'],
      rows.map((a) => [formatDateTime(a.createdAt), a.sku, a.delta, a.reason, a.note, a.performedBy, a.stockAfter])
    );

  return (
    <Card className="overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="w-full flex items-center justify-between gap-3 p-4 text-left hover:bg-slate-50 transition"
      >
        <div>
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <History className="w-4 h-4 text-amber-600" /> Stock Adjustment Audit Trail
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            {lists.stockAdjustments.length} recorded movements • opening stock, quick adjusts, audited adjustments &amp; supplier stock-ins
          </p>
        </div>
        <ChevronDown className={cn('w-4 h-4 text-slate-500 transition-transform', open && 'rotate-180')} />
      </button>

      {open && (
        <div className="border-t border-slate-100 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <label htmlFor="audit-sku" className="text-[11px] font-semibold text-slate-600">
                Filter by SKU
              </label>
              <div className="w-48">
                <Select
                  id="audit-sku"
                  value={sku}
                  onChange={(e) => {
                    setSku(e.target.value);
                    setLimit(PAGE);
                  }}
                  className="font-mono"
                >
                  <option value="">All SKUs</option>
                  {skuOptions.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </Select>
              </div>
              {sku && (
                <Badge tone={netDelta >= 0 ? 'emerald' : 'rose'}>
                  Net {netDelta >= 0 ? '+' : ''}
                  {netDelta} pcs
                </Badge>
              )}
            </div>
            <Button variant="secondary" size="sm" icon={Download} onClick={exportCsv} disabled={!rows.length}>
              Export CSV
            </Button>
          </div>

          {!rows.length ? (
            <EmptyState icon={History} title="No stock movements recorded yet" hint="Adjustments will appear here with the user who performed them." />
          ) : (
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 text-[10px] uppercase tracking-wide text-slate-500">
                  <tr>
                    <th scope="col" className="text-left font-bold px-3 py-2">Date</th>
                    <th scope="col" className="text-left font-bold px-3 py-2">SKU</th>
                    <th scope="col" className="text-right font-bold px-3 py-2">Delta</th>
                    <th scope="col" className="text-left font-bold px-3 py-2">Reason</th>
                    <th scope="col" className="text-left font-bold px-3 py-2">Note</th>
                    <th scope="col" className="text-left font-bold px-3 py-2">By</th>
                    <th scope="col" className="text-right font-bold px-3 py-2">Stock After</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {visible.map((a) => (
                    <tr key={a.id} className="hover:bg-amber-50/40">
                      <td className="px-3 py-2 whitespace-nowrap text-slate-600">{formatDateTime(a.createdAt)}</td>
                      <td className="px-3 py-2 whitespace-nowrap font-mono">
                        <button type="button" onClick={() => setSku(a.sku)} className="text-amber-800 hover:underline" title={`Show only ${a.sku}`}>
                          {a.sku}
                        </button>
                      </td>
                      <td className={cn('px-3 py-2 text-right font-extrabold whitespace-nowrap', a.delta > 0 ? 'text-emerald-700' : 'text-rose-600')}>
                        {a.delta > 0 ? `+${a.delta}` : a.delta}
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap text-slate-800 font-semibold">{a.reason}</td>
                      <td className="px-3 py-2 text-slate-600 min-w-[180px]">{a.note}</td>
                      <td className="px-3 py-2 whitespace-nowrap text-slate-600">{a.performedBy}</td>
                      <td className="px-3 py-2 text-right font-bold text-slate-900">{a.stockAfter}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {rows.length > limit && (
            <div className="text-center">
              <Button variant="ghost" size="sm" onClick={() => setLimit((l) => l + PAGE)}>
                Show more ({rows.length - limit} remaining)
              </Button>
            </div>
          )}
        </div>
      )}
    </Card>
  );
}
