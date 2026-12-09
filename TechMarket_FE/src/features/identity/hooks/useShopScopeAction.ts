import { useCallback } from 'react';
import type { ActiveScope } from '@/features/identity/activeIdentityStore';
import {
  scopeIssueFromShopResolution,
  type ScopeIssue,
  type ShopResolution,
} from '@/features/identity/scope';
import { useRouteActionGuard } from './useRouteActionGuard';

export type ShopScopeActionResult =
  | { status: 'activated' }
  | { status: 'issue'; issue: ScopeIssue }
  | { status: 'stale' };

type CurrentAction = () => boolean;

interface UseShopScopeActionOptions {
  ensureShop: () => Promise<ShopResolution>;
  setScope: (scope: ActiveScope) => void;
}

export function useShopScopeAction({ ensureShop, setScope }: UseShopScopeActionOptions) {
  const beginRouteAction = useRouteActionGuard();

  return useCallback(async (currentAction?: CurrentAction): Promise<ShopScopeActionResult> => {
    const isCurrentAction = currentAction ?? beginRouteAction();
    const result = await ensureShop();
    if (!isCurrentAction()) return { status: 'stale' };
    if (result !== 'activated') {
      return { status: 'issue', issue: scopeIssueFromShopResolution(result) };
    }

    setScope('SHOP');
    return { status: 'activated' };
  }, [beginRouteAction, ensureShop, setScope]);
}
