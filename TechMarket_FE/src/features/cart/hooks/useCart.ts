import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/features/auth/authStore';
import { cartApi } from '../services/cartApi';
import type { CartCheckoutPayload, CartData } from '../types';

export const cartQueryKeys = {
  all: ['cart'] as const,
  detail: (userId: string) => ['cart', 'detail', userId] as const,
  count: (userId: string) => ['cart', 'count', userId] as const,
};

export function useCartCount() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const userId = useAuthStore((state) => state.user?.id ?? 'anonymous');

  return useQuery({
    queryKey: cartQueryKeys.count(userId),
    enabled: isAuthenticated && Boolean(userId !== 'anonymous'),
    staleTime: 30_000,
    queryFn: async () => {
      const response = await cartApi.getCount();
      return Number(response.data ?? 0);
    },
  });
}

export function useCart() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const userId = useAuthStore((state) => state.user?.id ?? 'anonymous');

  return useQuery({
    queryKey: cartQueryKeys.detail(userId),
    enabled: isAuthenticated && Boolean(userId !== 'anonymous'),
    staleTime: 15_000,
    queryFn: async () => {
      const response = await cartApi.getCart();
      return response.data;
    },
  });
}

export function useCartMutations() {
  const queryClient = useQueryClient();
  const userId = useAuthStore((state) => state.user?.id ?? 'anonymous');

  const syncCartCache = (cart?: CartData | null) => {
    if (cart) {
      queryClient.setQueryData(cartQueryKeys.detail(userId), cart);
      queryClient.setQueryData(cartQueryKeys.count(userId), cart.totalQuantity);
    } else {
      void queryClient.invalidateQueries({ queryKey: cartQueryKeys.all });
    }
  };

  const addItem = useMutation({
    mutationFn: ({ listingId, quantity = 1 }: { listingId: string; quantity?: number }) =>
      cartApi.addItem(listingId, quantity),
    onSuccess: (res) => syncCartCache(res.data),
  });

  const addItemsBatch = useMutation({
    mutationFn: (items: Array<{ listingId: string; quantity?: number }>) =>
      cartApi.addItemsBatch(items),
    onSuccess: (res) => syncCartCache(res.data?.cart),
  });

  const updateQuantity = useMutation({
    mutationFn: ({ itemId, quantity }: { itemId: string; quantity: number }) =>
      cartApi.updateQuantity(itemId, quantity),
    onSuccess: (res) => syncCartCache(res.data),
  });

  const removeItem = useMutation({
    mutationFn: (itemId: string) => cartApi.removeItem(itemId),
    onSuccess: (res) => syncCartCache(res.data),
  });

  const removeUnavailable = useMutation({
    mutationFn: () => cartApi.removeUnavailable(),
    onSuccess: (res) => syncCartCache(res.data),
  });

  const clearCart = useMutation({
    mutationFn: () => cartApi.clearCart(),
    onSuccess: (res) => syncCartCache(res.data),
  });

  const checkout = useMutation({
    mutationFn: ({
      payload,
      idempotencyKey,
    }: {
      payload: CartCheckoutPayload;
      idempotencyKey: string;
    }) => cartApi.checkout(payload, idempotencyKey),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: cartQueryKeys.all });
    },
  });

  return {
    addItem,
    addItemsBatch,
    updateQuantity,
    removeItem,
    removeUnavailable,
    clearCart,
    checkout,
  };
}
