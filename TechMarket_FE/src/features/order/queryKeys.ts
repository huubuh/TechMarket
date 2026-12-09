export const orderQueryKeys = {
  all: ['orders'] as const,
  bought: (userId: string) => ['orders', 'bought', userId] as const,
  sold: (userId: string, scope: 'PERSONAL' | 'SHOP') => ['orders', 'sold', userId, scope] as const,
  detail: (userId: string, id: string, mode: 'bought' | 'sold', scope: 'PERSONAL' | 'SHOP') =>
    ['orders', 'detail', userId, id, mode, scope] as const,
};
