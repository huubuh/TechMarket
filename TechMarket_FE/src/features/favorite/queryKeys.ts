export const favoriteQueryKeys = {
  all: ['favorites'] as const,
  ids: (userId: string) => ['favorites', 'ids', userId] as const,
  list: (userId: string, page: number) => ['favorites', 'list', userId, page] as const,
};
