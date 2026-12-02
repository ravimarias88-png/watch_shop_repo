'use client';
// Optional AI Margin Guardrail banner + the mobile sticky totals bar.
import React from 'react';
import { ChevronUp, Printer, ShieldAlert, Sparkles, TriangleAlert } from 'lucide-react';
import type { GuardrailMessage } from '@/lib/ai/insights';
import type { CartTotals } from '@/lib/pricing';
import { Spinner } from '@/components/ui/primitives';
import { cn, formatLKR } from '@/lib/format';

export function MarginGuardrail({ message }: { message: GuardrailMessage }) {
  const tone = {
    info: { box: 'bg-amber-50 border-amber-200', icon: Sparkles, iconCls: 'text-amber-600', title: 'text-amber-900' },
    warn: { box: 'bg-amber-100 border-amber-400', icon: TriangleAlert, iconCls: 'text-amber-700', title: 'text-amber-900' },
    danger: { box: 'bg-rose-50 border-rose-300', icon: ShieldAlert, iconCls: 'text-rose-600', title: 'text-rose-800' }
  }[message.level];
  const Icon = tone.icon;
  return (
    <div role={message.level === 'info' ? 'status' : 'alert'} className={cn('border rounded-xl p-3 flex items-center gap-2.5 text-xs text-slate-800', tone.box)}>
      <Icon className={cn('w-4 h-4 shrink-0', tone.iconCls)} aria-hidden />
      <span>
        <strong className={tone.title}>AI Margin Guardrail:</strong> {message.text}
      </span>
    </div>
  );
}

export function MobileTotalsBar({
  totals,
  lineCount,
  submitting,
  disabled,
  onSubmit
}: {
  totals: CartTotals;
  lineCount: number;
  submitting: boolean;
  disabled: boolean;
  onSubmit: () => void;
}) {
  return (
    <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 shadow-[0_-4px_16px_rgba(15,23,42,0.06)] px-4 py-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))]">
      <div className="flex items-center gap-3 max-w-[1600px] mx-auto">
        <button
          type="button"
          onClick={() => document.getElementById('pos-checkout')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
          className="flex-1 min-w-0 text-left"
          aria-label="Jump to checkout panel"
        >
          <span className="text-[10px] font-bold uppercase text-slate-500 flex items-center gap-1">
            Net Payable • {totals.totalItems} pcs • {lineCount} line{lineCount === 1 ? '' : 's'} <ChevronUp className="w-3 h-3" aria-hidden />
          </span>
          <span className="block text-lg font-black text-emerald-700 truncate">{formatLKR(totals.grandTotal)}</span>
        </button>
        <button
          type="button"
          onClick={onSubmit}
          disabled={disabled || submitting}
          className="shrink-0 px-4 py-3 rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-40 text-white font-extrabold text-xs flex items-center gap-1.5 shadow-sm"
        >
          {submitting ? <Spinner className="border-white/40! border-t-white!" /> : <Printer className="w-4 h-4" aria-hidden />}
          Complete Sale
        </button>
      </div>
    </div>
  );
}
