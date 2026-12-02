'use client';
// Persistent w-64 white desktop sidebar + touch-friendly slide-out drawer (<1024px).
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LogOut, UserCheck, Watch, X } from 'lucide-react';
import { useTenant } from '@/lib/data/TenantProvider';
import { useAuth } from '@/lib/auth/AuthProvider';
import { usePos } from '@/lib/pos/PosProvider';
import { useUI } from '@/lib/ui/UIProvider';
import { cn } from '@/lib/format';
import { NAV_ITEMS } from './nav';

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const { perms, lists } = useTenant();
  const { totalOpenLines } = usePos();
  const ctx = { lists, openLines: totalOpenLines, joinRequests: lists.joinRequests.length };
  const visible = NAV_ITEMS.filter((n) => perms.modules[n.module]);
  const core = visible.filter((n) => n.section === 'core');
  const admin = visible.filter((n) => n.section === 'admin');

  const renderItem = (item: (typeof NAV_ITEMS)[number]) => {
    const Icon = item.icon;
    const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
    const badge = item.badge?.(ctx);
    return (
      <Link
        key={item.href}
        href={item.href}
        onClick={onNavigate}
        className={cn(
          'w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs font-medium transition border',
          active ? 'bg-amber-50 text-amber-900 border-amber-200/80 font-bold shadow-2xs' : 'text-slate-600 border-transparent hover:bg-slate-50 hover:text-slate-900'
        )}
      >
        <span className="flex items-center gap-2.5 text-left">
          <Icon className={cn('w-4 h-4 shrink-0', active ? 'text-amber-600' : 'text-slate-400')} />
          <span className="leading-snug">{item.label}</span>
        </span>
        {badge && (
          <span
            className={cn(
              'px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0',
              active ? 'bg-amber-600 text-white' : badge === 'Live' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : badge.includes('new') ? 'bg-rose-50 text-rose-700 border border-rose-200' : 'bg-slate-100 text-slate-600'
            )}
          >
            {badge}
          </span>
        )}
      </Link>
    );
  };

  return (
    <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
      {core.map(renderItem)}
      {admin.length > 0 && (
        <>
          <p className="px-3 pt-4 pb-1 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">Administration</p>
          {admin.map(renderItem)}
        </>
      )}
    </nav>
  );
}

function BrandHeader() {
  const { data, session, myPermission, perms, viewAsUserId } = useTenant();
  const s = data.settings;
  const label = viewAsUserId ? data.permissions[viewAsUserId]?.displayName : session.isOwner ? `${session.profile.displayName} · Owner` : myPermission?.displayName || session.profile.displayName;
  return (
    <div className="p-5 border-b border-slate-200">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-amber-600 flex items-center justify-center text-white font-black text-base shadow-sm">
          <Watch className="w-5 h-5" />
        </div>
        <div className="min-w-0">
          <h1 className="font-extrabold tracking-tight text-slate-900 text-sm uppercase truncate">{s.shopName}</h1>
          <p className="text-[11px] font-medium text-amber-700 truncate">Pettah, Colombo • {s.contactNumber}</p>
        </div>
      </div>
      <p className="mt-2 text-[10px] text-slate-400 leading-snug">{s.address}</p>
      <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-[11px]">
        <span className={cn('inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border font-semibold truncate', viewAsUserId ? 'bg-sky-50 text-sky-800 border-sky-200' : 'bg-amber-50 text-amber-800 border-amber-200')}>
          <UserCheck className="w-3 h-3 shrink-0" /> <span className="truncate">{viewAsUserId ? `Viewing as ${label}` : label}</span>
        </span>
        <span className={cn('px-2 py-0.5 rounded-full text-[10px] font-bold border shrink-0', session.env === 'Live' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-sky-50 text-sky-700 border-sky-200')}>
          {session.env}
        </span>
      </div>
      {!perms.isOwner && !viewAsUserId && <p className="sr-only">Restricted profile</p>}
    </div>
  );
}

function TerminalsFooter() {
  const { data, lists } = useTenant();
  const { signOut } = useAuth();
  const { activeCounter } = useUI();
  const counters = data.settings.counters;
  const fiveMin = Date.now() - 5 * 60_000;
  return (
    <div className="p-4 border-t border-slate-200 bg-slate-50/80 space-y-3">
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-[11px] font-semibold text-slate-700">
          <span>POS Terminals Status</span>
          <span className="text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full text-[10px]">
            {counters.length} / {counters.length} Online
          </span>
        </div>
        <div className="space-y-1 text-[11px] text-slate-600">
          {counters.map((c) => {
            const recent = lists.invoices.some((i) => i.counterId === c && i.createdAt > fiveMin);
            return (
              <div key={c} className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 truncate">
                  <span className={cn('w-2 h-2 rounded-full bg-emerald-500 shrink-0', recent && 'animate-pulse')} />
                  <span className="truncate">{c}</span>
                </span>
                <span className={cn('text-[10px] shrink-0', c === activeCounter ? 'text-amber-700 font-bold' : 'text-slate-400')}>
                  {c === activeCounter ? 'This terminal' : recent ? 'Billing' : 'Ready'}
                </span>
              </div>
            );
          })}
        </div>
      </div>
      <button
        onClick={() => signOut()}
        className="w-full py-2 px-3 rounded-xl bg-white hover:bg-rose-50 border border-slate-200 hover:border-rose-200 text-slate-700 hover:text-rose-700 text-xs font-bold flex items-center justify-center gap-2 transition"
      >
        <LogOut className="w-3.5 h-3.5" />
        <span>Sign Out / Switch User</span>
      </button>
    </div>
  );
}

export function Sidebar() {
  return (
    <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-white/88 backdrop-blur-md border-r border-slate-200/80 flex-shrink-0 z-30 no-print">
      <BrandHeader />
      <NavLinks />
      <TerminalsFooter />
    </aside>
  );
}

export function MobileDrawer() {
  const { mobileMenuOpen, setMobileMenuOpen } = useUI();
  return (
    <div className={cn('lg:hidden fixed inset-0 z-50 no-print', mobileMenuOpen ? 'pointer-events-auto' : 'pointer-events-none')}>
      <div
        className={cn('absolute inset-0 bg-white/70 backdrop-blur-sm transition-opacity', mobileMenuOpen ? 'opacity-100' : 'opacity-0')}
        onClick={() => setMobileMenuOpen(false)}
      />
      <aside
        className={cn(
          'absolute inset-y-0 left-0 w-72 max-w-[85vw] bg-white border-r border-slate-200 shadow-2xl flex flex-col transition-transform duration-300',
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        <button onClick={() => setMobileMenuOpen(false)} className="absolute right-3 top-3 p-1.5 rounded-lg bg-slate-100 text-slate-600" aria-label="Close menu">
          <X className="w-4 h-4" />
        </button>
        <BrandHeader />
        <NavLinks onNavigate={() => setMobileMenuOpen(false)} />
        <TerminalsFooter />
      </aside>
    </div>
  );
}

