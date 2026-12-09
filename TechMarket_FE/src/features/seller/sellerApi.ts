import { apiRequest } from '@/services/axiosClient';
import type { ReviewPayload, SellerRequestPayload } from './types';

export const sellerApi = {
  getShops: <T>(keyword = '') =>
    apiRequest<T>({ url: '/shops', params: keyword ? { keyword } : undefined }),
  getShop: <T>(shopId: string) => apiRequest<T>({ url: `/shops/${shopId}` }),
  getReviews: <T>(shopId: string) =>
    apiRequest<T>({ url: `/reviews/seller/${shopId}`, params: { size: 20 } }),
  createReview: <T>(payload: ReviewPayload) =>
    apiRequest<T>({ url: '/reviews', method: 'POST', data: payload }),
  getMyRequest: <T>() => apiRequest<T>({ url: '/seller-requests/me' }),
  createRequest: <T>(payload: SellerRequestPayload) =>
    apiRequest<T>({ url: '/seller-requests', method: 'POST', data: payload }),
};
