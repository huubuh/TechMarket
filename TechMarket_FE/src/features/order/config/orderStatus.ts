import type {
  OrderStatus,
  PaymentMethod,
  ShippingMethod,
} from '@/features/order/services/orderApi';

export const ORDER_PAGE_SIZE = 20;
export const ORDER_ANALYTICS_PAGE_SIZE = 50;

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  PENDING: 'Chờ xác nhận',
  CONFIRMED: 'Đã xác nhận',
  SHIPPING: 'Đang giao',
  COMPLETED: 'Hoàn tất',
  CANCELLED: 'Đã hủy',
};

export const ORDER_STATUS_OPTIONS: Array<{ value: OrderStatus | ''; label: string }> = [
  { value: '', label: 'Tất cả trạng thái' },
  ...Object.entries(ORDER_STATUS_LABELS).map(([value, label]) => ({
    value: value as OrderStatus,
    label,
  })),
];

export const SHIPPING_METHOD_LABELS: Record<ShippingMethod, string> = {
  COD: 'Giao hàng',
  IN_PERSON: 'Nhận trực tiếp',
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  COD: 'Thanh toán khi nhận hàng',
  BANK_TRANSFER: 'Chuyển khoản',
};
