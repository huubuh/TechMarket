import { create } from 'zustand';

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
