import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { useAuthStore } from "@/features/auth/authStore";
import { useFavoriteUiStore } from "@/features/favorite/favoriteUiStore";
import { favoriteQueryKeys } from "@/features/favorite/queryKeys";
import { favoriteService } from "@/features/favorite/services/favoriteService";

export const FAVORITE_PAGE_SIZE = 12;

/** Tập id tin đã thích của người dùng hiện tại; chỉ chạy khi đã đăng nhập. */
export function useFavoriteIds() {
  const userId = useAuthStore((state) => state.user?.id);
  return useQuery({
    queryKey: favoriteQueryKeys.ids(userId ?? ""),
    queryFn: async () => (await favoriteService.getIds()).data ?? [],
    enabled: Boolean(userId),
  });
}

/** `undefined` khi chưa biết (đang tải hoặc lỗi), để không nhầm với "chưa yêu thích". */
export function useIsFavorite(listingId: string) {
  const { data } = useFavoriteIds();
  return data ? data.includes(listingId) : undefined;
}

/** Thêm/bỏ thích với optimistic update; khóa theo tin để tránh yêu cầu chồng chéo. */
export function useToggleFavorite() {
  const queryClient = useQueryClient();
  const userId = useAuthStore((state) => state.user?.id ?? "");
  const idsKey = favoriteQueryKeys.ids(userId);

  return useMutation({
    mutationFn: ({
      listingId,
      favorited,
    }: {
      listingId: string;
      favorited: boolean;
    }) =>
      favorited
        ? favoriteService.remove(listingId)
        : favoriteService.add(listingId),
    // Cập nhật tim ngay, hoàn tác nếu server từ chối.
    onMutate: async ({ listingId, favorited }) => {
      useFavoriteUiStore.getState().setPending(listingId, true);
      await queryClient.cancelQueries({ queryKey: idsKey });
      const previous = queryClient.getQueryData<string[]>(idsKey);
      queryClient.setQueryData<string[]>(idsKey, (old = []) =>
        favorited ? old.filter((id) => id !== listingId) : [...old, listingId],
      );
      return { previous };
    },
    onError: (error, _variables, context) => {
      if (context?.previous) queryClient.setQueryData(idsKey, context.previous);
      useFavoriteUiStore
        .getState()
        .setNotice(
          error.message || "Không thể cập nhật yêu thích. Vui lòng thử lại.",
        );
    },
    onSettled: (_data, _error, { listingId }) => {
      useFavoriteUiStore.getState().setPending(listingId, false);
      void queryClient.invalidateQueries({ queryKey: idsKey });
      void queryClient.invalidateQueries({
        queryKey: [...favoriteQueryKeys.all, "list", userId],
      });
    },
  });
}

/** Danh sách tin yêu thích, lọc theo còn bán hay không. */
export function useFavoriteListings(page: number, available = '') {
  const userId = useAuthStore((state) => state.user?.id);
  return useQuery({
    queryKey: favoriteQueryKeys.list(userId ?? "", available, page),
    queryFn: async () =>
      (await favoriteService.getFavorites(page, FAVORITE_PAGE_SIZE, available)).data,
    enabled: Boolean(userId),
  });
}

/** Số tin yêu thích để hiện trên tab. */
export function useFavoriteCounts() {
  const userId = useAuthStore((state) => state.user?.id);
  return useQuery({
    queryKey: favoriteQueryKeys.counts(userId ?? ""),
    queryFn: async () => (await favoriteService.getCounts()).data,
    enabled: Boolean(userId),
  });
}
