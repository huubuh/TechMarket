import { create } from 'zustand';
import { queryClient } from '@/app/queryClient';
import { useActiveIdentityStore } from '@/features/identity/activeIdentityStore';
import { readStoredActiveScope } from '@/features/identity/activeIdentityStorage';
import { normalizeUserRole, type AuthResponse, type User } from './types';

interface AuthState {
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
}

interface AuthStore extends AuthState {
  setAuth: (response: AuthResponse, options?: { broadcast?: boolean; preserveStoredScope?: boolean }) => void;
  logout: () => void;
  updateUser: (updates: Partial<User>) => void;
  initAuthFromStorage: () => void;
  applyRefreshedAuth: (
    response: AuthResponse,
    expectedUserId: string,
    expectedRefreshToken: string,
  ) => boolean;
}

const emptyAuthState: AuthState = {
  user: null,
  accessToken: null,
  refreshToken: null,
  isAuthenticated: false,
};

function clearStoredAuth() {
  localStorage.removeItem('accessToken');
  localStorage.removeItem('refreshToken');
  localStorage.removeItem('user');
}

function readStoredAuth(): AuthState {
  try {
    const accessToken = localStorage.getItem('accessToken');
    const refreshToken = localStorage.getItem('refreshToken');
    const serializedUser = localStorage.getItem('user');
    if (!accessToken || !serializedUser) {
      if (accessToken || refreshToken || serializedUser) clearStoredAuth();
      return emptyAuthState;
    }

    const parsedUser = JSON.parse(serializedUser) as User;
    const role = normalizeUserRole(parsedUser.role);
    if (!parsedUser.id || !role) {
      clearStoredAuth();
      return emptyAuthState;
    }

    return {
      user: { ...parsedUser, role },
      accessToken,
      refreshToken,
      isAuthenticated: true,
    };
  } catch {
    clearStoredAuth();
    return emptyAuthState;
  }
}

function normalizeAuthResponse(response: AuthResponse): AuthResponse {
  return {
    ...response,
    user: {
      ...response.user,
      role: normalizeUserRole(response.user.role) ?? 'USER',
    },
  };
}

function storeAuthResponse(response: AuthResponse) {
  localStorage.setItem('accessToken', response.accessToken);
  localStorage.setItem('refreshToken', response.refreshToken);
  localStorage.setItem('user', JSON.stringify(response.user));
}

function notifyAuthVerified(response: AuthResponse) {
  try {
    const channel = new BroadcastChannel('techmarket_auth_channel');
    channel.postMessage({ type: 'AUTH_VERIFIED', response });
    channel.close();
  } catch {
    // BroadcastChannel is optional in older browsers.
  }
}

export const useAuthStore = create<AuthStore>((set, get) => ({
  ...emptyAuthState,
  initAuthFromStorage: () => {
    const auth = readStoredAuth();
    useActiveIdentityStore.getState().hydrateActiveIdentity({
      ownerId: auth.user?.id ?? null,
      scope: auth.user ? readStoredActiveScope(auth.user.id) : 'PERSONAL',
    });
    set(auth);
  },
  setAuth: (response, options = {}) => {
    const normalizedResponse = normalizeAuthResponse(response);
    const currentUserId = get().user?.id;
    const accountChanged = Boolean(currentUserId && currentUserId !== normalizedResponse.user.id);
    if (accountChanged && currentUserId) {
      localStorage.removeItem(`techmarket:active-scope:${currentUserId}`);
      localStorage.removeItem(`techmarket:active-scope:${normalizedResponse.user.id}`);
      queryClient.clear();
    }

    if (!currentUserId && !options.preserveStoredScope) {
      localStorage.removeItem(`techmarket:active-scope:${normalizedResponse.user.id}`);
    }
    const scope = accountChanged || (!currentUserId && !options.preserveStoredScope)
      ? 'PERSONAL'
      : readStoredActiveScope(normalizedResponse.user.id);
    storeAuthResponse(normalizedResponse);
    useActiveIdentityStore.getState().hydrateActiveIdentity({
      ownerId: normalizedResponse.user.id,
      scope,
    });
    set({
      user: normalizedResponse.user,
      accessToken: normalizedResponse.accessToken,
      refreshToken: normalizedResponse.refreshToken,
      isAuthenticated: true,
    });
    if (options.broadcast !== false) notifyAuthVerified(normalizedResponse);
  },
  logout: () => {
    const userId = get().user?.id;
    if (userId) localStorage.removeItem(`techmarket:active-scope:${userId}`);
    clearStoredAuth();
    queryClient.clear();
    useActiveIdentityStore.getState().clearActiveIdentity();
    set(emptyAuthState);
  },
  updateUser: (updates) => {
    const currentUser = get().user;
    if (!currentUser) return;
    const user = { ...currentUser, ...updates };
    localStorage.setItem('user', JSON.stringify(user));
    set({ user });
  },
  applyRefreshedAuth: (response, expectedUserId, expectedRefreshToken) => {
    const normalizedResponse = normalizeAuthResponse(response);
    const current = get();
    let storedUserId: string | undefined;
    try {
      storedUserId = (JSON.parse(localStorage.getItem('user') ?? 'null') as { id?: string } | null)?.id;
    } catch {
      return false;
    }
    const isOriginalSession = current.user?.id === expectedUserId
      && current.refreshToken === expectedRefreshToken
      && storedUserId === expectedUserId
      && localStorage.getItem('refreshToken') === expectedRefreshToken;
    const isAlreadyApplied = current.user?.id === expectedUserId
      && current.accessToken === normalizedResponse.accessToken
      && current.refreshToken === normalizedResponse.refreshToken
      && storedUserId === expectedUserId
      && localStorage.getItem('accessToken') === normalizedResponse.accessToken
      && localStorage.getItem('refreshToken') === normalizedResponse.refreshToken;
    if (normalizedResponse.user.id !== expectedUserId || (!isOriginalSession && !isAlreadyApplied)) {
      return false;
    }

    storeAuthResponse(normalizedResponse);
    set({
      user: normalizedResponse.user,
      accessToken: normalizedResponse.accessToken,
      refreshToken: normalizedResponse.refreshToken,
      isAuthenticated: true,
    });
    if (isOriginalSession) notifyAuthVerified(normalizedResponse);
    return true;
  },
}));
