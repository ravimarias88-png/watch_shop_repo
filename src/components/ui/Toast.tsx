'use client';
// Light-glass toast notifications.
import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Info, ShieldAlert, WifiOff, X } from 'lucide-react';

export type ToastKind = 'success' | 'error' | 'info' | 'warning';
interface Toast {
  id: number;
  kind: ToastKind;
  message: string;
  code?: string;
}

interface ToastContextValue {
  toast: (message: string, kind?: ToastKind) => void;
  /** Convenience: shows an Error/AppError as a red toast. */
  toastError: (err: unknown) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const dismiss = useCallback((id: number) => setToasts((t) => t.filter((x) => x.id !== id)), []);

  const push = useCallback(
    (message: string, kind: ToastKind = 'success', code?: string) => {
      const id = Date.now() + Math.random();
      setToasts((t) => [...t.slice(-3), { id, kind, message, code }]);
      setTimeout(() => dismiss(id), kind === 'error' ? 5500 : 3500);
    },
    [dismiss]
  );

  const value = useMemo<ToastContextValue>(
    () => ({
      toast: (m, k) => push(m, k),
      toastError: (err) => {
        const e = err as { message?: string; code?: string };
        push(e?.message || 'Something went wrong.', 'error', e?.code);
      }
    }),
    [push]
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="fixed bottom-5 right-5 z-[70] flex flex-col gap-2 items-end pointer-events-none no-print">
        {toasts.map((t) => {
          const Icon =
            t.kind === 'success'
              ? CheckCircle2
              : t.kind === 'info'
              ? Info
              : t.code === 'PERMISSION'
              ? ShieldAlert
              : t.code === 'NETWORK'
              ? WifiOff
              : AlertTriangle;
          const tone =
            t.kind === 'success'
              ? 'border-amber-300 [&_svg]:text-emerald-600'
              : t.kind === 'info'
              ? 'border-sky-200 [&_svg]:text-sky-600'
              : t.kind === 'warning'
              ? 'border-amber-300 [&_svg]:text-amber-600'
              : 'border-rose-300 [&_svg]:text-rose-600';
          return (
            <div
              key={t.id}
              role="status"
              className={`pointer-events-auto toast-in max-w-sm bg-white/95 backdrop-blur-md text-slate-800 border ${tone} px-4 py-3 rounded-xl shadow-lg flex items-start gap-2.5 text-xs font-semibold`}
            >
              <Icon className="w-4 h-4 shrink-0 mt-px" />
              <span className="flex-1 leading-relaxed">{t.message}</span>
              <button onClick={() => dismiss(t.id)} className="text-slate-400 hover:text-slate-700" aria-label="Dismiss">
                <X className="w-3.5 h-3.5 !text-slate-400" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside <ToastProvider>');
  return ctx;
}

