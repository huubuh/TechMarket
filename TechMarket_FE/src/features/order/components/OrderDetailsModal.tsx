import { Package, X } from 'lucide-react';

import { Modal } from '@/components/ui/antd';
import { Button } from '@/components/ui/button';
import OrderActionButtons from '@/features/order/components/OrderActionButtons';
import OrderDetails from '@/features/order/components/OrderDetails';
import StatusBadge from '@/components/ui/StatusBadge';
import { ORDER_STATUS_LABELS, ORDER_STATUS_TONES } from '@/features/order/config/orderStatus';
import type { OrderItemData, OrderMode, OrderStatus } from '@/features/order/services/orderApi';

interface OrderDetailsModalProps {
  order?: OrderItemData;
  mode: OrderMode;
  pendingOrderIds: ReadonlySet<number>;
  isLoading: boolean;
  error: string | null;
  onUpdate: (order: OrderItemData, status: OrderStatus) => Promise<void>;
  onClose: () => void;
}

export default function OrderDetailsModal({
  order,
  mode,
  pendingOrderIds,
  isLoading,
  error,
  onUpdate,
  onClose,
}: OrderDetailsModalProps) {
  return (
    <Modal
      open
      centered
      onCancel={onClose}
      width={960}
      title={null}
      footer={null}
      closable={false}
      styles={{ container: { padding: 0, overflow: 'hidden' }, body: { padding: 0 } }}
    >
      <div className="flex max-h-[88vh] flex-col">
        <header className="flex items-center justify-between gap-4 border-b border-slate-200 px-6 py-4">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-slate-50">
              <Package className="h-5 w-5 text-slate-600" />
            </div>
            <div className="min-w-0">
              <p className="flex flex-wrap items-baseline gap-x-2 truncate">
                <span className="truncate font-semibold text-slate-900">{order?.listing.title ?? 'Chi tiết đơn hàng'}</span>
                {order && <span className="text-xs text-slate-400">#{order.orderCode}</span>}
              </p>
              {order && (
                <p className="flex items-center gap-2 text-xs text-slate-500">
                  <StatusBadge tone={ORDER_STATUS_TONES[order.status]}>{ORDER_STATUS_LABELS[order.status]}</StatusBadge>
                  <span>· {new Date(order.createdAt).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' })}</span>
                </p>
              )}
            </div>
          </div>
          <Button type="button" variant="outline" size="icon" aria-label="Đóng" className="rounded-full" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </header>

        <div className="flex-1 overflow-y-auto bg-slate-50 px-6 py-5">
          <OrderDetails order={order} isLoading={isLoading} error={error} />
        </div>

        <footer className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-200 px-6 py-3">
          {order && (
            <OrderActionButtons
              order={order}
              isSeller={mode === 'sold'}
              isPending={pendingOrderIds.has(order.id)}
              onUpdate={onUpdate}
              inline
            />
          )}
          <Button type="button" variant="outline" size="sm" className="rounded-full px-5" onClick={onClose}>Đóng</Button>
        </footer>
      </div>
    </Modal>
  );
}
