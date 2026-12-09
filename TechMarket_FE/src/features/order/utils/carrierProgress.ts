import type { OrderItemData } from '../services/orderApi';

// Các trạng thái cho biết hàng đã rời tay người bán.
export const PICKED_STATUSES = ['picked', 'storing', 'transporting', 'sorting', 'delivering', 'money_collect_delivering'];
export const DELIVERING_STATUSES = ['delivering', 'money_collect_delivering'];

export function carrierReportedAt(order: OrderItemData, statuses: string[]) {
  return order.history?.find((entry) => entry.carrierStatus && statuses.includes(entry.carrierStatus))?.createdAt ?? null;
}

export function carrierReported(order: OrderItemData, statuses: string[]) {
  return carrierReportedAt(order, statuses) !== null;
}
