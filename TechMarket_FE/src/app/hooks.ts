import { useCallback, useMemo } from 'react';
import { useDispatch, useSelector, type TypedUseSelectorHook } from 'react-redux';
import {
  useLocation,
  useNavigate,
  useParams as useReactRouterParams,
  useSearchParams as useReactRouterSearchParams,
} from 'react-router-dom';
import {
  clearAuth,
  hydrateAuth,
  selectAuth,
  setAuthState,
  updateAuthUser,
} from '@/features/auth/authSlice';
import { normalizeUserRole, type AuthResponse, type User } from '@/features/auth/types';
import type { AppDispatch, RootState } from './store';

export const useAppDispatch = () => useDispatch<AppDispatch>();
export const useAppSelector: TypedUseSelectorHook<RootState> = useSelector;

export function useAuth() {
  const dispatch = useAppDispatch();
  const auth = useAppSelector(selectAuth);

  const setAuth = useCallback((response: AuthResponse) => {
    const normalizedResponse: AuthResponse = {
      ...response,
      user: {
        ...response.user,
        role: normalizeUserRole(response.user.role) ?? 'USER',
      },
    };

    localStorage.setItem('accessToken', normalizedResponse.accessToken);
    localStorage.setItem('refreshToken', normalizedResponse.refreshToken);
    localStorage.setItem('user', JSON.stringify(normalizedResponse.user));
    dispatch(setAuthState(normalizedResponse));

    try {
      const channel = new BroadcastChannel('techmarket_auth_channel');
      channel.postMessage({ type: 'AUTH_VERIFIED', response: normalizedResponse });
      channel.close();
    } catch {
      // BroadcastChannel is optional (for example, in older browsers).
    }
  }, [dispatch]);

  const logout = useCallback(() => {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');
    dispatch(clearAuth());
  }, [dispatch]);

  const updateUser = useCallback((updates: Partial<User>) => {
    const currentUser = auth.user ? { ...auth.user, ...updates } : null;
    if (currentUser) {
      localStorage.setItem('user', JSON.stringify(currentUser));
    }
    dispatch(updateAuthUser(updates));
  }, [auth.user, dispatch]);

  const initAuthFromStorage = useCallback(() => {
    dispatch(hydrateAuth());
  }, [dispatch]);

  return { ...auth, setAuth, logout, updateUser, initAuthFromStorage };
}

export function useRouter() {
  const navigate = useNavigate();
  return useMemo(
    () => ({
      push: (href: string) => navigate(href),
      replace: (href: string) => navigate(href, { replace: true }),
      back: () => navigate(-1),
      refresh: () => window.location.reload(),
    }),
    [navigate],
  );
}

export function useSearchParams() {
  const [searchParams] = useReactRouterSearchParams();
  return searchParams;
}

export function usePathname() {
  return useLocation().pathname;
}

export const useParams = useReactRouterParams;
