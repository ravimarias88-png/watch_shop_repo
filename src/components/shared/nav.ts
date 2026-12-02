'use client';
import {
  BarChart3,
  LayoutDashboard,
  Package,
  Receipt,
  RotateCcw,
  Settings,
  ShoppingCart,
  UserCheck,
  Users,
  Wallet
} from 'lucide-react';
import type { ComponentType } from 'react';
import type { ModuleKey } from '@/lib/types';
import type { TenantLists } from '@/lib/data/TenantProvider';

export interface NavItem {
  href: string;
  module: ModuleKey;
  label: string;
  icon: ComponentType<{ className?: string }>;
  badge?: (ctx: { lists: TenantLists; openLines: number; joinRequests: number }) => string | null;
  section: 'core' | 'admin';
}

export const NAV_ITEMS: NavItem[] = [
  { href: '/dashboard', module: 'dashboard', label: 'Live Dashboard', icon: LayoutDashboard, badge: () => 'Live', section: 'core' },
  { href: '/pos', module: 'pos', label: 'POS Billing', icon: ShoppingCart, badge: ({ openLines }) => (openLines > 0 ? `${openLines}` : null), section: 'core' },
  { href: '/inventory', module: 'inventory', label: 'Inventory & Barcodes', icon: Package, badge: ({ lists }) => `${lists.watches.length}`, section: 'core' },
  { href: '/returns', module: 'returns', label: 'Wholesale Returns', icon: RotateCcw, badge: ({ lists }) => `${lists.invoices.length}`, section: 'core' },
  { href: '/ledgers/debtors', module: 'debtors', label: 'Debtors (Dealers)', icon: UserCheck, badge: ({ lists }) => `${lists.debtors.length}`, section: 'core' },
  { href: '/ledgers/creditors', module: 'creditors', label: 'Creditors (Suppliers)', icon: Wallet, badge: ({ lists }) => `${lists.creditors.length}`, section: 'core' },
  { href: '/expenses', module: 'expenses', label: 'Shop Expenses', icon: Receipt, badge: ({ lists }) => `${lists.expenses.length}`, section: 'core' },
  { href: '/reports', module: 'reports', label: 'Reports & P&L', icon: BarChart3, section: 'core' },
  { href: '/admin/users', module: 'users', label: 'Users & Roles', icon: Users, badge: ({ joinRequests }) => (joinRequests ? `${joinRequests} new` : null), section: 'admin' },
  { href: '/admin/settings', module: 'settings', label: 'System Settings', icon: Settings, section: 'admin' }
];

export const navLabelFor = (pathname: string) =>
  NAV_ITEMS.find((n) => pathname === n.href || pathname.startsWith(`${n.href}/`))?.label || 'Capital Watch';
