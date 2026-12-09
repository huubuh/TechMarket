import { apiRequest } from '@/services/axiosClient';
import type { ReviewPayload, SellerRequestFiles, SellerRequestPayload, ShopUpdatePayload } from '../types';

function requestForm(payload: SellerRequestPayload, files: SellerRequestFiles) {
  const form = new FormData();
  form.append('payload', new Blob([JSON.stringify(payload)], { type: 'application/json' }));
  if (files.avatar) form.append('avatar', files.avatar);
  return form;
}

export const sellerApi = {
  getShops: <T>(keyword = '', page = 0) =>
    apiRequest<T>({ url: '/shops', params: { page, ...(keyword ? { keyword } : {}) } }),
  getShop: <T>(shopId: string) => apiRequest<T>({ url: `/shops/${shopId}` }),
  getReviews: <T>(sellerId: string, targetScope: 'PERSONAL' | 'SHOP' = 'SHOP', page = 0) =>
    apiRequest<T>({ url: `/reviews/seller/${sellerId}`, params: { page, size: 20, targetScope } }),
  createReview: <T>(payload: ReviewPayload) =>
    apiRequest<T>({ url: '/reviews', method: 'POST', data: payload, actorScope: 'PERSONAL' }),
  getMyRequest: <T>() => apiRequest<T>({ url: '/seller-requests/me' }),
  createRequest: <T>(payload: SellerRequestPayload, files: SellerRequestFiles) =>
    apiRequest<T>({ url: '/seller-requests', method: 'POST', data: requestForm(payload, files), headers: { 'Content-Type': 'multipart/form-data' } }),
  resubmitRequest: <T>(id: string, payload: SellerRequestPayload, files: SellerRequestFiles) =>
      apiRequest<T>({ url: `/seller-requests/${id}/resubmit`, method: 'POST', data: requestForm(payload, files), headers: { 'Content-Type': 'multipart/form-data' } }),
  getMyShop: <T>() => apiRequest<T>({ url: '/shops/me' }),
  updateMyShop: <T>(payload: ShopUpdatePayload, avatar?: File | null) => {
    const form = new FormData();
    form.append('payload', new Blob([JSON.stringify(payload)], { type: 'application/json' }));
    if (avatar) form.append('avatar', avatar);
    return apiRequest<T>({ url: '/shops/me', method: 'PUT', data: form, headers: { 'Content-Type': 'multipart/form-data' } });
  },
};
