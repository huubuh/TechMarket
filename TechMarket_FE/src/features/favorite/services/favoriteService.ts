import { apiRequest } from '@/services/axiosClient';
import type { FavoriteCounts, FavoritePage } from '@/features/favorite/types';

// Yêu thích luôn là hành động cá nhân, không phụ thuộc scope cửa hàng đang chọn.
export const favoriteService = {
  getIds: () => apiRequest<string[]>({ url: '/favorites/ids', actorScope: 'PERSONAL' }),
  // Lọc tin yêu thích theo còn bán hay ngừng bán, bỏ trống là tất cả.
  getFavorites: (page: number, size: number, available = '') =>
    apiRequest<FavoritePage>({
      url: '/favorites',
      params: available ? { page, size, available } : { page, size },
      actorScope: 'PERSONAL',
    }),
  getCounts: () => apiRequest<FavoriteCounts>({ url: '/favorites/counts', actorScope: 'PERSONAL' }),
  add: (listingId: string) =>
    apiRequest<void>({ url: `/favorites/${listingId}`, method: 'POST', actorScope: 'PERSONAL' }),
  remove: (listingId: string) =>
    apiRequest<void>({ url: `/favorites/${listingId}`, method: 'DELETE', actorScope: 'PERSONAL' }),
};
