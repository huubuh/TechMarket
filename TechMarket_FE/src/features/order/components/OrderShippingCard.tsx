import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Truck } from 'lucide-react';

import { Button } from '@/components/ui/button';
import OrderMeetupInfo from '@/features/order/components/OrderMeetupInfo';
import OrderSectionCard from '@/features/order/components/OrderSectionCard';
import { SHIPPING_PROVIDER_LABELS } from '@/features/order/config/orderStatus';
import { orderQueryKeys } from '@/features/order/queryKeys';
import { orderApi, type OrderItemData, type SimulatedShippingStatus } from '@/features/order/services/orderApi';
import { carrierReported, DELIVERING_STATUSES, PICKED_STATUSES } from '@/features/order/utils/carrierProgress';
import { formatTime } from '@/features/order/utils/orderFormatters';

const RETURNED_STEP = { status: 'returned' as SimulatedShippingStatus, label: 'Hoàn hàng' };

// Bước giả lập kế tiếp.
function nextCarrierStep(order: OrderItemData): { status: SimulatedShippingStatus; label: string } {
  if (carrierReported(order, DELIVERING_STATUSES)) return { status: 'delivered', label: 'Đã giao' };
  if (carrierReported(order, ['picking', ...PICKED_STATUSES])) return { status: 'delivering', label: 'Đang giao' };
  return { status: 'picking', label: 'Đang lấy hàng' };
}

export default function OrderShippingCard({ order, isSeller }: { order: OrderItemData; isSeller: boolean }) {
  const queryClient = useQueryClient();
  const simulateMutation = useMutation({
    mutationFn: async (status: SimulatedShippingStatus) => {
      const response = await orderApi.simulateShipping(order.id, status, order.listing.listingScope);
      if (!response.success) throw new Error(response.message || 'Không giả lập được trạng thái.');
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: orderQueryKeys.all }),
  });

  const delivery = order.shippingMethod === 'DELIVERY';
  const canSimulate = isSeller && order.shippingSimulatorEnabled && order.status === 'SHIPPING' && order.trackingCode;
  const nextStep = nextCarrierStep(order);

  return (
    <OrderSectionCard title={delivery ? 'Vận chuyển' : 'Giao nhận trực tiếp'} icon={<Truck className="h-4 w-4" />}>
      {!delivery ? (
        <OrderMeetupInfo order={order} isSeller={isSeller} />
      ) : order.trackingCode ? (
        <>
          <p className="text-sm font-medium text-slate-900">
            {SHIPPING_PROVIDER_LABELS[order.shippingProvider ?? ''] ?? order.shippingProvider}
          </p>
          <p className="text-sm text-slate-600">Mã vận đơn <span className="font-mono font-semibold">{order.trackingCode}</span></p>
          {order.expectedDeliveryAt && !order.deliveredAt && (
            <p className="text-xs text-slate-500">Dự kiến giao: {formatTime(order.expectedDeliveryAt)}</p>
          )}
          {order.deliveredAt && <p className="text-xs text-slate-500">Đã giao lúc {formatTime(order.deliveredAt)}</p>}
        </>
      ) : (
        <p className="text-sm text-slate-600">Chưa bàn giao cho vận chuyển</p>
      )}
      {canSimulate && (
        <div className="mt-3 flex flex-wrap gap-2">
          {/* Chỉ hoàn hàng khi giao không thành công. */}
          {(nextStep.status === 'delivered' ? [nextStep, RETURNED_STEP] : [nextStep]).map((item) => (
            <Button
              key={item.status}
              size="sm"
              variant="outline"
              disabled={simulateMutation.isPending}
              onClick={() => simulateMutation.mutate(item.status)}
            >
              {item.label}
            </Button>
          ))}
        </div>
      )}
      {simulateMutation.isError && (
        <p role="alert" className="mt-2 text-xs text-status-danger-strong">{simulateMutation.error.message}</p>
      )}
    </OrderSectionCard>
  );
}
