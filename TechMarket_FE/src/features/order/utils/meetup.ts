import type { OrderItemData } from '../services/orderApi';

export function needsMeetup(order: OrderItemData) {
  return order.shippingMethod === 'IN_PERSON' && order.listing.listingScope === 'PERSONAL';
}

// Quá giờ hẹn mà chưa xác nhận giao nhận.
export function isMeetupOverdue(order: OrderItemData) {
  return order.status === 'CONFIRMED' && !!order.meetupAt && new Date(order.meetupAt).getTime() < Date.now();
}
