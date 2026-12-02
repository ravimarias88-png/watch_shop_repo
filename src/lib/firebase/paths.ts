import type { Env, TenantNode } from '../types';

/** Root path for all operational data of a tenant: /{env}/{superUserId} */
export const tenantRoot = (env: Env, superUserId: string) => `${env}/${superUserId}`;

export const tenantNodePath = (env: Env, superUserId: string, node: TenantNode, ...rest: string[]) =>
  [tenantRoot(env, superUserId), node, ...rest].join('/');

/** Firestore root collection (the ONLY Firestore data) and its RTDB mirror. */
export const USERS_COLLECTION = 'users';
export const rtdbUserPath = (uid: string) => `users/${uid}`;

