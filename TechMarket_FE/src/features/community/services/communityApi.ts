import { apiRequest } from '@/services/axiosClient';
import type { AxiosRequestConfig } from 'axios';
import type { CommunitySort, CreatePostPayload } from '../types';

const personalRequest = <T>(config: AxiosRequestConfig) =>
  apiRequest<T>({ ...config, actorScope: 'PERSONAL' });

export interface GetCommunityPostsParams {
  channelId?: string;
  keyword?: string;
  sort?: CommunitySort;
  page?: number;
  size?: number;
}

export const communityApi = {
  getChannels: <T>() => personalRequest<T>({ url: '/community/channels' }),
  getPosts: <T>(params: GetCommunityPostsParams = {}) =>
    personalRequest<T>({
      url: '/community/posts',
      params: {
        ...(params.channelId ? { channelId: params.channelId } : {}),
        ...(params.keyword?.trim() ? { keyword: params.keyword.trim() } : {}),
        sort: params.sort ?? 'latest',
        page: params.page ?? 0,
        size: params.size ?? 30,
      },
    }),
  getThreads: <T>(channelId: string, size = 40) =>
    personalRequest<T>({
      url: `/community/channels/${channelId}/posts`,
      params: { size },
    }),
  createThread: <T>(payload: CreatePostPayload) =>
    personalRequest<T>({ url: '/community/posts', method: 'POST', data: payload }),
  updatePost: <T>(postId: string, payload: CreatePostPayload) =>
    personalRequest<T>({ url: `/community/posts/${postId}`, method: 'PUT', data: payload }),
  deletePost: (postId: string) =>
    personalRequest<void>({ url: `/community/posts/${postId}`, method: 'DELETE' }),
  getThread: <T>(threadId: string) =>
    personalRequest<T>({ url: `/community/posts/${threadId}` }),
  getReplies: <T>(threadId: string) =>
    personalRequest<T>({ url: `/community/posts/${threadId}/comments` }),
  toggleLike: <T>(threadId: string) =>
    personalRequest<T>({ url: `/community/posts/${threadId}/like`, method: 'POST' }),
  createReply: <T>(threadId: string, content: string, parentCommentId?: string | null) =>
    personalRequest<T>({
      url: `/community/posts/${threadId}/comments`,
      method: 'POST',
      data: {
        content,
        ...(parentCommentId ? { parentCommentId } : {}),
      },
    }),
  updateComment: <T>(commentId: string, content: string) =>
    personalRequest<T>({
      url: `/community/comments/${commentId}`,
      method: 'PUT',
      data: { content },
    }),
  deleteComment: (commentId: string) =>
    personalRequest<void>({
      url: `/community/comments/${commentId}`,
      method: 'DELETE',
    }),
};
