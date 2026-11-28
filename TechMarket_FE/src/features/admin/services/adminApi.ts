import { apiRequest } from '@/services/axiosClient';
import type { CategoryReorderPayload, CategoryUpsertPayload } from '../types';

export const adminApi = {
  getStats: <T>(days?: 7 | 30) => apiRequest<T>({ url: '/admin/stats', params: days ? { days } : undefined }),
  getUsers: <T>(keyword = '') =>
    apiRequest<T>({ url: '/admin/users', params: keyword ? { keyword } : undefined }),
  getSellerRequests: <T>(status?: string) =>
    apiRequest<T>({ url: '/admin/seller-requests', params: { size: 50, ...(status ? { status } : {}) } }),
  getSellerRequest: <T>(id: string) => apiRequest<T>({ url: `/admin/seller-requests/${id}` }),
  getReports: <T>(pending?: boolean) =>
    apiRequest<T>({ url: '/admin/reports', params: { size: 50, pending } }),
  updateUserRole: <T>(userId: string, role: string) =>
    apiRequest<T>({
      url: `/admin/users/${userId}/role`,
      method: 'PUT',
      data: { role },
    }),
  toggleUserVerification: <T>(userId: string) =>
    apiRequest<T>({ url: `/admin/users/${userId}/verify`, method: 'PUT' }),
  deleteUser: (userId: string) =>
    apiRequest<void>({ url: `/admin/users/${userId}`, method: 'DELETE' }),
  approveSeller: <T>(requestId: string) =>
    apiRequest<T>({
      url: `/admin/seller-requests/${requestId}/approve`,
      method: 'PUT',
    }),
  rejectSeller: <T>(requestId: string, reason: string) =>
    apiRequest<T>({
      url: `/admin/seller-requests/${requestId}/reject`,
      method: 'PUT',
      data: { reason },
    }),
  resolveReport: <T>(reportId: string, status: string) =>
    apiRequest<T>({
      url: `/admin/reports/${reportId}/resolve`,
      method: 'PUT',
      data: { status },
    }),
  getRefunds: <T>(status: string, page: number) =>
    apiRequest<T>({ url: '/admin/refunds', params: { status, page, size: 20 } }),
  confirmRefund: <T>(orderId: number, reference: string) =>
    apiRequest<T>({ url: `/admin/refunds/${orderId}`, method: 'PUT', data: { reference } }),
  getListings: <T>(params: URLSearchParams, signal?: AbortSignal) => apiRequest<T>({ url: '/admin/listings', params, signal }),
  getListing: <T>(listingId: string) => apiRequest<T>({ url: `/admin/listings/${listingId}` }),
  approveListing: <T>(listingId: string, reviewId: string) =>
    apiRequest<T>({ url: `/admin/listings/${listingId}/approve`, method: 'PUT', data: { reviewId } }),
  rejectListing: <T>(listingId: string, reviewId: string, reason: string) =>
    apiRequest<T>({ url: `/admin/listings/${listingId}/reject`, method: 'PUT', data: { reviewId, reason } }),
  hideListing: <T>(listingId: string, reason: string) =>
    apiRequest<T>({ url: `/admin/listings/${listingId}/hide`, method: 'PUT', data: { reason } }),
  deleteCommunityPost: (postId: string) =>
    apiRequest<void>({ url: `/admin/community/posts/${postId}`, method: 'DELETE' }),
  togglePinCommunityPost: <T>(postId: string) =>
    apiRequest<T>({ url: `/admin/community/posts/${postId}/pin`, method: 'PATCH' }),
  deleteCommunityChannel: (channelId: string) =>
    apiRequest<void>({ url: `/admin/community/channels/${channelId}`, method: 'DELETE' }),
  createCommunityChannel: <T>(payload: {
    name: string;
    description: string;
    categoryName: string;
  }) =>
    apiRequest<T>({
      url: '/admin/community/channels',
      method: 'POST',
      data: payload,
    }),
  createCategory: <T>(payload: CategoryUpsertPayload) =>
    apiRequest<T>({ url: '/categories', method: 'POST', data: payload }),
  updateCategory: <T>(categoryId: number, payload: CategoryUpsertPayload) =>
    apiRequest<T>({ url: `/categories/${categoryId}`, method: 'PUT', data: payload }),
  reorderCategories: (payload: CategoryReorderPayload) =>
    apiRequest<void>({ url: '/categories/reorder', method: 'PUT', data: payload }),
  deleteCategory: (categoryId: number) =>
    apiRequest<void>({ url: `/categories/${categoryId}`, method: 'DELETE' }),
};
