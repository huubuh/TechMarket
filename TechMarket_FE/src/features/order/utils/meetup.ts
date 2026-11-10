import type { OrderItemData } from '../services/orderApi';

export function needsMeetup(order: OrderItemData) {
  return order.shippingMethod === 'IN_PERSON' && order.listing.listingScope === 'PERSONAL';
}
