import { Loader2, Truck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { OrderItemData, OrderStatus } from '@/features/order/services/orderApi';

interface OrderActionButtonsProps {
  order: OrderItemData;
  isSeller: boolean;
  isPending: boolean;
  onUpdate: (order: OrderItemData, status: OrderStatus) => Promise<void>;
  inline?: boolean;
}

export default function OrderActionButtons({ order, isSeller, isPending, onUpdate, inline = false }: OrderActionButtonsProps) {
  // Backend quyết định thao tác nào hợp lệ; ở đây chỉ đặt tên nút.
  const labels: Partial<Record<OrderStatus, string>> = {
    CONFIRMED: 'Xác nhận đơn',
    SHIPPING: 'Tạo vận đơn & giao hàng',
    COMPLETED: 'Đã nhận hàng',
    CANCELLED: isSeller && order.status === 'PENDING' ? 'Từ chối đơn' : 'Hủy đơn',
  };
  const allowed = order.allowedActions ?? [];
  const actions = (Object.keys(labels) as OrderStatus[])
    .filter((status) => allowed.includes(status))
    .map((status) => ({ status, label: labels[status]! }));
  if (actions.length === 0) return null;

  return (
    <div className={inline ? 'flex flex-wrap justify-end gap-2' : 'mt-3 flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-3'}>
      {actions.map((action) => (
        <Button
          key={action.status}
          size="sm"
          variant={action.status === 'CANCELLED' ? 'destructive' : 'default'}
          disabled={isPending}
          onClick={() => void onUpdate(order, action.status)}
          className="rounded-full px-5"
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
