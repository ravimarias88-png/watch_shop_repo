'use client';
// Global print modals: 80mm thermal tax invoice + warranty certificate,
// credit note slip, and watch-strap thermal barcode label.
import React from 'react';
import { Printer, ShieldCheck } from 'lucide-react';
import { useTenant } from '@/lib/data/TenantProvider';
import { useUI } from '@/lib/ui/UIProvider';
import { useToast } from '@/components/ui/Toast';
import { Modal } from '@/components/ui/primitives';
import { BarcodeSvg } from '@/components/ui/BarcodeSvg';
import { formatDateTime, formatNumber } from '@/lib/format';
import { PAYMENT_LABELS } from '@/lib/types';

const printNow = (label: string, toast: (m: string, k?: 'success' | 'info') => void) => {
  toast(`Sending to ${label}…`, 'info');
  setTimeout(() => window.print(), 80);
};

export function ReceiptModal() {
  const { receiptInvoice: inv, openReceipt } = useUI();
  const { data } = useTenant();
  const { toast } = useToast();
  if (!inv) return null;
  const s = data.settings;
  const lineTotal = (q: number, u: number, d: number) => q * u - d;
  const maxWarranty = Math.max(0, ...inv.items.map((i) => i.warrantyMonths || 0));

  return (
    <Modal open onClose={() => openReceipt(null)} size="sm" title="80mm Thermal Invoice" subtitle={`${inv.invoiceNo} • ${inv.status}`} printable>
      <div className="print-area receipt-80mm font-mono text-xs text-slate-800 space-y-3">
        <div className="text-center space-y-0.5">
          <h3 className="text-base font-black tracking-wider uppercase">{s.shopName}</h3>
          <p>{s.address}</p>
          <p>
            Tel: {s.contactNumber} ({s.ownerName})
          </p>
          <p className="font-bold pt-1 text-amber-800">{inv.mode} TAX INVOICE</p>
        </div>

        <div className="border-y border-dashed border-slate-300 py-2 space-y-0.5 text-[11px]">
          <p>Invoice No: {inv.invoiceNo}</p>
          <p>Date: {formatDateTime(inv.createdAt || inv.date)}</p>
          <p>Terminal: {inv.counterId}</p>
          {inv.cashierName && <p>Cashier: {inv.cashierName}</p>}
          <p>Customer: {inv.partyName}</p>
          {inv.phone && inv.phone !== 'N/A' && <p>Mobile: {inv.phone}</p>}
        </div>

        <div className="space-y-1.5">
          {inv.items.map((it, idx) => (
            <div key={idx} className="flex justify-between gap-2">
              <div className="min-w-0">
                <p className="font-bold leading-snug">{it.name}</p>
                <p className="text-[11px] text-slate-600">
                  {it.sku} • {it.qty} × {formatNumber(it.unitPrice)}
                  {it.discount > 0 ? ` (-${formatNumber(it.discount)})` : ''}
                </p>
              </div>
              <span className="font-bold shrink-0">{formatNumber(lineTotal(it.qty, it.unitPrice, it.discount))}</span>
            </div>
          ))}
        </div>

        <div className="border-t border-dashed border-slate-300 pt-2 space-y-1">
          <div className="flex justify-between">
            <span>Items:</span>
            <span>{inv.items.reduce((s2, i) => s2 + i.qty, 0)} pcs</span>
          </div>
          {inv.cartDiscount > 0 && (
            <div className="flex justify-between">
              <span>Bill Discount:</span>
              <span>-{formatNumber(inv.cartDiscount)}</span>
            </div>
          )}
          <div className="flex justify-between text-sm font-black">
            <span>NET TOTAL (LKR):</span>
            <span>{formatNumber(inv.grandTotal)}</span>
          </div>
          <p className="text-[11px]">Payment Method: {PAYMENT_LABELS[inv.paymentMethod]}</p>
        </div>

        <div className="bg-amber-50 p-2.5 rounded-lg text-[10px] text-center border border-amber-200">
          <p className="font-bold text-amber-900 flex items-center justify-center gap-1">
            <ShieldCheck className="w-3 h-3 no-print" /> OFFICIAL WATCH WARRANTY CERTIFICATE
          </p>
          {maxWarranty > 0 && (
            <p className="font-bold text-slate-800 mt-0.5">
              {inv.items
                .filter((i) => i.warrantyMonths)
                .map((i) => `${i.sku}: ${i.warrantyMonths}M`)
                .join(' • ')}
            </p>
          )}
          <p className="text-slate-700 mt-0.5 leading-relaxed">{s.warrantyFooter}</p>
        </div>
        <p className="text-center text-[10px] text-slate-500">Thank you for shopping at {s.shopName}!</p>
      </div>

      <button
        onClick={() => printNow('80mm Thermal Receipt Printer', toast)}
        className="no-print mt-4 w-full py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs flex items-center justify-center gap-2"
      >
        <Printer className="w-4 h-4" /> Print Receipt Now
      </button>
    </Modal>
  );
}

