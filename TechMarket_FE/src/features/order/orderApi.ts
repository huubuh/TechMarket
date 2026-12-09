import { apiRequest } from '@/services/axiosClient';

export interface CreateOrderPayload {
  listingId: string;
  quantity: number;
  receiverName: string;
  receiverPhone: string;
  shippingAddress: string;
  shippingCity?: string;
  shippingDistrict?: string;
  shippingWard?: string;
  shippingMethod?: 'COD' | 'IN_PERSON';
  paymentMethod?: 'COD' | 'BANK_TRANSFER';
  buyerNote?: string;
}

export interface OrderItemData {
  id: number;
  orderCode: string;
  buyer: {
    id: string;
    fullName: string;
    email: string;
    phone: string;
    avatarUrl?: string;
  };
  seller: {
    id: string;
    fullName: string;
    phone: string;
    avatarUrl?: string;
  };
  listing: {
    id: string;
    title: string;
    price: number;
    primaryImageUrl?: string;
    itemCondition?: string;
  };
  quantity: number;
  price: number;
  totalAmount: number;
  shippingFee: number;
  receiverName: string;
  receiverPhone: string;
  shippingAddress: string;
  shippingCity?: string;
  shippingDistrict?: string;
  shippingWard?: string;
  shippingMethod: 'COD' | 'IN_PERSON';
  paymentMethod: 'COD' | 'BANK_TRANSFER';
  buyerNote?: string;
  status: 'PENDING' | 'CONFIRMED' | 'SHIPPING' | 'COMPLETED' | 'CANCELLED';
  createdAt: string;
  updatedAt: string;
}

export const orderApi = {
  createOrder: <T = OrderItemData>(payload: CreateOrderPayload) =>
    apiRequest<T>({
      url: '/orders',
      method: 'POST',
      data: payload,
    }),

  getBoughtOrders: <T>(params?: Record<string, string>) =>
    apiRequest<T>({
      url: '/orders/bought',
      params,
    }),

  getSoldOrders: <T>(params?: Record<string, string>) =>
    apiRequest<T>({
      url: '/orders/sold',
      params,
    }),

  getOrder: <T>(id: number | string) =>
    apiRequest<T>({
      url: `/orders/${id}`,
    }),

  updateOrderStatus: <T>(id: number | string, status: string) =>
    apiRequest<T>({
      url: `/orders/${id}/status`,
      method: 'PATCH',
      data: { status },
    }),
};
