import { create } from 'zustand';
import { writeStoredActiveScope } from './activeIdentityStorage';

export type ActiveScope = 'PERSONAL' | 'SHOP';

interface ActiveIdentityState {
  ownerId: string | null;
  scope: ActiveScope;
}

interface ActiveIdentityStore extends ActiveIdentityState {
  hydrateActiveIdentity: (identity: ActiveIdentityState) => void;
  setScope: (scope: ActiveScope) => void;
  clearActiveIdentity: () => void;
}

export const useActiveIdentityStore = create<ActiveIdentityStore>((set, get) => ({
  ownerId: null,
  scope: 'PERSONAL',
  hydrateActiveIdentity: ({ ownerId, scope }) => set({
    ownerId,
    scope: ownerId ? scope : 'PERSONAL',
  }),
  setScope: (scope) => {
    const { ownerId } = get();
    if (!ownerId) return;
    writeStoredActiveScope(ownerId, scope);
    set({ scope });
  },
  clearActiveIdentity: () => set({ ownerId: null, scope: 'PERSONAL' }),
}));
