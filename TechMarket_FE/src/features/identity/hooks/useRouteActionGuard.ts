import { useCallback, useLayoutEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuthStore } from '@/features/auth/authStore';

export function useRouteActionGuard() {
  const userId = useAuthStore((state) => state.user?.id);
  const { pathname, search } = useLocation();
  const requestId = useRef(0);

  useLayoutEffect(() => {
    requestId.current += 1;
    return () => {
      requestId.current += 1;
    };
  }, [pathname, search, userId]);

  return useCallback(() => {
    const currentRequest = ++requestId.current;
    return () => requestId.current === currentRequest;
  }, []);
}
