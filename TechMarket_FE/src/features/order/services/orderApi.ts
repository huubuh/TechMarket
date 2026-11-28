import { apiRequest } from '@/services/axiosClient';

export type OrderScope = 'PERSONAL' | 'SHOP';
export type OrderMode = 'bought' | 'sold';
export type OrderStatus =
  | 'AWAITING_PAYMENT'
  | 'PENDING'
  | 'CONFIRMED'
  | 'SHIPPING'
  | 'DELIVERED'
  | 'COMPLETED'
  | 'CANCELLED';
export type ShippingMethod = 'DELIVERY' | 'IN_PERSON';
export type PaymentMethod = 'COD' | 'VNPAY';
export type PaymentStatus = 'UNPAID' | 'PAID' | 'REFUND_PENDING' | 'REFUNDED';
export type OrderActor = 'BUYER' | 'SELLER' | 'SYSTEM' | 'PAYMENT_GATEWAY' | 'CARRIER' | 'ADMIN';
export type SimulatedShippingStatus = 'picking' | 'delivering' | 'delivered' | 'returned';

export interface OrderHistoryEntry {
  toStatus: OrderStatus;
  actor: OrderActor;
  note?: string | null;
  carrierStatus?: string | null;
  createdAt: string;
}

export interface OrderStatusCount {
  status: OrderStatus;
  count: number;
}

export interface OrderAmountTotal {
  amount: number;
  count: number;
}

export type SellerDashboardPeriod = 7 | 30 | 90;

export interface SellerDailyRevenue {
  date: string;
  amount: number;
  orders: number;
}

export interface SellerTopListing {
  listingId: string;
  title: string | null;
  imageUrl: string | null;
  viewCount: number;
  quantity: number;
  amount: number;
  orders: number;
}

export interface SellerCategoryRevenue {
  name: string;
  amount: number;
  orders: number;
}

export interface SellerRating {
  average: number;
  count: number;
  /** Số lượt theo mức sao, phần tử đầu là 1 sao. */
  stars: number[];
}

export interface SellerDashboard {
  days: SellerDashboardPeriod;
  from: string;
  to: string;
  completed: OrderAmountTotal;
  previousRevenue: number;
  processing: OrderAmountTotal;
  rating: SellerRating;
  daily: SellerDailyRevenue[];
  categories: SellerCategoryRevenue[];
  statusCounts: OrderStatusCount[];
  topListings: SellerTopListing[];
}

export interface PaymentResult {
  orderId: number;
  orderCode: string;
  paid: boolean;
}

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
  addressId?: string;
  shippingMethod: ShippingMethod;
  paymentMethod: PaymentMethod;
  buyerNote?: string;
  offerId?: string;
}

export interface MeetupPayload {
  location: string;
  meetupAt: string;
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
  paymentStatus: PaymentStatus;
  paymentDeadline?: string | null;
  paidAt?: string | null;
  paymentTransactionNo?: string | null;
  refundRequestedAt?: string | null;
  refundedAt?: string | null;
  refundReference?: string | null;
  shippingProvider?: string | null;
  trackingCode?: string | null;
  expectedDeliveryAt?: string | null;
  deliveredAt?: string | null;
  meetupLocation?: string | null;
  meetupAt?: string | null;
  handoverCode?: string | null;
  history?: OrderHistoryEntry[] | null;
  shippingSimulatorEnabled: boolean;
  reviewId?: string | null;
  canReview: boolean;
  allowedActions: OrderStatus[];
  createdAt: string;
  updatedAt: string;
}

export const orderApi = {
  quoteOrderAddress: (id: number, addressId: string) =>
    apiRequest<{ shippingFee: number }>({
      url: `/orders/${id}/address-quote`, method: 'POST', data: { addressId }, actorScope: 'PERSONAL',
    }),
  updateOrderInfo: (id: number, data: { addressId?: string; buyerNote: string; expectedShippingFee?: number }) =>
    apiRequest<OrderItemData>({
      url: `/orders/${id}/info`, method: 'PATCH', data, actorScope: 'PERSONAL',
    }),
  createOrder: (payload: CreateOrderPayload, idempotencyKey: string) =>
    apiRequest<OrderItemData>({
      url: '/orders',
      method: 'POST',
      data: payload,
      headers: { 'Idempotency-Key': idempotencyKey },
      actorScope: 'PERSONAL',
    }),

  quoteShipping: (payload: CreateOrderPayload) =>
    apiRequest<{ shippingFee: number }>({
      url: '/orders/shipping-quote',
      method: 'POST',
      data: payload,
      actorScope: 'PERSONAL',
    }),

  createVnPayUrl: (orderId: number) =>
    apiRequest<{ paymentUrl: string }>({
      url: `/payments/vnpay/orders/${orderId}`,
      method: 'POST',
      actorScope: 'PERSONAL',
    }),

  confirmVnPayReturn: (params: Record<string, string>) =>
    apiRequest<PaymentResult>({
      url: '/payments/vnpay/return',
      method: 'POST',
      data: params,
      actorScope: 'PERSONAL',
    }),

  getBoughtStatusCounts: () =>
    apiRequest<OrderStatusCount[]>({ url: '/orders/bought/status-counts', actorScope: 'PERSONAL' }),

  getSoldStatusCounts: (scope: OrderScope) =>
    apiRequest<OrderStatusCount[]>({
      url: '/orders/sold/status-counts',
      params: { listingScope: scope },
      actorScope: scope,
    }),

  getSellerDashboard: (scope: OrderScope, days: SellerDashboardPeriod, shippingMethod?: ShippingMethod) =>
    apiRequest<SellerDashboard>({
      url: '/orders/sold/dashboard',
      params: { listingScope: scope, days, shippingMethod },
      actorScope: scope,
    }),

  simulateShipping: (orderId: number, status: SimulatedShippingStatus, actorScope: OrderScope) =>
    apiRequest<void>({
      url: `/shipping/orders/${orderId}/simulate`,
      method: 'POST',
      data: { status },
      actorScope,
    }),

  getBoughtOrders: (params?: Record<string, string>, signal?: AbortSignal) =>
    apiRequest<OrderPageData>({
      url: '/orders/bought',
      params,
      signal,
      actorScope: 'PERSONAL',
    }),

  getSoldOrders: (params?: Record<string, string>, signal?: AbortSignal) =>
    apiRequest<OrderPageData>({
      url: '/orders/sold',
      params,
      signal,
      actorScope: params?.listingScope === 'SHOP' ? 'SHOP' : 'PERSONAL',
    }),

  getOrder: (id: number | string, actorScope: OrderScope = 'PERSONAL') =>
    apiRequest<OrderItemData>({ url: '/orders/' + id, actorScope }),

  updateOrderStatus: (id: number | string, status: OrderStatus, actorScope: OrderScope, reason?: string, meetup?: MeetupPayload) =>
    apiRequest<OrderItemData>({
      url: `/orders/${id}/status`,
      method: 'PATCH',
      data: { status, reason, meetupLocation: meetup?.location, meetupAt: meetup?.meetupAt },
      actorScope,
    }),
  confirmHandover: (id: number, code: string, actorScope: OrderScope) =>
    apiRequest<OrderItemData>({
      url: `/orders/${id}/handover`,
      method: 'POST',
      data: { code },
      actorScope,
    }),
  updateMeetup: (id: number, meetup: MeetupPayload, actorScope: OrderScope) =>
    apiRequest<OrderItemData>({
      url: `/orders/${id}/meetup`,
      method: 'PATCH',
      data: meetup,
      actorScope,
    }),
};
