import { apiRequest } from '@/services/axiosClient';

export interface NotificationItem {
  id: number;
  title: string;
  message: string;
  type: 'ORDER_CREATED' | 'ORDER_STATUS_CHANGED' | 'NEW_MESSAGE' | 'SYSTEM' | 'LISTING_APPROVED' | 'LISTING_REJECTED' | 'LISTING_HIDDEN';
  targetUrl?: string;
  isRead: boolean;
  createdAt: string;
}

export const notificationApi = {
  getNotifications: <T>(params?: { page?: number; size?: number }) =>
    apiRequest<T>({
      url: '/notifications',
      params,
    }),

  getUnreadCount: <T>() =>
    apiRequest<T>({
      url: '/notifications/unread-count',
    }),

  markAsRead: <T>(id: number | string) =>
    apiRequest<T>({
      url: `/notifications/${id}/read`,
      method: 'PATCH',
    }),

  markAllAsRead: <T>() =>
    apiRequest<T>({
      url: '/notifications/read-all',
      method: 'PATCH',
    }),

  updateFcmToken: <T>(fcmToken: string) =>
    apiRequest<T>({
      url: '/notifications/fcm-token',
      method: 'POST',
      data: { fcmToken },
    }),
};
