'use client';
// Left 50%: animated mechanical watch medallion, floating light-glass metric
// pills, auto-rotating SaaS value-proposition slides and buyer CTA.
import React, { useEffect, useState } from 'react';
import { Award, Barcode, CheckCircle2, ChevronRight, Printer, Sparkles, Tag, Watch, Zap } from 'lucide-react';
import { WatchImage } from '@/components/ui/primitives';

export const LOGIN_SHOWCASE_SLIDES = [
  {
    id: 'pos',
    badge: 'DUAL-TIER POS ENGINE',
    title: 'Dual Wholesale & Retail POS',
    description:
      'Switch between Island-Wide Dealer pricing (e.g., LKR 3,500) and Walk-In Retail pricing (e.g., LKR 7,500) across 3 Cashier Counters in 1 click.',
    metric: '3 Counters Synced Live',
    highlight: 'Zero Price Confusion'
  },
  {
    id: 'ledgers',
    badge: 'CREDIT & RMA CONTROL',
    title: 'Debtors, Creditors & Returns Control',
    description:
      'Track island-wide dealer credit limits, partial settlements, importer payables, and wholesale credit notes with zero revenue leakage.',
    metric: '100% Ledger Accuracy',
    highlight: 'Instant Credit Notes'
  },
  {
    id: 'mobile-ai',
    badge: 'OWNER COMMAND + AI',
    title: 'Owner Mobile Command & Toggleable AI',
    description:
      'Monitor live counter sales from anywhere on your phone with toggleable AI restock alerts, margin guardrails, and daily P&L insights.',
    metric: 'Real-Time Mobile View',
    highlight: '1-Click AI Toggle'
  }
];

function Medallion() {
  return (
    <div className="relative w-64 h-64 sm:w-80 sm:h-80 flex items-center justify-center">
      <svg viewBox="0 0 400 400" className="absolute inset-0 w-full h-full pointer-events-none" aria-hidden>
        <defs>
          <linearGradient id="sunlitGoldBezel" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FDE68A" />
            <stop offset="50%" stopColor="#D97706" />
            <stop offset="100%" stopColor="#F59E0B" />
          </linearGradient>
        </defs>
        <circle cx="200" cy="200" r="190" fill="none" stroke="url(#sunlitGoldBezel)" strokeWidth="2" strokeDasharray="6 6" className="animate-gold-ring" />
        <g className="animate-gear-cw">
          <circle cx="200" cy="200" r="174" fill="none" stroke="#D97706" strokeOpacity="0.45" strokeWidth="2" strokeDasharray="14 8 3 8" />
          {Array.from({ length: 24 }).map((_, idx) => (
            <line
              key={idx}
              x1="200"
              y1="20"
              x2="200"
              y2={idx % 2 === 0 ? '32' : '27'}
              stroke="#D97706"
              strokeOpacity={idx % 2 === 0 ? '0.85' : '0.4'}
              strokeWidth={idx % 2 === 0 ? '2.5' : '1.5'}
              transform={`rotate(${(idx * 360) / 24} 200 200)`}
            />
          ))}
        </g>
        <g className="animate-gear-ccw">
          <circle cx="200" cy="200" r="152" fill="none" stroke="#64748B" strokeOpacity="0.35" strokeWidth="1.5" strokeDasharray="4 10" />
        </g>
        <g className="animate-second-hand">
          <line x1="200" y1="225" x2="200" y2="34" stroke="#E11D48" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="200" cy="200" r="6" fill="#D97706" />
          <circle cx="200" cy="200" r="2.5" fill="#FFFFFF" />
        </g>
      </svg>

      <div className="relative w-44 h-44 sm:w-56 sm:h-56 rounded-full overflow-hidden bg-white/85 backdrop-blur-md border-4 border-white shadow-xl shadow-amber-900/10">
        <WatchImage
          src="https://images.unsplash.com/photo-1524592094714-0f0654e20314?auto=format&fit=crop&w=800&q=85"
          alt="Luxury chronograph watch"
          className="w-full h-full object-cover scale-105"
        />
        <div className="absolute bottom-3 inset-x-0 text-center">
          <span className="px-3 py-0.5 rounded-full bg-white/92 backdrop-blur-md border border-amber-300 text-[10px] font-extrabold tracking-widest text-amber-800 uppercase shadow-xs">
            CALIBRE POS v2.6
          </span>
        </div>
      </div>

      <div className="hidden sm:flex items-center gap-2 bg-white/90 backdrop-blur-md border border-amber-200 px-3 py-2 rounded-xl shadow-lg shadow-amber-900/5 absolute -left-10 top-5 animate-float-card">
        <span className="relative flex w-2.5 h-2.5">
          <span className="absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75 animate-ping" />
          <span className="relative inline-flex rounded-full w-2.5 h-2.5 bg-emerald-500" />
        </span>
        <div className="text-[11px]">
          <p className="font-extrabold text-slate-800">3 Counters Live Sync</p>
          <p className="text-emerald-700 font-bold text-[10px]">Real-time RTDB listeners</p>
        </div>
      </div>
      <div className="hidden sm:flex items-center gap-2 bg-white/90 backdrop-blur-md border border-amber-200 px-3 py-2 rounded-xl shadow-lg shadow-amber-900/5 absolute -right-10 top-8 animate-float-card" style={{ animationDelay: '0.8s' }}>
        <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
        <div className="text-[11px]">
          <p className="font-extrabold text-slate-800">AI Restock &amp; Margin</p>
          <p className="text-amber-700 font-semibold text-[10px]">Smart Radar Active</p>
        </div>
      </div>
      <div className="hidden sm:flex items-center gap-2 bg-white/90 backdrop-blur-md border border-amber-200 px-3 py-2 rounded-xl shadow-lg shadow-amber-900/5 absolute -left-10 bottom-6 animate-float-card" style={{ animationDelay: '1.4s' }}>
        <Tag className="w-4 h-4 text-amber-600 shrink-0" />
        <div className="text-[11px]">
          <p className="font-extrabold text-slate-800">Wholesale LKR 3,500</p>
          <p className="text-emerald-700 font-bold text-[10px]">↔ Retail LKR 7,500</p>
        </div>
      </div>
      <div className="hidden sm:flex items-center gap-2 bg-white/90 backdrop-blur-md border border-emerald-200 px-3 py-2 rounded-xl shadow-lg shadow-amber-900/5 absolute -right-10 bottom-6 animate-float-card" style={{ animationDelay: '2s' }}>
        <Zap className="w-4 h-4 text-emerald-600 shrink-0" />
        <div className="text-[11px]">
          <p className="font-extrabold text-slate-800">Barcode + Warranty</p>
          <p className="text-slate-600 text-[10px]">80mm Thermal Auto-Print</p>
        </div>
      </div>
    </div>
  );
}

