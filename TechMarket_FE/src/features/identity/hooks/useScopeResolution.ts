import { useEffect, useRef, useState } from 'react';
import type { SetURLSearchParams } from 'react-router-dom';
import {
  scopeIssueFromShopResolution,
  type ScopeIssue,
  type ShopResolution,
} from '@/features/identity/scope';
import type { ActiveScope } from '@/features/identity/activeIdentityStore';

interface UseScopeResolutionOptions {
  ownerId?: string | null;
  requestedScope: string | null;
  currentScope: ActiveScope;
  forcePersonal?: boolean;
  allowSuspendedShop?: boolean;
  ensureShop: () => Promise<ShopResolution>;
  setScope: (scope: ActiveScope) => void;
  setSearchParams: SetURLSearchParams;
}

export function useScopeResolution({
  ownerId = null,
  requestedScope,
  currentScope,
  forcePersonal = false,
  allowSuspendedShop = false,
  ensureShop,
  setScope,
  setSearchParams,
}: UseScopeResolutionOptions) {
  const [scopeReady, setScopeReady] = useState(false);
  const [scopeIssue, setScopeIssue] = useState<ScopeIssue | null>(null);
  const ensureShopRef = useRef(ensureShop);
  const setScopeRef = useRef(setScope);
  const setSearchParamsRef = useRef(setSearchParams);
  const scopeKey = `${ownerId ?? ''}:${forcePersonal ? 'FORCED_PERSONAL' : requestedScope ?? 'AUTO'}:${currentScope}`;

  useEffect(() => {
    ensureShopRef.current = ensureShop;
    setScopeRef.current = setScope;
    setSearchParamsRef.current = setSearchParams;
  }, [ensureShop, setScope, setSearchParams]);

  useEffect(() => {
    let cancelled = false;

    const resolveScope = async () => {
      if (forcePersonal) {
        setScopeRef.current('PERSONAL');
        setScopeIssue(null);
        setScopeReady(true);
        if (requestedScope) {
          setSearchParamsRef.current((current) => {
            const next = new URLSearchParams(current);
            next.delete('scope');
            if (requestedScope !== 'PERSONAL') next.set('page', '0');
            return next;
          }, { replace: true });
        }
        return;
      }

      if (!requestedScope) {
        if (currentScope !== 'SHOP') setScopeIssue(null);
        setScopeReady(true);
        return;
      }

      setScopeReady(false);
      setScopeIssue(null);
      if (requestedScope === 'PERSONAL') {
        setScopeRef.current('PERSONAL');
      } else if (requestedScope === 'SHOP') {
        const result = await ensureShopRef.current();
        if (cancelled) return;
        if (result !== 'activated' && !(allowSuspendedShop && result === 'suspended')) {
          setScopeIssue(scopeIssueFromShopResolution(result));
          setScopeReady(true);
          return;
        }
        setScopeRef.current('SHOP');
      } else {
        setScopeIssue('INVALID_SCOPE');
        setScopeReady(true);
        return;
      }

      if (cancelled) return;
      setSearchParamsRef.current((current) => {
        const next = new URLSearchParams(current);
        next.delete('scope');
        next.set('page', '0');
        return next;
      }, { replace: true });
      setScopeReady(true);
    };

    void resolveScope();
    return () => {
      cancelled = true;
    };
  }, [allowSuspendedShop, currentScope, forcePersonal, requestedScope, scopeKey]);

  return { scopeReady, scopeIssue, setScopeIssue };
}
