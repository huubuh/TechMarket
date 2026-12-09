import { apiRequest } from '@/services/axiosClient';

export const adminApi = {
  getStats: <T>() => apiRequest<T>({ url: '/admin/stats' }),
  getUsers: <T>(keyword = '') =>
    apiRequest<T>({ url: '/admin/users', params: keyword ? { keyword } : undefined }),
  getSellerRequests: <T>() =>
    apiRequest<T>({ url: '/admin/seller-requests', params: { size: 50 } }),
  getReports: <T>() =>
    apiRequest<T>({ url: '/admin/reports', params: { size: 50 } }),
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
  deleteListing: (listingId: string) =>
    apiRequest<void>({ url: `/admin/listings/${listingId}`, method: 'DELETE' }),
  deleteCommunityPost: (postId: string) =>
    apiRequest<void>({ url: `/admin/community/posts/${postId}`, method: 'DELETE' }),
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
};
