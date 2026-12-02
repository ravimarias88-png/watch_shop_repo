'use client';
// Reusable light-theme UI primitives.
import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { cn } from '@/lib/format';
import { WATCH_FALLBACK_SVG } from '@/lib/seed';

// ---------------------------------------------------------------------------
// Modal — sunlit frosted backdrop (bg-white/75 backdrop-blur-md)
// ---------------------------------------------------------------------------
export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  size = 'md',
  className,
  hideClose,
  printable
}: {
  open: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  children: React.ReactNode;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '4xl';
  className?: string;
  hideClose?: boolean;
  printable?: boolean;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (!open) return null;
  const width = { xs: 'max-w-xs', sm: 'max-w-sm', md: 'max-w-md', lg: 'max-w-lg', xl: 'max-w-2xl', '4xl': 'max-w-4xl' }[size];
  return (
    <div
      className={cn('fixed inset-0 z-[60] bg-white/75 backdrop-blur-md flex items-start sm:items-center justify-center p-4 overflow-y-auto', printable && 'print-modal')}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        className={cn('modal-in bg-white text-slate-800 border border-amber-200 w-full rounded-2xl p-5 shadow-2xl my-8', width, className)}
      >
        {(title || !hideClose) && (
          <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3 mb-4 no-print">
            <div>
              {title && <h3 className="text-sm font-bold text-slate-900">{title}</h3>}
              {subtitle && <p className="text-[11px] text-slate-500 mt-0.5">{subtitle}</p>}
            </div>
            {!hideClose && (
              <button type="button" onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500" aria-label="Close">
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        )}
        {children}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Card & section headers
// ---------------------------------------------------------------------------
export function Card({ className, children, ...rest }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn('bg-white/92 backdrop-blur-sm border border-slate-200/90 rounded-2xl shadow-sm', className)} {...rest}>
      {children}
    </div>
  );
}

export function SectionHeader({
  title,
  subtitle,
  icon: Icon,
  actions,
  className
}: {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  icon?: React.ComponentType<{ className?: string }>;
  actions?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex flex-wrap items-center justify-between gap-3', className)}>
      <div>
        <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
          {Icon && <Icon className="w-4 h-4 text-amber-600" />}
          {title}
        </h3>
        {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Form controls
// ---------------------------------------------------------------------------
export const inputClass =
  'w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-amber-500 focus:bg-white transition disabled:opacity-60';

export function Field({
  label,
  hint,
  error,
  children,
  className
}: {
  label: React.ReactNode;
  hint?: React.ReactNode;
  error?: string | null;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className={cn('block text-xs', className)}>
      <span className="text-slate-600 font-semibold block mb-1">{label}</span>
      {children}
      {hint && !error && <span className="text-[10px] text-slate-400 mt-1 block">{hint}</span>}
      {error && <span className="text-[10px] text-rose-600 font-semibold mt-1 block">{error}</span>}
    </label>
  );
}

export function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={cn(inputClass, props.className)} />;
}

export function Select(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={cn(inputClass, props.className)} />;
}

export function Textarea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={cn(inputClass, 'min-h-[80px]', props.className)} />;
}

type BtnVariant = 'primary' | 'secondary' | 'success' | 'danger' | 'ghost' | 'soft';
export function Button({
  variant = 'primary',
  size = 'md',
  className,
  icon: Icon,
  children,
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: BtnVariant;
  size?: 'sm' | 'md' | 'lg';
  icon?: React.ComponentType<{ className?: string }>;
}) {
  const v: Record<BtnVariant, string> = {
    primary: 'bg-amber-600 hover:bg-amber-700 text-white shadow-2xs',
    secondary: 'bg-white hover:bg-slate-50 border border-slate-300 text-slate-800 shadow-2xs',
    success: 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-2xs',
    danger: 'bg-white hover:bg-rose-50 border border-rose-200 text-rose-700',
    ghost: 'text-slate-600 hover:bg-slate-100',
    soft: 'bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-900'
  };
  const s = { sm: 'px-2.5 py-1.5 text-[11px] rounded-lg', md: 'px-4 py-2 text-xs rounded-xl', lg: 'px-5 py-3 text-sm rounded-xl' }[size];
  return (
    <button
      {...rest}
      className={cn('inline-flex items-center justify-center gap-1.5 font-bold transition disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer', v[variant], s, className)}
    >
      {Icon && <Icon className={size === 'sm' ? 'w-3 h-3' : 'w-4 h-4'} />}
      {children}
    </button>
  );
}

export function Toggle({ checked, onChange, disabled, label }: { checked: boolean; onChange: (v: boolean) => void; disabled?: boolean; label?: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition disabled:opacity-40',
        checked ? 'bg-amber-500 border-amber-500' : 'bg-slate-200 border-slate-300'
      )}
    >
      <span className={cn('inline-block h-4 w-4 rounded-full bg-white shadow transition', checked ? 'translate-x-4' : 'translate-x-0.5')} />
    </button>
  );
}

// ---------------------------------------------------------------------------
// Badges, stat cards, empty states, segmented control
// ---------------------------------------------------------------------------
type Tone = 'amber' | 'emerald' | 'rose' | 'slate' | 'sky';
const toneClass: Record<Tone, string> = {
  amber: 'bg-amber-50 text-amber-800 border-amber-200',
  emerald: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  rose: 'bg-rose-50 text-rose-700 border-rose-200',
  slate: 'bg-slate-100 text-slate-700 border-slate-200',
  sky: 'bg-sky-50 text-sky-800 border-sky-200'
};
export function Badge({ tone = 'slate', className, children }: { tone?: Tone; className?: string; children: React.ReactNode }) {
  return <span className={cn('inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-bold', toneClass[tone], className)}>{children}</span>;
}

export function StatCard({
  label,
  value,
  icon: Icon,
  tone = 'slate',
  footer,
  className
}: {
  label: React.ReactNode;
  value: React.ReactNode;
  icon?: React.ComponentType<{ className?: string }>;
  tone?: 'slate' | 'emerald' | 'amber' | 'rose';
  footer?: React.ReactNode;
  className?: string;
}) {
  const valueTone = { slate: 'text-slate-900', emerald: 'text-emerald-700', amber: 'text-amber-700', rose: 'text-rose-600' }[tone];
  const iconTone = { slate: 'text-slate-500', emerald: 'text-emerald-600', amber: 'text-amber-600', rose: 'text-rose-600' }[tone];
  return (
    <Card className={cn('p-4', className)}>
      <div className="flex items-center justify-between text-xs font-medium text-slate-500">
        <span>{label}</span>
        {Icon && <Icon className={cn('w-4 h-4', iconTone)} />}
      </div>
      <p className={cn('text-xl font-extrabold mt-2', valueTone)}>{value}</p>
      {footer && <div className="mt-2 text-[11px]">{footer}</div>}
    </Card>
  );
}

export function EmptyState({ icon: Icon, title, hint, action }: { icon?: React.ComponentType<{ className?: string }>; title: string; hint?: string; action?: React.ReactNode }) {
  return (
    <div className="text-center py-10 px-4 border border-dashed border-slate-300 rounded-xl bg-slate-50">
      {Icon && <Icon className="w-6 h-6 text-slate-400 mx-auto mb-2" />}
      <p className="text-xs font-semibold text-slate-600">{title}</p>
      {hint && <p className="text-[11px] text-slate-500 mt-1">{hint}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  activeClass = 'bg-white text-slate-900 shadow-2xs',
  className
}: {
  options: Array<{ value: T; label: React.ReactNode }>;
  value: T;
  onChange: (v: T) => void;
  activeClass?: string;
  className?: string;
}) {
  return (
    <div className={cn('inline-flex flex-wrap items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200', className)}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          className={cn('px-3 py-1 rounded-lg text-[11px] font-bold transition', value === o.value ? activeClass : 'text-slate-600 hover:text-slate-900')}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function ProgressBar({ pct, className }: { pct: number; className?: string }) {
  const p = Math.max(0, Math.min(100, pct));
  return (
    <div className={cn('w-full h-2 bg-slate-100 rounded-full overflow-hidden', className)}>
      <div style={{ width: `${p}%` }} className={cn('h-full rounded-full transition-all', p > 80 ? 'bg-rose-500' : p > 60 ? 'bg-amber-500' : 'bg-emerald-500')} />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Watch image with SVG fallback
// ---------------------------------------------------------------------------
export function WatchImage({ src, alt, className }: { src?: string; alt: string; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src || WATCH_FALLBACK_SVG}
      alt={alt}
      loading="lazy"
      onError={(e) => {
        if (e.currentTarget.src !== WATCH_FALLBACK_SVG) e.currentTarget.src = WATCH_FALLBACK_SVG;
      }}
      className={className}
    />
  );
}

export function Spinner({ className }: { className?: string }) {
  return <span className={cn('inline-block w-4 h-4 border-2 border-amber-200 border-t-amber-600 rounded-full animate-spin', className)} />;
}