export function LoginShowcase({ onOpenPricing }: { onOpenPricing: () => void }) {
  const [active, setActive] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setActive((p) => (p + 1) % LOGIN_SHOWCASE_SLIDES.length), 4500);
    return () => clearInterval(t);
  }, []);
  const slide = LOGIN_SHOWCASE_SLIDES[active];

  return (
    <div className="lg:w-1/2 relative z-10 flex flex-col justify-between p-6 sm:p-10 lg:p-12">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500 to-amber-600 flex items-center justify-center text-white font-black shadow-md shadow-amber-500/20">
            <Watch className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xs font-extrabold uppercase tracking-widest text-amber-700 block">HOROLOGY CLOUD ERP</span>
            <span className="text-[11px] text-slate-600 font-medium">Wholesale &amp; Retail Watch Management SaaS</span>
          </div>
        </div>
        <button
          onClick={onOpenPricing}
          className="px-3.5 py-2 rounded-xl bg-white/90 hover:bg-amber-50 border border-amber-300 text-amber-800 text-xs font-bold flex items-center gap-1.5 shadow-xs transition"
        >
          <Award className="w-3.5 h-3.5 text-amber-600" />
          <span>Buy / License This SaaS</span>
        </button>
      </div>

      <div className="my-6 lg:my-2 flex flex-col items-center justify-center">
        <Medallion />
        <div className="w-full max-w-lg mt-6 bg-white/85 backdrop-blur-md border border-amber-200/80 rounded-2xl p-5 shadow-xl shadow-amber-900/5">
          <div key={slide.id} className="slide-fade">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <span className="px-2.5 py-0.5 rounded-full bg-amber-100 border border-amber-300 text-amber-800 font-extrabold text-[10px] tracking-wider uppercase">{slide.badge}</span>
              <span className="text-[11px] font-bold text-emerald-700">
                {slide.metric} • {slide.highlight}
              </span>
            </div>
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-800 tracking-tight">{slide.title}</h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-1.5 leading-relaxed">{slide.description}</p>
          </div>
          <div className="mt-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              {LOGIN_SHOWCASE_SLIDES.map((s, idx) => (
                <button
                  key={s.id}
                  onClick={() => setActive(idx)}
                  className={`h-2 rounded-full transition-all ${idx === active ? 'w-8 bg-amber-600' : 'w-2 bg-amber-200 hover:bg-amber-400'}`}
                  aria-label={`Showcase slide ${idx + 1}`}
                />
              ))}
            </div>
            <button onClick={() => setActive((p) => (p + 1) % LOGIN_SHOWCASE_SLIDES.length)} className="text-[11px] font-bold text-amber-700 hover:text-amber-800 flex items-center gap-1">
              Next Feature <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      <div className="pt-4 border-t border-amber-200/60 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-700 font-medium">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/85 border border-amber-200/80 shadow-2xs">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> 3 Counters Synced Live
        </span>
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/85 border border-amber-200/80 shadow-2xs">
          <Printer className="w-3.5 h-3.5 text-amber-600" /> 80mm Warranty Receipts
        </span>
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/85 border border-amber-200/80 shadow-2xs">
          <Barcode className="w-3.5 h-3.5 text-sky-600" /> Strap Barcode Tags
        </span>
      </div>
    </div>
  );
}

