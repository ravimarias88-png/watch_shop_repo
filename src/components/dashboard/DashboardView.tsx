'use client';
// ============================================================================
// Live Dashboard & Owner Mobile Command view. All figures are derived from the
// real-time tenant listeners — no polling, no reloads.
// ============================================================================
import React, { useMemo } from 'react';
import { Radio } from 'lucide-react';
import { useTenant } from '@/lib/data/TenantProvider';
import { useUI } from '@/lib/ui/UIProvider';
import { dashboardInsight } from '@/lib/ai/insights';
import { formatLKR, formatLongDate, formatTime } from '@/lib/format';
import { useDashboardStats, type DashboardStats } from './useDashboardStats';
import { AiInsightBanner } from './AiInsightBanner';
import { KpiCards } from './KpiCards';
import { WeeklyChart } from './WeeklyChart';
import { CounterBreakdown, CounterSwipe } from './CounterBreakdown';
import { LowStockPanel } from './LowStockPanel';
import { FastMovingWatches } from './FastMovingWatches';

function LiveStrip({ stats, compact = false }: { stats: DashboardStats; compact?: boolean }) {
  const last = stats.lastInvoice;
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 font-bold">
        <span className="relative flex w-2 h-2" aria-hidden>
          <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75 animate-ping" />
          <span className="relative inline-flex rounded-full w-2 h-2 bg-emerald-500" />
        </span>
        Live sync • {formatLongDate(stats.dayStart)}
      </span>
      <span className="text-slate-500 font-medium flex items-center gap-1 min-w-0">
        <Radio className="w-3 h-3 text-amber-600 shrink-0" />
        {last ? (
          <span className="truncate">
            Last bill <span className="font-mono font-semibold text-slate-700">{last.invoiceNo}</span> •{' '}
            {formatLKR(last.grandTotal)} • {formatTime(last.createdAt).slice(0, 5)}
            {!compact && <> • {last.counterId}</>}
          </span>
        ) : (
          'No bills yet today'
        )}
      </span>
    </div>
  );
}

export function DashboardView() {
  const { data, lists, perms } = useTenant();
  const { mobileOwnerPreview, activeCounter } = useUI();
  const stats = useDashboardStats();
  const aiEnabled = data.settings.aiFeaturesEnabled;

  const insight = useMemo(
    () => (aiEnabled ? dashboardInsight(lists.watches, lists.invoices, lists.returns) : null),
    // stats.dayStart: refresh "today" scoping after midnight
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [aiEnabled, lists.watches, lists.invoices, lists.returns, stats.dayStart]
  );

  const canPos = !!perms.modules.pos;
  const canInventory = !!perms.modules.inventory;
  const canDebtors = !!perms.modules.debtors;
  const canCreditors = !!perms.modules.creditors;
  const mixScope = stats.bills > 0 ? 'today' : 'history';

  // ---------------------------------------------------------------------------
  // Rasheed's Owner Mobile View (phone frame)
  // ---------------------------------------------------------------------------
  if (mobileOwnerPreview) {
    return (
      <div className="max-w-sm mx-auto bg-white border-[6px] border-amber-200 rounded-[2.5rem] p-4 shadow-2xl space-y-4">
        <div className="text-center pb-3 border-b border-slate-200">
          <div className="w-16 h-1.5 bg-amber-300 rounded-full mx-auto mb-2.5" aria-hidden />
          <p className="text-xs font-extrabold text-amber-700 uppercase">{data.settings.shopName} • Mobile</p>
          <p className="text-[11px] text-slate-600 font-medium">
            Owner: {data.settings.ownerName}
            {data.settings.contactNumber && <> ({data.settings.contactNumber})</>}
          </p>
        </div>
        <LiveStrip stats={stats} compact />
        {insight && <AiInsightBanner insight={insight} mixScope={mixScope} canOpenInventory={canInventory} compact />}
        <KpiCards stats={stats} canDebtors={canDebtors} canCreditors={canCreditors} mobile />
        <CounterSwipe counters={stats.counters} />
        <LowStockPanel items={stats.lowStock} canOpenInventory={canInventory} compact />
        <FastMovingWatches movers={stats.fastMovers} canPos={canPos} mobile />
        <div className="w-24 h-1 bg-slate-300 rounded-full mx-auto" aria-hidden />
      </div>
    );
  }

  // ---------------------------------------------------------------------------
  // Desktop / responsive workspace view
  // ---------------------------------------------------------------------------
  return (
    <div className="space-y-6">
      <LiveStrip stats={stats} />
      {insight && <AiInsightBanner insight={insight} mixScope={mixScope} canOpenInventory={canInventory} />}
      <KpiCards stats={stats} canDebtors={canDebtors} canCreditors={canCreditors} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <WeeklyChart stats={stats} className="lg:col-span-7" />
        <div className="lg:col-span-5 space-y-4">
          <CounterBreakdown counters={stats.counters} activeCounter={activeCounter} />
          <LowStockPanel items={stats.lowStock} canOpenInventory={canInventory} />
        </div>
      </div>

      <FastMovingWatches movers={stats.fastMovers} canPos={canPos} />
    </div>
  );
}
