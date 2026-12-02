'use client';
// Barcode scanner / catalog search bar with category chips and shortcut hints.
import React from 'react';
import { Barcode, ScanLine, Search, X } from 'lucide-react';
import type { WatchCategory } from '@/lib/types';
import { WATCH_CATEGORIES } from '@/lib/types';
import { cn } from '@/lib/format';

export type CategoryFilter = 'ALL' | WatchCategory;

export function ScannerBar({
  inputRef,
  query,
  onQueryChange,
  onSubmit,
  onSimulate,
  category,
  onCategoryChange,
  categoryCounts
}: {
  inputRef: React.RefObject<HTMLInputElement | null>;
  query: string;
  onQueryChange: (v: string) => void;
  onSubmit: (v: string) => void;
  onSimulate: () => void;
  category: CategoryFilter;
  onCategoryChange: (c: CategoryFilter) => void;
  categoryCounts: Record<CategoryFilter, number>;
}) {
  const chips: CategoryFilter[] = ['ALL', ...WATCH_CATEGORIES];
  return (
    <div className="space-y-2.5">
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit(query);
        }}
        role="search"
      >
        <div className="relative flex-1">
          <Barcode className="w-5 h-5 text-amber-600 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden />
          <label htmlFor="pos-scanner" className="sr-only">
            Scan barcode or search catalogue
          </label>
          <input
            id="pos-scanner"
            ref={inputRef}
            type="text"
            inputMode="search"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape' && query) {
                e.preventDefault();
                onQueryChange('');
              }
            }}
            placeholder="Scan barcode (e.g. 8901101) & press Enter, or search brand / model / SKU…"
            className="w-full bg-white border border-slate-300 rounded-xl pl-11 pr-10 py-2.5 text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:border-amber-600 focus:ring-2 focus:ring-amber-100 shadow-2xs"
          />
          {query ? (
            <button
              type="button"
              onClick={() => {
                onQueryChange('');
                inputRef.current?.focus();
              }}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              aria-label="Clear search"
            >
              <X className="w-4 h-4" />
            </button>
          ) : (
            <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden />
          )}
        </div>
        <button
          type="button"
          onClick={onSimulate}
          className="px-3.5 py-2.5 rounded-xl bg-white hover:bg-amber-50 border border-slate-300 text-xs font-bold text-slate-800 shrink-0 shadow-2xs inline-flex items-center gap-1.5"
        >
          <ScanLine className="w-4 h-4 text-amber-600" aria-hidden />
          <span className="hidden sm:inline">Simulate Scan</span>
          <span className="sm:hidden">Scan</span>
        </button>
      </form>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by category">
          {chips.map((c) => (
            <button
              key={c}
              type="button"
              aria-pressed={category === c}
              onClick={() => onCategoryChange(c)}
              className={cn(
                'px-2.5 py-1 rounded-full border text-[10px] font-bold tracking-wide transition',
                category === c ? 'bg-amber-600 border-amber-600 text-white shadow-2xs' : 'bg-white border-slate-200 text-slate-600 hover:border-amber-300 hover:text-amber-800'
              )}
            >
              {c}
              <span className={cn('ml-1 font-semibold', category === c ? 'text-amber-100' : 'text-slate-400')}>{categoryCounts[c] ?? 0}</span>
            </button>
          ))}
        </div>
        <p className="hidden md:flex items-center gap-2 text-[10px] text-slate-500">
          <span>
            <kbd className="px-1.5 py-0.5 rounded border border-slate-300 bg-white font-mono text-[9px] text-slate-700">F2</kbd> Focus scanner
          </span>
          <span>
            <kbd className="px-1.5 py-0.5 rounded border border-slate-300 bg-white font-mono text-[9px] text-slate-700">F9</kbd> Complete sale
          </span>
          <span>
            <kbd className="px-1.5 py-0.5 rounded border border-slate-300 bg-white font-mono text-[9px] text-slate-700">Esc</kbd> Clear
          </span>
        </p>
      </div>
    </div>
  );
}
