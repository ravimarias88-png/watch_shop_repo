'use client';
// Recent credit notes with one-click slip reprint.
import React, { useState } from 'react';
import { FileText, Printer } from 'lucide-react';
import type { ReturnRecord } from '@/lib/types';
import { Badge, Card, EmptyState, SectionHeader } from '@/components/ui/primitives';
import { useUI } from '@/lib/ui/UIProvider';
import { formatDateTime, formatLKR } from '@/lib/format';

const PAGE = 8;

export function CreditNotesList({ returns, onOpenInvoice }: { returns: ReturnRecord[]; onOpenInvoice: (invoiceId: string) => void }) {
  const { openCreditNote } = useUI();
  const [limit, setLimit] = useState(PAGE);
  const visible = returns.slice(0, limit);
  const total = returns.reduce((s, r) => s + r.totalCreditNote, 0);

  return (
    <Card className="p-4 sm:p-5 space-y-4">
      <SectionHeader icon={FileText} title="Recent Credit Notes" subtitle={`${returns.length.toLocaleString()} issued • ${formatLKR(total)} total credited`} />
      {visible.length === 0 ? (
        <EmptyState icon={FileText} title="No credit notes issued yet" hint="Processed returns will appear here with a reprintable slip." />
      ) : (
        <ul className="grid grid-cols-1 md:grid-cols-2 gap-2.5" aria-label="Credit notes">
          {visible.map((r) => {
            const pcs = r.items.reduce((s, i) => s + i.qty, 0);
            return (
              <li key={r.id} className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono font-extrabold text-rose-600">{r.creditNoteNo}</span>
                    <Badge tone={r.restockInventory ? 'emerald' : 'rose'}>{r.restockInventory ? 'RESTOCKED' : 'QUARANTINED'}</Badge>
                  </div>
                  <p className="font-bold text-slate-900 mt-1 truncate" title={r.partyName}>
                    {r.partyName}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Against{' '}
                    <button type="button" onClick={() => onOpenInvoice(r.originalInvoiceId)} className="font-mono font-bold text-amber-700 hover:underline">
                      {r.originalInvoiceNo}
                    </button>{' '}
                    • {pcs} pcs • {formatDateTime(r.createdAt)} • by {r.processedBy}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-sm font-extrabold text-slate-900">{formatLKR(r.totalCreditNote)}</span>
                  <button
                    type="button"
                    onClick={() => openCreditNote(r)}
                    className="p-2 rounded-xl bg-white hover:bg-slate-100 border border-slate-200"
                    title="Reprint credit note slip"
                    aria-label={`Reprint credit note ${r.creditNoteNo}`}
                  >
                    <Printer className="w-4 h-4 text-amber-600" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {returns.length > limit && (
        <div className="text-center">
          <button
            type="button"
            onClick={() => setLimit((l) => l + PAGE * 2)}
            className="px-4 py-2 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-xs font-bold text-slate-700 shadow-2xs"
          >
            Show more ({returns.length - limit} remaining)
          </button>
        </div>
      )}
    </Card>
  );
}
