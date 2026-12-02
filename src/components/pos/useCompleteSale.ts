'use client';
// Builds a validated CheckoutInput from the active held bill and commits it
// through ops.checkout. Shared by the checkout panel, the mobile totals bar
// and the F9 keyboard shortcut.
import { useCallback, useRef, useState } from 'react';
import { useTenant } from '@/lib/data/TenantProvider';
import { useUI } from '@/lib/ui/UIProvider';
import { usePos } from '@/lib/pos/PosProvider';
import { useToast } from '@/components/ui/Toast';
import { unitPriceForLine, type CartTotals } from '@/lib/pricing';
import type { CheckoutInput } from '@/lib/schemas';
import { formatLKR } from '@/lib/format';

export function useCompleteSale(totals: CartTotals) {
  const { ops, data } = useTenant();
  const { activeCounter, openReceipt } = useUI();
  const { activeBill, clearBill } = usePos();
  const { toast, toastError } = useToast();
  const [submitting, setSubmitting] = useState(false);
  const busy = useRef(false);

  const submit = useCallback(async (): Promise<boolean> => {
    if (busy.current) return false;
    const bill = activeBill;
    if (!bill.lines.length) {
      toast('Cart is empty — scan a barcode or tap a watch card first.', 'warning');
      return false;
    }
    if (bill.mode === 'WHOLESALE' && !bill.debtorId) {
      toast('Select an island-wide wholesale dealer before completing a wholesale bill.', 'warning');
      return false;
    }
    const missing = bill.lines.find((l) => !data.watches[l.productId]);
    if (missing) {
      toast('A watch in this bill no longer exists in inventory — remove it to continue.', 'error');
      return false;
    }

    const lines: CheckoutInput['lines'] = bill.lines.map((l) => {
      const w = data.watches[l.productId];
      const unitPrice = unitPriceForLine(l, w, bill.mode);
      const discount = Math.min(Math.max(0, Number(l.itemDiscount) || 0), unitPrice * l.qty);
      return { productId: l.productId, qty: l.qty, unitPrice, discount };
    });

    const isWholesale = bill.mode === 'WHOLESALE';
    const input: CheckoutInput = {
      mode: bill.mode,
      counterId: activeCounter,
      lines,
      cartDiscount: Math.min(Math.max(0, Number(bill.cartDiscount) || 0), totals.subtotal),
      paymentMethod: bill.paymentMethod,
      debtorId: isWholesale ? bill.debtorId : null,
      customerName: isWholesale ? '' : (bill.customerName || '').trim().slice(0, 80),
      customerPhone: isWholesale ? '' : (bill.customerPhone || '').trim().slice(0, 20)
    };

    busy.current = true;
    setSubmitting(true);
    try {
      const invoice = await ops.checkout(input);
      clearBill();
      openReceipt(invoice);
      toast(`Invoice ${invoice.invoiceNo} completed — ${formatLKR(invoice.grandTotal)} (${activeCounter.split(' - ')[0]})`, 'success');
      return true;
    } catch (e) {
      toastError(e);
      return false;
    } finally {
      busy.current = false;
      setSubmitting(false);
    }
  }, [activeBill, activeCounter, clearBill, data.watches, openReceipt, ops, toast, toastError, totals.subtotal]);

  return { submit, submitting };
}
