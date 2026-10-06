import { Loader2, Truck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { OrderItemData, OrderStatus } from '@/features/order/services/orderApi';

interface OrderActionButtonsProps {
  order: OrderItemData;
  isSeller: boolean;
  isPending: boolean;
  onUpdate: (order: OrderItemData, status: OrderStatus) => Promise<void>;
}

export default function OrderActionButtons({ order, isSeller, isPending, onUpdate }: OrderActionButtonsProps) {
  const actions: Array<{ status: OrderStatus; label: string }> = [];
  if (order.status === 'PENDING') actions.push({ status: 'CANCELLED', label: isSeller ? 'Từ chối đơn' : 'Hủy đơn' });
  if (order.status === 'CONFIRMED') actions.push({ status: 'CANCELLED', label: 'Hủy đơn' });
  if (isSeller && order.status === 'PENDING') actions.unshift({ status: 'CONFIRMED', label: 'Xác nhận đơn' });
  if (isSeller && order.status === 'CONFIRMED' && order.shippingMethod !== 'IN_PERSON') {
    actions.unshift({ status: 'SHIPPING', label: 'Đánh dấu đang giao' });
  }
  if (!isSeller && (order.status === 'SHIPPING'
    || (order.status === 'CONFIRMED' && order.shippingMethod === 'IN_PERSON'))) {
    actions.push({ status: 'COMPLETED', label: 'Đã nhận hàng' });
  }
  if (actions.length === 0) return null;

  return (
    <div className="mt-3 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
      {actions.map((action) => (
        <Button
          key={action.status}
          size="sm"
          variant={action.status === 'CANCELLED' ? 'destructive' : 'default'}
          disabled={isPending}
          onClick={() => void onUpdate(order, action.status)}
        >
          {isPending
            ? <Loader2 className="h-4 w-4 animate-spin" />
            : action.status === 'SHIPPING' ? <Truck className="h-4 w-4" /> : null}
          {action.label}
        </Button>
      ))}
    </div>
  );
}
