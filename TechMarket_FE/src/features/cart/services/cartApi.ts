import { apiRequest } from '@/services/axiosClient';
import type {
  BatchAddCartResult,
  CartCheckoutPayload,
  CartCheckoutResult,
  CartData,
  CartQuotePayload,
  CartQuoteResult,
} from '../types';

export const cartApi = {
  getCart: () =>
    apiRequest<CartData>({
      url: '/cart',
      actorScope: 'PERSONAL',
    }),

  getCount: () =>
    apiRequest<number>({
      url: '/cart/count',
      actorScope: 'PERSONAL',
    }),

  addItem: (listingId: string, quantity = 1) =>
    apiRequest<CartData>({
      url: '/cart/items',
      method: 'POST',
      data: { listingId, quantity },
      actorScope: 'PERSONAL',
    }),

  addItemsBatch: (items: Array<{ listingId: string; quantity?: number }>) =>
    apiRequest<BatchAddCartResult>({
      url: '/cart/items/batch',
      method: 'POST',
      data: { items: items.map((item) => ({ listingId: item.listingId, quantity: item.quantity ?? 1 })) },
      actorScope: 'PERSONAL',
    }),

  updateQuantity: (itemId: string, quantity: number) =>
    apiRequest<CartData>({
      url: `/cart/items/${itemId}`,
      method: 'PUT',
      data: { quantity },
      actorScope: 'PERSONAL',
    }),

  removeItem: (itemId: string) =>
    apiRequest<CartData>({
      url: `/cart/items/${itemId}`,
      method: 'DELETE',
      actorScope: 'PERSONAL',
    }),

  removeUnavailable: () =>
    apiRequest<CartData>({
      url: '/cart/items/unavailable',
      method: 'DELETE',
      actorScope: 'PERSONAL',
    }),

  clearCart: () =>
    apiRequest<CartData>({
      url: '/cart',
      method: 'DELETE',
      actorScope: 'PERSONAL',
    }),

  quoteShipping: (payload: CartQuotePayload) =>
    apiRequest<CartQuoteResult>({
      url: '/cart/quote',
      method: 'POST',
      data: payload,
      actorScope: 'PERSONAL',
    }),

  checkout: (payload: CartCheckoutPayload, idempotencyKey: string) =>
    apiRequest<CartCheckoutResult>({
      url: '/cart/checkout',
      method: 'POST',
      data: payload,
      headers: { 'Idempotency-Key': idempotencyKey },
      actorScope: 'PERSONAL',
    }),
};
