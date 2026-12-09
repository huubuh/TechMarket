import { apiRequest } from '@/services/axiosClient';
import type { FavoritePage } from '@/features/favorite/types';

// Yêu thích luôn là hành động cá nhân, không phụ thuộc scope cửa hàng đang chọn.
export const favoriteService = {
  getIds: () => apiRequest<string[]>({ url: '/favorites/ids', actorScope: 'PERSONAL' }),
  getFavorites: (page: number, size: number) =>
    apiRequest<FavoritePage>({ url: '/favorites', params: { page, size }, actorScope: 'PERSONAL' }),
  add: (listingId: string) =>
    apiRequest<void>({ url: `/favorites/${listingId}`, method: 'POST', actorScope: 'PERSONAL' }),
  remove: (listingId: string) =>
    apiRequest<void>({ url: `/favorites/${listingId}`, method: 'DELETE', actorScope: 'PERSONAL' }),
};
