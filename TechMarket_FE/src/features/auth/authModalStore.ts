import { create } from 'zustand';
import { useAuthStore } from '@/features/auth/authStore';

export type AuthModalTab = 'login' | 'register';

interface AuthModalState {
  open: boolean;
  tab: AuthModalTab;
  openAuthModal: (tab?: AuthModalTab) => void;
  closeAuthModal: () => void;
}

export const useAuthModalStore = create<AuthModalState>((set) => ({
  open: false,
  tab: 'login',
  openAuthModal: (tab = 'login') => set({ open: true, tab }),
  closeAuthModal: () => set({ open: false }),
}));

// Chưa đăng nhập thì mở modal đăng nhập và trả về false.
export function requireAuth(): boolean {
  if (useAuthStore.getState().isAuthenticated) return true;
  useAuthModalStore.getState().openAuthModal();
  return false;
}
