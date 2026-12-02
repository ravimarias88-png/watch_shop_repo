'use client';
// Small shared pieces for the admin module.
import React, { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { useToast } from '@/components/ui/Toast';
import { cn } from '@/lib/format';

export function CopyButton({ value, label = 'Copy', className }: { value: string; label?: string; className?: string }) {
  const { toast, toastError } = useToast();
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(value);
      else {
        const ta = document.createElement('textarea');
        ta.value = value;
        ta.setAttribute('readonly', '');
        ta.style.position = 'absolute';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
      }
      setCopied(true);
      toast('Copied to clipboard');
      setTimeout(() => setCopied(false), 1800);
    } catch (e) {
      toastError(e);
    }
  };
  return (
    <button
      type="button"
      onClick={copy}
      aria-label={`${label}: ${value}`}
      className={cn(
        'inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-bold transition',
        copied ? 'bg-emerald-50 border-emerald-200 text-emerald-800' : 'bg-white border-slate-300 text-slate-700 hover:bg-amber-50 hover:border-amber-300',
        className
      )}
    >
      {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
      {copied ? 'Copied' : label}
    </button>
  );
}

/** Accessible checkbox styled for the permission matrix. */
export function MatrixCheckbox({
  checked,
  onChange,
  disabled,
  label,
  description
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
  label: string;
  description?: string;
}) {
  return (
    <label
      className={cn(
        'flex items-start gap-2.5 px-3 py-2 rounded-xl border text-xs transition select-none',
        disabled ? 'cursor-not-allowed opacity-70' : 'cursor-pointer',
        checked ? 'bg-amber-50/70 border-amber-200 text-slate-900' : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
      )}
    >
      <input
        type="checkbox"
        className="mt-0.5 h-3.5 w-3.5 accent-amber-600 shrink-0"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span className="min-w-0">
        <span className="font-semibold block">{label}</span>
        {description && <span className="text-[10px] text-slate-500 block">{description}</span>}
      </span>
    </label>
  );
}
