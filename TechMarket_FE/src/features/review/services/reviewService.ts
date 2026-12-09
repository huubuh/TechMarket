import { apiRequest } from '@/services/axiosClient';
import type { ReviewPayload } from '../types';

export const reviewService = {
  getSellerReviews: <T>(sellerId: string, targetScope: 'PERSONAL' | 'SHOP' = 'SHOP', page = 0) =>
    apiRequest<T>({ url: `/reviews/seller/${sellerId}`, params: { page, size: 20, targetScope } }),
  createReview: <T>(payload: ReviewPayload) =>
    apiRequest<T>({ url: '/reviews', method: 'POST', data: payload, actorScope: 'PERSONAL' }),
};
