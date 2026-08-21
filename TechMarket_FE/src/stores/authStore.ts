import { create } from 'zustand';
import { User, AuthResponse } from '@/types/auth';

interface AuthState {
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  setAuth: (response: AuthResponse) => void;
  logout: () => void;
  updateUser: (user: Partial<User>) => void;
  initAuthFromStorage: () => void;
}

const getInitialAuthState = () => {
  if (typeof window === 'undefined') {
    return { user: null, accessToken: null, refreshToken: null, isAuthenticated: false };
  }
  try {
    const token = localStorage.getItem('accessToken');
    const refresh = localStorage.getItem('refreshToken');
    const userStr = localStorage.getItem('user');

    if (token && userStr) {
      const userObj = JSON.parse(userStr);
      return {
        accessToken: token,
        refreshToken: refresh,
        user: userObj,
        isAuthenticated: true,
      };
    }
  } catch (e) {
    console.error('Failed to load auth state from localStorage:', e);
  }
  return { user: null, accessToken: null, refreshToken: null, isAuthenticated: false };
};

export const useAuthStore = create<AuthState>((set) => ({
  ...getInitialAuthState(),

  initAuthFromStorage: () => {
    set(getInitialAuthState());
  },

  setAuth: (response: AuthResponse) => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('accessToken', response.accessToken);
      localStorage.setItem('refreshToken', response.refreshToken);
      localStorage.setItem('user', JSON.stringify(response.user));

      // Broadcast to all open tabs that user has been verified & logged in!
      try {
        const channel = new BroadcastChannel('techmarket_auth_channel');
        channel.postMessage({ type: 'AUTH_VERIFIED', response });
        channel.close();
      } catch (e) {}
    }
    set({
      user: response.user,
      accessToken: response.accessToken,
      refreshToken: response.refreshToken,
      isAuthenticated: true,
    });
  },

  logout: () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
      localStorage.removeItem('user');
    }
    set({
      user: null,
      accessToken: null,
      refreshToken: null,
      isAuthenticated: false,
    });
  },

  updateUser: (updatedUser) =>
    set((state) => {
      const newUser = state.user ? { ...state.user, ...updatedUser } : null;
      if (typeof window !== 'undefined' && newUser) {
        localStorage.setItem('user', JSON.stringify(newUser));
      }
      return { user: newUser };
    }),
}));
