import type { ActionKey, ModuleKey, PermissionEntry, Role } from './types';
import { ACTION_KEYS, MODULE_KEYS } from './types';

const allModules = (value: boolean) =>
  MODULE_KEYS.reduce((acc, k) => ({ ...acc, [k]: value }), {} as Record<ModuleKey, boolean>);
const allActions = (value: boolean) =>
  ACTION_KEYS.reduce((acc, k) => ({ ...acc, [k]: value }), {} as Record<ActionKey, boolean>);

export function defaultModulesFor(role: Role): Record<ModuleKey, boolean> {
  if (role === 'Owner') return allModules(true);
  if (role === 'Manager') return { ...allModules(true), users: false, settings: false };
  return {
    ...allModules(false),
    pos: true,
    inventory: true,
    returns: true
  };
}

export function defaultActionsFor(role: Role): Record<ActionKey, boolean> {
  if (role === 'Owner') return allActions(true);
  if (role === 'Manager') return { ...allActions(true), aiToggle: false };
  return { ...allActions(false), discounts: true };
}

export function buildPermissionEntry(input: {
  userId: string;
  displayName: string;
  email: string;
  role: Role;
  roleTitle?: string;
  assignedCounter: string;
  modules?: Partial<Record<ModuleKey, boolean>>;
  actions?: Partial<Record<ActionKey, boolean>>;
  active?: boolean;
}): PermissionEntry {
  return {
    userId: input.userId,
    displayName: input.displayName,
    email: input.email,
    role: input.role,
    roleTitle: input.roleTitle || input.role,
    assignedCounter: input.assignedCounter,
    active: input.active ?? true,
    modules: { ...defaultModulesFor(input.role), ...(input.modules || {}) },
    actions: { ...defaultActionsFor(input.role), ...(input.actions || {}) },
    updatedAt: Date.now()
  };
}

/** Full-access permission used for the tenant owner (superUserId === uid). */
export const OWNER_PERMISSIONS = {
  modules: allModules(true),
  actions: allActions(true)
};

/** Default landing route for a permission profile. */
export function defaultRouteFor(perm: Pick<PermissionEntry, 'modules' | 'role'>): string {
  if (perm.role === 'Cashier' && perm.modules.pos) return '/pos';
  const order: Array<[ModuleKey, string]> = [
    ['dashboard', '/dashboard'],
    ['pos', '/pos'],
    ['inventory', '/inventory'],
    ['returns', '/returns'],
    ['debtors', '/ledgers/debtors'],
    ['creditors', '/ledgers/creditors'],
    ['expenses', '/expenses'],
    ['reports', '/reports'],
    ['users', '/admin/users'],
    ['settings', '/admin/settings']
  ];
  return order.find(([k]) => perm.modules[k])?.[1] || '/dashboard';
}

/** Maps a route pathname to the module that guards it. */
export function moduleForPath(pathname: string): ModuleKey | null {
  if (pathname.startsWith('/dashboard')) return 'dashboard';
  if (pathname.startsWith('/pos')) return 'pos';
  if (pathname.startsWith('/inventory')) return 'inventory';
  if (pathname.startsWith('/returns')) return 'returns';
  if (pathname.startsWith('/ledgers/creditors')) return 'creditors';
  if (pathname.startsWith('/ledgers')) return 'debtors';
  if (pathname.startsWith('/expenses')) return 'expenses';
  if (pathname.startsWith('/reports')) return 'reports';
  if (pathname.startsWith('/admin/settings')) return 'settings';
  if (pathname.startsWith('/admin')) return 'users';
  return null;
}

