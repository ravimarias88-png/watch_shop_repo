'use client';
// Chronological double-entry party statement (Debtor or Creditor) with CSV
// export and print.
import React, { useMemo } from 'react';
import { Download, FileText, Printer } from 'lucide-react';
import { Badge, Button, EmptyState, Modal } from '@/components/ui/primitives';
import { useTenant } from '@/lib/data/TenantProvider';
import { cn, downloadCSV, formatDateTime, formatLKR, formatNumber, todayKey } from '@/lib/format';
import type { Creditor, Debtor, LedgerTransaction, LedgerTxType, PartyType } from '@/lib/types';

const METHOD_LABELS: Record<string, string> = { CASH: 'Cash', BANK_TRANSFER: 'Bank Transfer', CHEQUE: 'Cheque', CARD: 'Card', CREDIT: 'Credit' };

const TYPE_LABEL = (t: LedgerTxType, partyType: PartyType) =>
  ({
    INVOICE_CREDIT: 'Credit Invoice',
    CREDIT_NOTE: 'Credit Note',
    SETTLEMENT: partyType === 'DEBTOR' ? 'Payment Received' : 'Payment Made',
    SUPPLIER_BILL: 'Purchase Bill'
  })[t];

const TYPE_TONE: Record<LedgerTxType, 'amber' | 'sky' | 'emerald' | 'rose'> = {
  INVOICE_CREDIT: 'amber',
  CREDIT_NOTE: 'sky',
  SETTLEMENT: 'emerald',
  SUPPLIER_BILL: 'rose'
};

/** Debit/credit side for a ledger row from the shop's books perspective. */
function sides(tx: LedgerTransaction): { debit: number; credit: number } {
  if (tx.partyType === 'DEBTOR') {
    // Receivable: invoices debit (increase), credit notes & settlements credit (decrease)
    return tx.type === 'INVOICE_CREDIT' ? { debit: tx.amount, credit: 0 } : { debit: 0, credit: tx.amount };
  }
  // Payable: supplier bills credit (increase), settlements debit (decrease)
  return tx.type === 'SUPPLIER_BILL' ? { debit: 0, credit: tx.amount } : { debit: tx.amount, credit: 0 };
}

