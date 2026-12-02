'use client';
// Full-bleed watch image card with bright frosted-white glass top badges
// (bg-white/92) and bottom info bar (bg-white/94) — used on Dashboard, POS
// and Inventory.
import React from 'react';
import { cn, formatLKR } from '@/lib/format';
import type { WatchItem } from '@/lib/types';
import { WatchImage } from './primitives';

export function GlassBadge({ tone = 'amber', children, className }: { tone?: 'amber' | 'emerald' | 'rose' | 'slate'; children: React.ReactNode; className?: string }) {
  const t = {
    amber: 'border-amber-200 text-amber-800 font-extrabold uppercase tracking-wider',
    emerald: 'border-emerald-200 text-emerald-700 font-bold',
    rose: 'border-rose-300 text-rose-700 font-bold',
    slate: 'border-slate-200 text-slate-700 font-bold'
  }[tone];
  return <span className={cn('px-2.5 py-1 rounded-full bg-white/92 backdrop-blur-md border text-[10px] shadow-xs', t, className)}>{children}</span>;
}

export function WatchCard({
  watch,
  topLeft,
  topRight,
  children,
  onClick,
  heightClass = 'h-64',
  as = 'div',
  className,
  title
}: {
  watch: WatchItem;
  topLeft?: React.ReactNode;
  topRight?: React.ReactNode;
  children: React.ReactNode;
  onClick?: () => void;
  heightClass?: string;
  as?: 'div' | 'button';
  className?: string;
  title?: string;
}) {
  const Comp = as as 'div';
  return (
    <Comp
      {...(as === 'button' ? { type: 'button' } : {})}
      onClick={onClick}
      title={title}
      className={cn(
        'relative w-full text-left rounded-2xl overflow-hidden border border-slate-200 shadow-sm flex flex-col justify-between p-3 group bg-amber-50',
        onClick && 'cursor-pointer hover:shadow-md hover:border-amber-400 transition',
        heightClass,
        className
      )}
    >
      <WatchImage
        src={watch.imageUrl}
        alt={`${watch.brand} ${watch.model}`}
        className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
      />
      <div className="relative z-10 w-full flex items-center justify-between gap-1">
        {topLeft ?? <GlassBadge>{watch.brand}</GlassBadge>}
        {topRight}
      </div>
      <div className="relative z-10 w-full bg-white/94 backdrop-blur-md border border-white rounded-xl p-2.5 shadow-sm text-slate-800">
        {children}
      </div>
    </Comp>
  );
}

export function DualPrice({ watch }: { watch: Pick<WatchItem, 'wholesalePrice' | 'retailPrice'> }) {
  return (
    <div className="mt-1.5 pt-1.5 border-t border-slate-200/80 flex items-baseline justify-between">
      <div>
        <span className="text-[9px] uppercase text-emerald-700 block font-bold">Wholesale</span>
        <span className="text-xs font-extrabold text-emerald-700">{formatLKR(watch.wholesalePrice)}</span>
      </div>
      <div className="text-right">
        <span className="text-[9px] uppercase text-amber-700 block font-bold">Retail</span>
        <span className="text-xs font-extrabold text-slate-800">{formatLKR(watch.retailPrice)}</span>
      </div>
    </div>
  );
}

