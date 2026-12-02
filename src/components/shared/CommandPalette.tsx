'use client';
// Ctrl + K command palette: search watch SKUs, barcodes, invoices, dealers,
// suppliers and expenses from anywhere.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Barcode, CornerDownLeft, FileText, Receipt, Search, ShoppingCart, UserCheck, Wallet, Watch } from 'lucide-react';
import { useTenant } from '@/lib/data/TenantProvider';
import { useUI } from '@/lib/ui/UIProvider';
import { usePos } from '@/lib/pos/PosProvider';
import { useToast } from '@/components/ui/Toast';
import { cn, formatDateTime, formatLKR } from '@/lib/format';
import { NAV_ITEMS } from './nav';

interface Result {
  id: string;
  group: string;
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  subtitle: string;
  run: () => void;
}

export function CommandPalette() {
  const { commandOpen, setCommandOpen, openReceipt } = useUI();
  const { lists, perms } = useTenant();
  const { addItem } = usePos();
  const { toast } = useToast();
  const router = useRouter();
  const [q, setQ] = useState('');
  const [cursor, setCursor] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (commandOpen) {
      setQ('');
      setCursor(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [commandOpen]);

  const results = useMemo<Result[]>(() => {
    const term = q.trim().toLowerCase();
    const close = () => setCommandOpen(false);
    const go = (href: string) => {
      close();
      router.push(href);
    };
    const out: Result[] = [];

    if (!term) {
      NAV_ITEMS.filter((n) => perms.modules[n.module]).forEach((n) =>
        out.push({ id: `nav-${n.href}`, group: 'Navigate', icon: n.icon, title: n.label, subtitle: n.href, run: () => go(n.href) })
      );
      return out;
    }
    const has = (...fields: Array<string | undefined>) => fields.some((f) => f?.toLowerCase().includes(term));

    if (perms.modules.inventory || perms.modules.pos) {
      lists.watches
        .filter((w) => has(w.brand, w.model, w.sku, w.barcode))
        .slice(0, 6)
        .forEach((w) => {
          if (perms.modules.pos)
            out.push({
              id: `pos-${w.id}`,
              group: 'Watch SKUs',
              icon: w.barcode.toLowerCase() === term ? Barcode : ShoppingCart,
              title: `${w.brand} ${w.model}`,
              subtitle: `${w.sku} • ${w.barcode} • Stock ${w.stock} — Add to POS bill`,
              run: () => {
                if (addItem(w)) toast(`Added ${w.sku} to the active POS bill`);
                go('/pos');
              }
            });
          if (perms.modules.inventory)
            out.push({ id: `inv-${w.id}`, group: 'Watch SKUs', icon: Watch, title: `${w.brand} ${w.model}`, subtitle: `Open in Inventory • ${formatLKR(w.wholesalePrice)} / ${formatLKR(w.retailPrice)}`, run: () => go(`/inventory?q=${encodeURIComponent(w.sku)}`) });
        });
    }
    if (perms.modules.returns || perms.modules.pos) {
      lists.invoices
        .filter((i) => has(i.invoiceNo, i.partyName, i.phone))
        .slice(0, 6)
        .forEach((i) =>
          out.push({
            id: `invc-${i.id}`,
            group: 'Sales Invoices',
            icon: Receipt,
            title: `${i.invoiceNo} — ${i.partyName}`,
            subtitle: `${i.mode} • ${formatDateTime(i.createdAt)} • ${formatLKR(i.grandTotal)} • ${i.status}`,
            run: () => {
              close();
              openReceipt(i);
            }
          })
        );
    }
    if (perms.modules.debtors) {
      lists.debtors
        .filter((d) => has(d.name, d.contact, d.city, d.phone))
        .slice(0, 5)
        .forEach((d) => out.push({ id: `deb-${d.id}`, group: 'Debtors (Dealers)', icon: UserCheck, title: d.name, subtitle: `${d.city} • ${d.contact} • Balance ${formatLKR(d.balance)}`, run: () => go(`/ledgers/debtors?q=${encodeURIComponent(d.name)}`) }));
    }
    if (perms.modules.creditors) {
      lists.creditors
        .filter((c) => has(c.name, c.contact, c.city, c.phone))
        .slice(0, 5)
        .forEach((c) => out.push({ id: `cre-${c.id}`, group: 'Creditors (Suppliers)', icon: Wallet, title: c.name, subtitle: `${c.city} • Payable ${formatLKR(c.balance)} • Due ${c.dueDate}`, run: () => go(`/ledgers/creditors?q=${encodeURIComponent(c.name)}`) }));
    }
    if (perms.modules.expenses) {
      lists.expenses
        .filter((e) => has(e.title, e.category))
        .slice(0, 5)
        .forEach((e) => out.push({ id: `exp-${e.id}`, group: 'Expenses', icon: FileText, title: e.title, subtitle: `${e.category} • ${e.date} • ${formatLKR(e.amount)}`, run: () => go(`/expenses?q=${encodeURIComponent(e.title)}`) }));
    }
    return out;
  }, [q, lists, perms, router, setCommandOpen, addItem, toast, openReceipt]);

  useEffect(() => setCursor(0), [q]);

  if (!commandOpen) return null;

  const groups = results.reduce<Record<string, Result[]>>((acc, r) => {
    (acc[r.group] ||= []).push(r);
    return acc;
  }, {});
  let idx = -1;

  return (
    <div className="fixed inset-0 z-[65] bg-white/75 backdrop-blur-md flex items-start justify-center p-4 pt-[10vh] no-print" onMouseDown={(e) => e.target === e.currentTarget && setCommandOpen(false)}>
      <div className="modal-in w-full max-w-xl bg-white border border-amber-200 rounded-2xl shadow-2xl overflow-hidden">
        <div className="flex items-center gap-2.5 px-4 py-3 border-b border-slate-200">
          <Search className="w-4 h-4 text-amber-600" />
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setCursor((c) => Math.min(results.length - 1, c + 1));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setCursor((c) => Math.max(0, c - 1));
              } else if (e.key === 'Enter') {
                e.preventDefault();
                results[cursor]?.run();
              }
            }}
            placeholder="Search watch SKUs, barcodes, invoices, dealers, suppliers, expenses…"
            className="flex-1 text-sm text-slate-800 placeholder-slate-400 focus:outline-none bg-transparent"
          />
          <kbd className="px-1.5 py-px rounded bg-slate-100 border border-slate-200 text-[10px] font-mono text-slate-500">ESC</kbd>
        </div>
        <div className="max-h-[60vh] overflow-y-auto p-2">
          {results.length === 0 ? (
            <p className="text-center text-xs text-slate-500 py-8">No matches for “{q}”.</p>
          ) : (
            Object.entries(groups).map(([group, items]) => (
              <div key={group} className="mb-1">
                <p className="px-3 pt-2 pb-1 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">{group}</p>
                {items.map((r) => {
                  idx += 1;
                  const i = idx;
                  const Icon = r.icon;
                  return (
                    <button
                      key={r.id}
                      onMouseEnter={() => setCursor(i)}
                      onClick={r.run}
                      className={cn('w-full text-left px-3 py-2 rounded-xl flex items-center gap-3 text-xs', cursor === i ? 'bg-amber-50 text-amber-900' : 'text-slate-700')}
                    >
                      <Icon className={cn('w-4 h-4 shrink-0', cursor === i ? 'text-amber-600' : 'text-slate-400')} />
                      <span className="min-w-0 flex-1">
                        <span className="font-bold block truncate">{r.title}</span>
                        <span className="text-[11px] text-slate-500 block truncate">{r.subtitle}</span>
                      </span>
                      {cursor === i && <CornerDownLeft className="w-3.5 h-3.5 text-amber-600 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