export function StatementModal({ partyType, party, onClose }: { partyType: PartyType; party: Debtor | Creditor; onClose: () => void }) {
  const { lists, data } = useTenant();
  const isDebtor = partyType === 'DEBTOR';
  const live = (isDebtor ? data.debtors[party.id] : data.creditors[party.id]) || party;

  const rows = useMemo(
    () => lists.ledger.filter((t) => t.partyId === party.id && t.partyType === partyType).sort((a, b) => a.createdAt - b.createdAt),
    [lists.ledger, party.id, partyType]
  );

  const { opening, totalDebit, totalCredit } = useMemo(() => {
    let d = 0;
    let c = 0;
    rows.forEach((r) => {
      const s = sides(r);
      d += s.debit;
      c += s.credit;
    });
    let open = 0;
    if (rows.length) {
      const first = rows[0];
      const s = sides(first);
      // Balance moves with debits for receivables and with credits for payables.
      const delta = isDebtor ? s.debit - s.credit : s.credit - s.debit;
      open = first.balanceAfter - delta;
    }
    return { opening: Math.round(open), totalDebit: d, totalCredit: c };
  }, [rows, isDebtor]);

  const exportCsv = () => {
    const out: Array<Array<string | number>> = [];
    if (opening !== 0) out.push(['', 'OPENING', '', 'Opening balance', '', '', '', opening]);
    rows.forEach((r) => {
      const s = sides(r);
      out.push([
        formatDateTime(r.createdAt),
        r.type,
        r.referenceNo,
        r.note,
        r.method ? METHOD_LABELS[r.method] || r.method : '',
        s.debit || '',
        s.credit || '',
        r.balanceAfter
      ]);
    });
    const slug = live.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    downloadCSV(`statement-${isDebtor ? 'debtor' : 'creditor'}-${slug}-${todayKey()}.csv`, ['Date', 'Type', 'Reference', 'Note', 'Method', 'Debit (LKR)', 'Credit (LKR)', 'Balance (LKR)'], out);
  };

  return (
    <Modal
      open
      onClose={onClose}
      printable
      size="4xl"
      title={`${isDebtor ? 'Dealer' : 'Supplier'} Statement — ${live.name}`}
      subtitle={isDebtor ? 'Debit = credit invoices • Credit = credit notes & payments received' : 'Credit = purchase bills • Debit = payments made'}
    >
      <div className="print-area text-xs space-y-4">
        {/* Print header */}
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-3">
          <div>
            <p className="text-sm font-black text-slate-900 uppercase tracking-wide">{data.settings.shopName || 'Capital Watch'}</p>
            <p className="text-[11px] text-slate-500">{data.settings.address}</p>
            <p className="text-[11px] text-slate-500">{data.settings.contactNumber}</p>
          </div>
          <div className="text-right">
            <p className="text-[10px] uppercase font-bold text-slate-500">{isDebtor ? 'Debtor Account Statement' : 'Creditor Account Statement'}</p>
            <p className="text-sm font-bold text-slate-900">{live.name}</p>
            <p className="text-[11px] text-slate-500">
              {live.contact} • {live.phone} • {live.city}
            </p>
            <p className="text-[11px] text-slate-500">Generated {formatDateTime(Date.now())}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <SummaryBox label="Opening Balance" value={formatLKR(opening)} />
          <SummaryBox label="Total Debits" value={formatLKR(totalDebit)} />
          <SummaryBox label="Total Credits" value={formatLKR(totalCredit)} />
          <SummaryBox label={isDebtor ? 'Outstanding Due' : 'Payable Balance'} value={formatLKR(live.balance)} strong tone={isDebtor ? 'amber' : 'rose'} />
        </div>

        {!rows.length ? (
          <EmptyState icon={FileText} title="No ledger transactions yet" hint={isDebtor ? 'Credit invoices, credit notes and payments will appear here.' : 'Purchase bills and supplier payments will appear here.'} />
        ) : (
          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-xs">
              <thead className="bg-slate-50 text-[10px] uppercase tracking-wide text-slate-500">
                <tr>
                  <th scope="col" className="text-left font-bold px-3 py-2">Date</th>
                  <th scope="col" className="text-left font-bold px-3 py-2">Type</th>
                  <th scope="col" className="text-left font-bold px-3 py-2">Reference</th>
                  <th scope="col" className="text-left font-bold px-3 py-2">Note</th>
                  <th scope="col" className="text-right font-bold px-3 py-2">Debit</th>
                  <th scope="col" className="text-right font-bold px-3 py-2">Credit</th>
                  <th scope="col" className="text-right font-bold px-3 py-2">Balance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {opening !== 0 && (
                  <tr className="bg-slate-50/60">
                    <td className="px-3 py-2 text-slate-500" colSpan={6}>
                      Opening balance brought forward
                    </td>
                    <td className="px-3 py-2 text-right font-bold text-slate-900 whitespace-nowrap">{formatNumber(opening)}</td>
                  </tr>
                )}
                {rows.map((r) => {
                  const s = sides(r);
                  return (
                    <tr key={r.id} className="hover:bg-amber-50/40">
                      <td className="px-3 py-2 whitespace-nowrap text-slate-600">{formatDateTime(r.createdAt)}</td>
                      <td className="px-3 py-2 whitespace-nowrap">
                        <Badge tone={TYPE_TONE[r.type]}>{TYPE_LABEL(r.type, partyType)}</Badge>
                      </td>
                      <td className="px-3 py-2 whitespace-nowrap font-mono text-slate-800">{r.referenceNo}</td>
                      <td className="px-3 py-2 text-slate-600 min-w-[180px]">
                        {r.note}
                        {r.method && <span className="text-slate-400"> • {METHOD_LABELS[r.method] || r.method}</span>}
                      </td>
                      <td className={cn('px-3 py-2 text-right whitespace-nowrap', s.debit ? 'font-bold text-slate-900' : 'text-slate-300')}>{s.debit ? formatNumber(s.debit) : '—'}</td>
                      <td className={cn('px-3 py-2 text-right whitespace-nowrap', s.credit ? 'font-bold text-slate-900' : 'text-slate-300')}>{s.credit ? formatNumber(s.credit) : '—'}</td>
                      <td className="px-3 py-2 text-right whitespace-nowrap font-extrabold text-slate-900">{formatNumber(r.balanceAfter)}</td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot className="bg-slate-50 border-t border-slate-200">
                <tr>
                  <td colSpan={4} className="px-3 py-2 text-right text-[10px] uppercase font-bold text-slate-500">
                    Totals ({rows.length} entries)
                  </td>
                  <td className="px-3 py-2 text-right font-extrabold text-slate-900 whitespace-nowrap">{formatNumber(totalDebit)}</td>
                  <td className="px-3 py-2 text-right font-extrabold text-slate-900 whitespace-nowrap">{formatNumber(totalCredit)}</td>
                  <td className={cn('px-3 py-2 text-right font-black whitespace-nowrap', isDebtor ? 'text-amber-700' : 'text-rose-600')}>{formatNumber(live.balance)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
        <p className="text-[10px] text-slate-400">All amounts in LKR. Running balance reflects the balance recorded after each transaction.</p>
      </div>

      <div className="no-print flex flex-col-reverse sm:flex-row sm:justify-end gap-2 mt-4 pt-3 border-t border-slate-100">
        <Button variant="secondary" onClick={onClose}>
          Close
        </Button>
        <Button variant="secondary" icon={Download} onClick={exportCsv} disabled={!rows.length}>
          Export CSV
        </Button>
        <Button icon={Printer} onClick={() => window.print()}>
          Print Statement
        </Button>
      </div>
    </Modal>
  );
}

function SummaryBox({ label, value, strong, tone }: { label: string; value: string; strong?: boolean; tone?: 'amber' | 'rose' }) {
  return (
    <div className={cn('rounded-xl border px-3 py-2', strong ? (tone === 'rose' ? 'bg-rose-50 border-rose-200' : 'bg-amber-50 border-amber-200') : 'bg-slate-50 border-slate-200')}>
      <span className="block text-[9px] uppercase font-bold text-slate-500">{label}</span>
      <span className={cn('text-sm font-extrabold', strong ? (tone === 'rose' ? 'text-rose-600' : 'text-amber-700') : 'text-slate-900')}>{value}</span>
    </div>
  );
}
