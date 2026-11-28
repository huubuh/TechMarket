import type { CommunitySort } from './types';

export const communityQueryKeys = {
  all: ['community'] as const,
  threadsRoot: ['community', 'threads'] as const,
  channels: () => ['community', 'channels'] as const,
  posts: (params: {
    channelId?: string;
    keyword?: string;
    sort?: CommunitySort;
  }) => ['community', 'threads', params] as const,
  threads: (channelId: string) => ['community', 'threads', { channelId }] as const,
  thread: (threadId: string) => ['community', 'thread', threadId] as const,
  replies: (threadId: string) => ['community', 'replies', threadId] as const,
};