export function CreditNoteModal() {
  const { creditNote: cn, openCreditNote } = useUI();
  const { data } = useTenant();
  const { toast } = useToast();
  if (!cn) return null;
  const s = data.settings;
  return (
    <Modal open onClose={() => openCreditNote(null)} size="sm" title="Credit Note Issued" subtitle={cn.creditNoteNo} printable>
      <div className="print-area receipt-80mm font-mono text-xs text-slate-800 space-y-3">
        <div className="text-center space-y-0.5">
          <h3 className="text-base font-black tracking-wider uppercase">{s.shopName}</h3>
          <p>{s.address}</p>
          <p className="font-bold pt-1 text-rose-700">CREDIT NOTE</p>
        </div>
        <div className="border-y border-dashed border-slate-300 py-2 space-y-0.5 text-[11px]">
          <p>Credit Note: {cn.creditNoteNo}</p>
          <p>Against Invoice: {cn.originalInvoiceNo}</p>
          <p>Date: {formatDateTime(cn.createdAt)}</p>
          <p>Party: {cn.partyName}</p>
          <p>Processed By: {cn.processedBy}</p>
        </div>
        <div className="space-y-1.5">
          {cn.items.map((it) => (
            <div key={it.productId} className="flex justify-between gap-2">
              <div>
                <p className="font-bold">{it.name || it.sku}</p>
                <p className="text-[11px] text-slate-600">
                  {it.qty} × {formatNumber(it.refundUnitPrice)}
                </p>
              </div>
              <span className="font-bold">{formatNumber(it.qty * it.refundUnitPrice)}</span>
            </div>
          ))}
        </div>
        <div className="border-t border-dashed border-slate-300 pt-2">
          <div className="flex justify-between text-sm font-black">
            <span>CREDIT TOTAL (LKR):</span>
            <span>{formatNumber(cn.totalCreditNote)}</span>
          </div>
          <p className="text-[11px] mt-1">Stock: {cn.restockInventory ? 'Restored to sellable inventory' : 'Routed to defective / repair quarantine'}</p>
        </div>
      </div>
      <button
        onClick={() => printNow('80mm Thermal Receipt Printer', toast)}
        className="no-print mt-4 w-full py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs flex items-center justify-center gap-2"
      >
        <Printer className="w-4 h-4" /> Print Credit Note
      </button>
    </Modal>
  );
}

export function BarcodeLabelModal() {
  const { barcodeWatch: w, openBarcode } = useUI();
  const { data } = useTenant();
  const { toast } = useToast();
  const [copies, setCopies] = React.useState(1);
  if (!w) return null;
  const shop = data.settings.shopName.toUpperCase();
  return (
    <Modal open onClose={() => openBarcode(null)} size="xs" title="Watch-Strap Barcode Tag" subtitle="Thermal label printer • 50 × 25 mm" printable>
      <div className="print-area label-sheet space-y-2">
        {Array.from({ length: copies }).map((_, i) => (
          <div key={i} className={`barcode-label bg-slate-50 border border-slate-300 text-slate-800 rounded-xl p-3.5 font-mono text-xs text-center ${i > 0 ? 'hidden print:block' : ''}`}>
            <p className="font-black text-[11px]">{shop} • PETTAH</p>
            <p className="text-[10px] truncate text-slate-600">
              {w.brand} {w.model}
            </p>
            <div className="my-2 flex justify-center">
              <BarcodeSvg value={w.barcode} height={38} width={1.6} className="max-w-full h-10" />
            </div>
            <p className="font-bold tracking-widest text-[11px]">{w.barcode}</p>
            <div className="flex justify-between text-[10px] font-bold mt-1.5 border-t border-slate-300 pt-1.5">
              <span>{w.sku}</span>
              <span>LKR {formatNumber(w.retailPrice)}</span>
            </div>
          </div>
        ))}
      </div>
      <div className="no-print mt-4 flex items-center gap-2">
        <label className="text-[11px] font-semibold text-slate-600 flex items-center gap-1.5">
          Copies
          <input
            type="number"
            min={1}
            max={50}
            value={copies}
            onChange={(e) => setCopies(Math.max(1, Math.min(50, Number(e.target.value) || 1)))}
            className="w-14 bg-slate-50 border border-slate-300 rounded-lg px-2 py-1 text-center text-xs font-bold"
          />
        </label>
        <button
          onClick={() => printNow(`thermal label printer (${copies} tag${copies > 1 ? 's' : ''})`, toast)}
          className="flex-1 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs flex items-center justify-center gap-2"
        >
          <Printer className="w-4 h-4" /> Print Thermal Label
        </button>
      </div>
    </Modal>
  );
}

