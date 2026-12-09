import { apiRequest } from '@/services/axiosClient';

export type NotificationScope = 'PERSONAL' | 'SHOP';

export interface NotificationItem {
  id: number;
  title: string;
  message: string;
  type: 'ORDER_CREATED' | 'ORDER_STATUS_CHANGED' | 'NEW_MESSAGE' | 'SYSTEM' | 'LISTING_APPROVED' | 'LISTING_REJECTED' | 'LISTING_HIDDEN';
  targetUrl?: string;
  scope?: NotificationScope;
  isRead: boolean;
  createdAt: string;
}

export const notificationApi = {
  getNotifications: <T>(params?: { page?: number; size?: number; scope?: NotificationScope }) =>
    apiRequest<T>({
      url: '/notifications',
      params,
    }),

  getUnreadCount: <T>(scope?: NotificationScope) =>
    apiRequest<T>({
      url: '/notifications/unread-count',
      params: scope ? { scope } : undefined,
    }),

  markAsRead: <T>(id: number | string) =>
    apiRequest<T>({
      url: `/notifications/${id}/read`,
      method: 'PATCH',
    }),

  markAllAsRead: <T>(scope?: NotificationScope) =>
    apiRequest<T>({
      url: '/notifications/read-all',
      method: 'PATCH',
      params: scope ? { scope } : undefined,
    }),
};
