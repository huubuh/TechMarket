import { apiRequest } from '@/services/axiosClient';
import type { CreateThreadPayload } from './types';

export const communityApi = {
  getChannels: <T>() => apiRequest<T>({ url: '/community/channels' }),
  getThreads: <T>(channelId: string, size = 40) =>
    apiRequest<T>({
      url: `/community/channels/${channelId}/posts`,
      params: { size },
    }),
  createThread: <T>(payload: CreateThreadPayload) =>
    apiRequest<T>({ url: '/community/posts', method: 'POST', data: payload }),
  getThread: <T>(threadId: string) =>
    apiRequest<T>({ url: `/community/posts/${threadId}` }),
  getReplies: <T>(threadId: string) =>
    apiRequest<T>({ url: `/community/posts/${threadId}/comments` }),
  toggleLike: <T>(threadId: string) =>
    apiRequest<T>({ url: `/community/posts/${threadId}/like`, method: 'POST' }),
  createReply: <T>(threadId: string, content: string) =>
    apiRequest<T>({
      url: `/community/posts/${threadId}/comments`,
      method: 'POST',
      data: { content },
    }),
};
