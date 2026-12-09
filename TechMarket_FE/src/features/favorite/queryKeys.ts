export const favoriteQueryKeys = {
  all: ['favorites'] as const,
  ids: (userId: string) => ['favorites', 'ids', userId] as const,
  list: (userId: string, available: string, page: number) => ['favorites', 'list', userId, available, page] as const,
  counts: (userId: string) => ['favorites', 'list', userId, 'counts'] as const,
};
