import { useCallback } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/features/auth/authStore';
import { shopService } from '@/features/shop/services/shopService';
import { shopQueryKeys } from '@/features/shop/queryKeys';
import type { ShopData } from '@/features/shop/types';
import { useActiveIdentityStore } from './activeIdentityStore';
import type { ShopResolution } from './scope';

export function useActiveIdentity() {
  const user = useAuthStore((state) => state.user);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const identityOwnerId = useActiveIdentityStore((state) => state.ownerId);
  const identityScope = useActiveIdentityStore((state) => state.scope);
  const queryClient = useQueryClient();
  const userId = user?.id ?? null;
  const scope = identityOwnerId === userId ? identityScope : 'PERSONAL';

  const shopQuery = useQuery({
    queryKey: shopQueryKeys.shop(userId ?? 'anonymous'),
    enabled: isAuthenticated && Boolean(userId) && scope === 'SHOP',
    queryFn: async () => (await shopService.getMyShop<ShopData>()).data ?? null,
    staleTime: 0,
  });

  const ensureShop = useCallback(async (): Promise<ShopResolution> => {
    if (!userId || !isAuthenticated) return 'missing';
    try {
      const shop = await queryClient.fetchQuery({
        queryKey: shopQueryKeys.shop(userId),
        queryFn: async () => (await shopService.getMyShop<ShopData>()).data ?? null,
        staleTime: 0,
      });
      if (!shop) return 'missing';
      return shop.status === 'SUSPENDED' ? 'suspended' : 'activated';
    } catch (error) {
      if (error instanceof Error && 'status' in error && error.status === 404) {
        return 'missing';
      }
      return 'error';
    }
  }, [isAuthenticated, queryClient, userId]);

  const shop = identityOwnerId === userId && scope === 'SHOP'
    ? shopQuery.data ?? null
    : null;

  return {
    shop,
    shopQuery,
    displayName: scope === 'SHOP' ? shop?.shopName ?? 'Cửa hàng' : user?.fullName ?? '',
    avatarUrl: scope === 'SHOP' ? shop?.avatarUrl ?? null : user?.avatarUrl ?? null,
    ensureShop,
  };
}
