import OrderActionButtons from '@/features/order/components/OrderActionButtons';
import OrderDetails from '@/features/order/components/OrderDetails';
import type { OrderItemData, OrderMode, OrderStatus } from '@/features/order/services/orderApi';
import { Button } from '@/components/ui/button';

interface OrderDetailsPanelProps {
  orderId: string;
  order?: OrderItemData;
  mode: OrderMode;
  pendingOrderIds: ReadonlySet<number>;
  isLoading: boolean;
  error: string | null;
  onUpdate: (order: OrderItemData, status: OrderStatus) => Promise<void>;
  onClose: () => void;
}

export default function OrderDetailsPanel({
  orderId,
  order,
  mode,
  pendingOrderIds,
  isLoading,
  error,
  onUpdate,
  onClose,
}: OrderDetailsPanelProps) {
  return (
    <section className="rounded-xl border border-slate-200 p-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-semibold">Đơn hàng #{orderId}</h2>
        <Button size="sm" variant="ghost" onClick={onClose}>Ẩn chi tiết</Button>
      </div>
      {order && (
        <OrderActionButtons
          order={order}
          isSeller={mode === 'sold'}
          isPending={pendingOrderIds.has(order.id)}
          onUpdate={onUpdate}
        />
      )}
      <OrderDetails order={order} isLoading={isLoading} error={error} />
    </section>
  );
}
