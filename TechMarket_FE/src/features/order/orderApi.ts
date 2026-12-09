import { apiRequest } from '@/services/axiosClient';

/**
 * The backend order module is not present yet, but this keeps the frontend
 * contract in one feature API instead of embedding sample orders in a page.
 */
export const orderApi = {
  getBoughtOrders: <T>(params?: Record<string, string>) =>
    apiRequest<T>({
      url: '/orders/bought',
      params,
    }),
};
