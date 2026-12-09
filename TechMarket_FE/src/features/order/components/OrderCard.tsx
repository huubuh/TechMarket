import { Package, Star, Truck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import StatusBadge from '@/components/ui/StatusBadge';
import { ORDER_STATUS_LABELS, ORDER_STATUS_TONES } from '@/features/order/config/orderStatus';
import OrderActionButtons from '@/features/order/components/OrderActionButtons';
import type { OrderItemData, OrderStatus } from '@/features/order/services/orderApi';

interface OrderCardProps {
  order: OrderItemData;
  isSeller: boolean;
  pendingOrderIds: ReadonlySet<number>;
  onUpdate: (order: OrderItemData, status: OrderStatus) => Promise<void>;
  onOpenDetails: (orderId: number) => void;
  onPrefetch: (orderId: number) => void;
}

export default function OrderCard({
  order,
  isSeller,
  pendingOrderIds,
  onUpdate,
  onOpenDetails,
  onPrefetch,
}: OrderCardProps) {
  const otherParty = isSeller ? order.buyer : order.seller;
  const open = () => onOpenDetails(order.id);
  // Nút chính cho người mua theo trạng thái đơn.
  const buyerShortcut = isSeller ? null
    : order.status === 'SHIPPING' ? { label: 'Theo dõi đơn', icon: <Truck className="h-4 w-4" /> }
      : order.status === 'COMPLETED' && order.canReview && !order.reviewId ? { label: 'Đánh giá', icon: <Star className="h-4 w-4" /> }
        : null;

  return (
    <article
      role="button"
      tabIndex={0}
      aria-label={`Xem chi tiết đơn #${order.orderCode}`}
      onClick={open}
      onKeyDown={(event) => {
        if (event.target !== event.currentTarget) return;
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          open();
        }
      }}
      onMouseEnter={() => onPrefetch(order.id)}
      className="-mx-3 cursor-pointer rounded-[12px] px-3 py-4 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-600/30"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 gap-4">
          <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-100 bg-slate-50">
            {order.listing.primaryImageUrl
              ? <img src={order.listing.primaryImageUrl} alt="" loading="lazy" className="h-full w-full object-cover" />
              : <Package className="h-7 w-7 text-slate-400" />}
          </div>
          <div className="min-w-0 space-y-1">
            <p className="font-semibold text-slate-900">#{order.orderCode}</p>
            <p className="truncate text-sm text-slate-800">{order.listing.title}</p>
            <p className="text-xs text-slate-500">
              {isSeller ? 'Người mua' : 'Người bán'}: {otherParty.fullName} · {new Date(order.createdAt).toLocaleDateString('vi-VN')}
            </p>
            <StatusBadge tone={ORDER_STATUS_TONES[order.status]}>
              {ORDER_STATUS_LABELS[order.status]}
            </StatusBadge>
          </div>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-3">
          <p className="font-semibold text-slate-900">{new Intl.NumberFormat('vi-VN').format(order.totalAmount)}đ</p>
          <div className="flex flex-wrap justify-end gap-2" onClick={(event) => event.stopPropagation()}>
            <OrderActionButtons
              order={order}
              isSeller={isSeller}
              isPending={pendingOrderIds.has(order.id)}
              onUpdate={onUpdate}
              inline
            />
            {buyerShortcut && (
              <Button type="button" size="sm" className="rounded-full px-5" onClick={open}>
                {buyerShortcut.icon}{buyerShortcut.label}
              </Button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
