import { apiRequest } from '@/services/axiosClient';

export type OrderScope = 'PERSONAL' | 'SHOP';
export type OrderMode = 'bought' | 'sold';
export type OrderStatus = 'PENDING' | 'CONFIRMED' | 'SHIPPING' | 'COMPLETED' | 'CANCELLED';
export type ShippingMethod = 'COD' | 'IN_PERSON';
export type PaymentMethod = 'COD' | 'BANK_TRANSFER';

export interface OrderPageData {
  content: OrderItemData[];
  number: number;
  size: number;
  totalElements: number;
  totalPages: number;
  last: boolean;
}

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
  offerId?: string;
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
    listingScope: OrderScope;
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
  shippingMethod: ShippingMethod;
  paymentMethod: PaymentMethod;
  buyerNote?: string;
  status: OrderStatus;
  reviewId?: string | null;
  canReview: boolean;
  createdAt: string;
  updatedAt: string;
}

export const orderApi = {
  createOrder: (payload: CreateOrderPayload) =>
    apiRequest<OrderItemData>({
      url: '/orders',
      method: 'POST',
      data: payload,
      actorScope: 'PERSONAL',
    }),

  getBoughtOrders: (params?: Record<string, string>) =>
    apiRequest<OrderPageData>({
      url: '/orders/bought',
      params,
      actorScope: 'PERSONAL',
    }),

  getSoldOrders: (params?: Record<string, string>) =>
    apiRequest<OrderPageData>({
      url: '/orders/sold',
      params,
      actorScope: params?.listingScope === 'SHOP' ? 'SHOP' : 'PERSONAL',
    }),

  getOrder: (id: number | string, actorScope: OrderScope = 'PERSONAL') =>
    apiRequest<OrderItemData>({ url: '/orders/' + id, actorScope }),

  updateOrderStatus: (id: number | string, status: OrderStatus, actorScope: OrderScope) =>
    apiRequest<OrderItemData>({
      url: `/orders/${id}/status`,
      method: 'PATCH',
      data: { status },
      actorScope,
    }),
};
