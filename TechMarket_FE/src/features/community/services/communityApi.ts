import { apiRequest } from '@/services/axiosClient';
import type { AxiosRequestConfig } from 'axios';
import type { CreateThreadPayload } from '../types';

const personalRequest = <T>(config: AxiosRequestConfig) =>
  apiRequest<T>({ ...config, actorScope: 'PERSONAL' });

export const communityApi = {
  getChannels: <T>() => personalRequest<T>({ url: '/community/channels' }),
  getThreads: <T>(channelId: string, size = 40) =>
    personalRequest<T>({
      url: `/community/channels/${channelId}/posts`,
      params: { size },
    }),
  createThread: <T>(payload: CreateThreadPayload) =>
    personalRequest<T>({ url: '/community/posts', method: 'POST', data: payload }),
  getThread: <T>(threadId: string) =>
    personalRequest<T>({ url: `/community/posts/${threadId}` }),
  getReplies: <T>(threadId: string) =>
    personalRequest<T>({ url: `/community/posts/${threadId}/comments` }),
  toggleLike: <T>(threadId: string) =>
    personalRequest<T>({ url: `/community/posts/${threadId}/like`, method: 'POST' }),
  createReply: <T>(threadId: string, content: string) =>
    personalRequest<T>({
      url: `/community/posts/${threadId}/comments`,
      method: 'POST',
      data: { content },
    }),
};
