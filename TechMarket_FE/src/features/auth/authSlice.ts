import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { normalizeUserRole, type AuthResponse, type User } from './types';

interface AuthState {
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
}

const emptyState: AuthState = {
  user: null,
  accessToken: null,
  refreshToken: null,
  isAuthenticated: false,
};

function readStoredAuth(): AuthState {
  try {
    const accessToken = localStorage.getItem('accessToken');
    const refreshToken = localStorage.getItem('refreshToken');
    const serializedUser = localStorage.getItem('user');
    if (accessToken && serializedUser) {
      const parsedUser = JSON.parse(serializedUser) as User;
      const role = normalizeUserRole(parsedUser.role);

      if (!role) {
        return emptyState;
      }

      return {
        accessToken,
        refreshToken,
        user: { ...parsedUser, role },
        isAuthenticated: true,
      };
    }
  } catch {
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('user');
  }
  return emptyState;
}

const authSlice = createSlice({
  name: 'auth',
  initialState: readStoredAuth(),
  reducers: {
    hydrateAuth: () => readStoredAuth(),
    setAuthState: (_state, action: PayloadAction<AuthResponse>) => ({
      user: {
        ...action.payload.user,
        role: normalizeUserRole(action.payload.user.role) ?? 'USER',
      },
      accessToken: action.payload.accessToken,
      refreshToken: action.payload.refreshToken,
      isAuthenticated: true,
    }),
    clearAuth: () => emptyState,
    updateAuthUser: (state, action: PayloadAction<Partial<User>>) => {
      if (state.user) {
        state.user = { ...state.user, ...action.payload };
      }
    },
  },
});

export const { hydrateAuth, setAuthState, clearAuth, updateAuthUser } = authSlice.actions;
export const selectAuth = (state: { auth: AuthState }) => state.auth;
export default authSlice.reducer;
