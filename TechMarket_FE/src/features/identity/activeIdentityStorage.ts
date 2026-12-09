import type { ActiveScope } from './activeIdentityStore';

export const activeScopeStorageKey = (userId: string) =>
  `techmarket:active-scope:${userId}`;

export function readStoredActiveScope(userId: string): ActiveScope {
  try {
    return localStorage.getItem(activeScopeStorageKey(userId)) === 'SHOP'
      ? 'SHOP'
      : 'PERSONAL';
  } catch {
    return 'PERSONAL';
  }
}

export function writeStoredActiveScope(userId: string, scope: ActiveScope) {
  try {
    localStorage.setItem(activeScopeStorageKey(userId), scope);
  } catch {
    // Keep the in-memory identity usable if browser storage is unavailable.
  }
}
