import type {
  OrderActor,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  ShippingMethod,
} from '@/features/order/services/orderApi';
import type { StatusTone } from '@/components/ui/StatusBadge';

export const ORDER_PAGE_SIZE = 20;

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  AWAITING_PAYMENT: 'Chờ thanh toán',
  PENDING: 'Chờ xác nhận',
  CONFIRMED: 'Chờ lấy hàng',
  SHIPPING: 'Đang giao',
  DELIVERED: 'Đã giao',
  COMPLETED: 'Hoàn tất',
  CANCELLED: 'Đã hủy',
};

export const ORDER_STATUS_TONES: Record<OrderStatus, StatusTone> = {
  AWAITING_PAYMENT: 'warning',
  PENDING: 'warning',
  CONFIRMED: 'warning',
  SHIPPING: 'neutral',
  DELIVERED: 'success',
  COMPLETED: 'success',
  CANCELLED: 'danger',
};

export const ORDER_STATUS_TABS: Array<{ label: string; statuses: OrderStatus[] }> = [
  { label: 'Tất cả', statuses: [] },
  { label: 'Chờ thanh toán', statuses: ['AWAITING_PAYMENT'] },
  { label: 'Đang xử lý', statuses: ['PENDING', 'CONFIRMED'] },
  { label: 'Đang giao', statuses: ['SHIPPING'] },
  { label: 'Đã giao', statuses: ['DELIVERED', 'COMPLETED'] },
  { label: 'Đã hủy', statuses: ['CANCELLED'] },
];

export const CANCEL_REASONS = {
  buyer: [
    'Không còn nhu cầu mua',
    'Muốn đổi địa chỉ hoặc cách nhận hàng',
    'Tìm được nơi bán giá tốt hơn',
    'Đặt nhầm sản phẩm hoặc số lượng',
  ],
  seller: [
    'Sản phẩm đã hết hàng',
    'Sản phẩm đã bán ở nơi khác',
    'Không giao được tới khu vực của người mua',
    'Không liên lạc được với người mua',
  ],
} as const;

export const SHIPPING_METHOD_LABELS: Record<ShippingMethod, string> = {
  DELIVERY: 'Giao hàng',
  IN_PERSON: 'Nhận trực tiếp',
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  COD: 'Thanh toán khi nhận hàng',
  VNPAY: 'VNPay',
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  UNPAID: 'Chưa thanh toán',
  PAID: 'Đã thanh toán',
  REFUND_PENDING: 'Chờ hoàn tiền',
  REFUNDED: 'Đã hoàn tiền',
};

export const PAYMENT_STATUS_TONES: Record<PaymentStatus, StatusTone> = {
  UNPAID: 'neutral',
  PAID: 'success',
  REFUND_PENDING: 'warning',
  REFUNDED: 'success',
};

export const ORDER_ACTOR_LABELS: Record<OrderActor, string> = {
  BUYER: 'Người mua',
  SELLER: 'Người bán',
  SYSTEM: 'Hệ thống',
  PAYMENT_GATEWAY: 'VNPay',
  CARRIER: 'Đơn vị vận chuyển',
  ADMIN: 'Quản trị viên',
};

export const SHIPPING_PROVIDER_LABELS: Record<string, string> = {
  GHN: 'Giao Hàng Nhanh',
  MOCK: 'Vận chuyển giả lập',
};
