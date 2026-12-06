import { apiRequest } from '@/services/axiosClient';
import type { CategoryReorderPayload, CategoryUpsertPayload, UserLockDuration } from '../types';

export interface AdminUserQueryParams {
  keyword?: string;
  role?: string;
  lockStatus?: string;
  verified?: boolean;
  page?: number;
  size?: number;
}

export const adminApi = {
  getStats: <T>(days?: 7 | 30) => apiRequest<T>({ url: '/admin/stats', params: days ? { days } : undefined }),
  getAiStats: <T>() => apiRequest<T>({ url: '/admin/ai-stats' }),
  getUsers: <T>(params?: string | AdminUserQueryParams) => {
    if (typeof params === 'string') {
      return apiRequest<T>({ url: '/admin/users', params: params ? { keyword: params } : undefined });
    }
    const cleanParams: Record<string, string | number | boolean> = {};
    if (params?.keyword?.trim()) cleanParams.keyword = params.keyword.trim();
    if (params?.role && params.role !== 'ALL') cleanParams.role = params.role;
    if (params?.lockStatus && params.lockStatus !== 'ALL') cleanParams.lockStatus = params.lockStatus;
    if (typeof params?.verified === 'boolean') cleanParams.verified = params.verified;
    if (typeof params?.page === 'number') cleanParams.page = params.page;
    if (typeof params?.size === 'number') cleanParams.size = params.size;
    return apiRequest<T>({ url: '/admin/users', params: cleanParams });
  },
  updateAdminPrivilege: <T>(userId: string, grantAdmin: boolean) =>
    apiRequest<T>({
      url: `/admin/users/${userId}/admin-privilege`,
      method: 'PUT',
      data: { grantAdmin },
    }),
  lockUser: <T>(userId: string, payload: { duration: UserLockDuration; reason: string }) =>
    apiRequest<T>({
      url: `/admin/users/${userId}/lock`,
      method: 'PUT',
      data: payload,
    }),
  unlockUser: <T>(userId: string) =>
    apiRequest<T>({
      url: `/admin/users/${userId}/unlock`,
      method: 'PUT',
    }),
  getSellerRequests: <T>(status?: string) =>
    apiRequest<T>({ url: '/admin/seller-requests', params: { size: 50, ...(status ? { status } : {}) } }),
  getSellerRequest: <T>(id: string) => apiRequest<T>({ url: `/admin/seller-requests/${id}` }),
  getShops: <T>(params?: { keyword?: string; status?: string; page?: number; size?: number }) => {
    const cleanParams: Record<string, string | number> = { size: params?.size ?? 50 };
    if (params?.keyword?.trim()) cleanParams.keyword = params.keyword.trim();
    if (params?.status && params.status !== 'ALL') cleanParams.status = params.status;
    if (typeof params?.page === 'number') cleanParams.page = params.page;
    return apiRequest<T>({ url: '/admin/shops', params: cleanParams });
  },
  suspendShop: <T>(shopId: string, reason: string) =>
    apiRequest<T>({
      url: `/admin/shops/${shopId}/suspend`,
      method: 'PUT',
      data: { reason },
    }),
  unsuspendShop: <T>(shopId: string) =>
    apiRequest<T>({
      url: `/admin/shops/${shopId}/unsuspend`,
      method: 'PUT',
    }),
  warnShop: <T>(shopId: string, reason: string) =>
    apiRequest<T>({
      url: `/admin/shops/${shopId}/warn`,
      method: 'POST',
      data: { reason },
    }),
  getReports: <T>(
    params?:
      | boolean
      | { status?: string; reason?: string; keyword?: string; page?: number; size?: number },
  ) => {
    if (typeof params === 'boolean' || params === undefined) {
      return apiRequest<T>({ url: '/admin/reports', params: { size: 50, pending: params } });
    }
    const cleanParams: Record<string, string | number> = { size: params.size ?? 50 };
    if (params.status && params.status !== 'ALL') cleanParams.status = params.status;
    if (params.reason && params.reason !== 'ALL') cleanParams.reason = params.reason;
    if (params.keyword?.trim()) cleanParams.keyword = params.keyword.trim();
    if (typeof params.page === 'number') cleanParams.page = params.page;
    return apiRequest<T>({ url: '/admin/reports', params: cleanParams });
  },
  getReportSummary: <T>() => apiRequest<T>({ url: '/admin/reports/summary' }),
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
  resolveReport: <T>(
    reportId: string,
    payload: string | { status: string; adminNote?: string; actionTaken?: string },
  ) =>
    apiRequest<T>({
      url: `/admin/reports/${reportId}/resolve`,
      method: 'PUT',
      data: typeof payload === 'string' ? { status: payload } : payload,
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
    categoryName?: string;
  }) =>
    apiRequest<T>({
      url: '/admin/community/channels',
      method: 'POST',
      data: payload,
    }),
  updateCommunityChannel: <T>(
    channelId: string,
    payload: {
      name: string;
      description: string;
    },
  ) =>
    apiRequest<T>({
      url: `/admin/community/channels/${channelId}`,
      method: 'PUT',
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
