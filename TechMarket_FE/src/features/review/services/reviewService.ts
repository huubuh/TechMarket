import { apiRequest } from '@/services/axiosClient';
import type { ReviewPayload, ReviewTargetScope, SellerRating } from '../types';

export const reviewService = {
  getSellerReviews: <T>(sellerId: string, targetScope: 'PERSONAL' | 'SHOP' = 'SHOP', page = 0) =>
    apiRequest<T>({ url: `/reviews/seller/${sellerId}`, params: { page, size: 20, targetScope } }),
  getSellerRating: (sellerId: string, targetScope: ReviewTargetScope) =>
    apiRequest<SellerRating>({ url: `/reviews/seller/${sellerId}/rating`, params: { targetScope } }),
  createReview: <T>(payload: ReviewPayload) =>
    apiRequest<T>({ url: '/reviews', method: 'POST', data: payload, actorScope: 'PERSONAL' }),
};
