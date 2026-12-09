import { Package } from 'lucide-react';
import { Button } from '@/components/ui/button';
import OrderActionButtons from '@/features/order/components/OrderActionButtons';
import OrderDetails from '@/features/order/components/OrderDetails';
import type { OrderItemData, OrderStatus } from '@/features/order/services/orderApi';

interface OrderCardProps {
  order: OrderItemData;
  isSeller: boolean;
  isExpanded: boolean;
  statusLabel: string;
  pendingOrderIds: ReadonlySet<number>;
  detailOrder?: OrderItemData;
  detailIsLoading: boolean;
  detailError: string | null;
  onUpdate: (order: OrderItemData, status: OrderStatus) => Promise<void>;
  onToggleDetails: (orderId: number, isExpanded: boolean) => void;
}

export default function OrderCard({
  order,
  isSeller,
  isExpanded,
  statusLabel,
  pendingOrderIds,
  detailOrder,
  detailIsLoading,
  detailError,
  onUpdate,
  onToggleDetails,
}: OrderCardProps) {
  const otherParty = isSeller ? order.buyer : order.seller;

  return (
    <article className="rounded-xl border border-slate-200 p-4 transition hover:border-slate-300">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 gap-3">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-slate-100">
            {order.listing.primaryImageUrl
              ? <img src={order.listing.primaryImageUrl} alt="" className="h-full w-full object-cover" />
              : <Package className="h-6 w-6 text-slate-400" />}
          </div>
          <div className="min-w-0 space-y-1">
            <p className="font-semibold">#{order.orderCode}</p>
            <p className="truncate text-sm text-slate-800">{order.listing.title}</p>
            <p className="text-xs text-slate-500">{otherParty.fullName} · {new Date(order.createdAt).toLocaleDateString('vi-VN')}</p>
            <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">{statusLabel}</span>
          </div>
        </div>
        <div className="flex flex-col items-end gap-2">
          <p className="font-semibold">{new Intl.NumberFormat('vi-VN').format(order.totalAmount)} ₫</p>
          <Button type="button" size="sm" variant="ghost" onClick={() => onToggleDetails(order.id, isExpanded)}>
            {isExpanded ? 'Ẩn chi tiết' : 'Xem chi tiết'}
          </Button>
        </div>
      </div>
      <OrderActionButtons
        order={order}
        isSeller={isSeller}
        isPending={pendingOrderIds.has(order.id)}
        onUpdate={onUpdate}
      />
      {isExpanded && (
        <OrderDetails
          order={detailOrder ?? order}
          isLoading={detailIsLoading}
          error={detailError}
        />
      )}
    </article>
  );
}
