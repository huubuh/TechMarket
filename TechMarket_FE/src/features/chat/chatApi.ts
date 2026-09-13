import { apiRequest } from '@/services/axiosClient';
import type { SendMessagePayload } from './types';

export const chatApi = {
  createConversation: <T>(partnerId: string, listingId?: string | null) =>
    apiRequest<T>({
      url: '/chat/conversations',
      method: 'POST',
      params: { partnerId, ...(listingId ? { listingId } : {}) },
    }),
  getConversations: <T>() => apiRequest<T>({ url: '/chat/conversations' }),
  getMessages: <T>(conversationId: string) =>
    apiRequest<T>({
      url: `/chat/conversations/${conversationId}/messages`,
      params: { size: 50 },
    }),
  sendMessage: <T>(payload: SendMessagePayload) =>
    apiRequest<T>({ url: '/chat/send', method: 'POST', data: payload }),
};
