import type { OrderItemData, PaymentMethod, ShippingMethod } from '@/features/order/services/orderApi';

export interface CartItemDto {
  id: string;
  listingId: string;
  title: string;
  price: number;
  quantity: number;
  availableStock: number;
  subtotal: number;
  primaryImageUrl?: string | null;
  categoryName?: string | null;
  categorySlug?: string | null;
  itemCondition?: string | null;
  city?: string | null;
  listingStatus: string;
  available: boolean;
  unavailableReason?: string | null;
  listingScope: 'PERSONAL' | 'SHOP';
  sellerId: string;
  sellerDisplayName: string;
  updatedAt?: string;
}

export interface CartSellerGroup {
  groupKey: string;
  sellerId: string;
  listingScope: 'PERSONAL' | 'SHOP';
  displayName: string;
  avatarUrl?: string | null;
  profileUrl: string;
  groupSubtotal: number;
  items: CartItemDto[];
}

export interface CartData {
  totalQuantity: number;
  distinctItems: number;
  availableItems: number;
  unavailableItems: number;
  availableSubtotal: number;
  groups: CartSellerGroup[];
}

export interface BatchAddCartResult {
  addedCount: number;
  updatedCount: number;
  skippedCount: number;
  skippedReasons: string[];
  cart: CartData;
}

export interface CartQuotePayload {
  cartItemIds: string[];
  addressId?: string;
  shippingMethod: ShippingMethod;
}

export interface CartQuoteResult {
  totalShippingFee: number;
  shippingFeeByItemId: Record<string, number>;
}

export interface CartCheckoutPayload {
  cartItemIds: string[];
  addressId?: string;
  shippingMethod: ShippingMethod;
  paymentMethod: PaymentMethod;
  buyerNote?: string;
}

export interface CartCheckoutResult {
  orderCount: number;
  itemsSubtotal: number;
  totalShippingFee: number;
  grandTotal: number;
  paymentMethod: PaymentMethod;
  orders: OrderItemData[];
}
