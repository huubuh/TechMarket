import { create } from 'zustand';

interface FavoriteUiState {
  /** Tin đang có yêu cầu thêm/bỏ thích chạy; mọi nút của cùng tin dùng chung khóa này. */
  pending: Record<string, true>;
  notice: string | null;
  setPending: (listingId: string, pending: boolean) => void;
  setNotice: (notice: string | null) => void;
}

/** Trạng thái giao diện dùng chung toàn app cho chức năng yêu thích. */
export const useFavoriteUiStore = create<FavoriteUiState>((set) => ({
  pending: {},
  notice: null,
  setPending: (listingId, pending) =>
    set((state) => {
      const next = { ...state.pending };
      if (pending) next[listingId] = true;
      else delete next[listingId];
      return { pending: next };
    }),
  setNotice: (notice) => set({ notice }),
}));
