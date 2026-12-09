import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileText, Loader2, MapPin, MessageCircle, Package, Printer, Truck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { chatApi } from '@/features/chat/services/chatApi';
import { useActiveIdentityStore } from '@/features/identity/activeIdentityStore';

import { useAuthStore } from '@/features/auth/authStore';
import OrderProgressDetails from '@/features/order/components/OrderProgressDetails';
import OrderPaymentCard from '@/features/order/components/OrderPaymentCard';
import OrderBuyerInfoEditor from '@/features/order/components/OrderBuyerInfoEditor';
import OrderReviewCard from '@/features/order/components/OrderReviewCard';
import OrderSectionCard from '@/features/order/components/OrderSectionCard';
import OrderShippingCard from '@/features/order/components/OrderShippingCard';
import OrderStepper from '@/features/order/components/OrderStepper';
import { ORDER_STATUS_LABELS } from '@/features/order/config/orderStatus';
import type { OrderItemData } from '@/features/order/services/orderApi';
import { carrierReported, DELIVERING_STATUSES, PICKED_STATUSES } from '@/features/order/utils/carrierProgress';
import { formatTime } from '@/features/order/utils/orderFormatters';
import { printOrderReceipt } from '@/features/order/utils/printOrderReceipt';
import { formatPrice } from '@/lib/format';

interface OrderDetailsProps {
  order?: OrderItemData;
  isLoading: boolean;
  error: string | null;
}

function currentStatusText(order: OrderItemData) {
  const delivery = order.shippingMethod === 'DELIVERY';
  switch (order.status) {
    case 'AWAITING_PAYMENT': return 'Đang chờ người mua thanh toán qua VNPay.';
    case 'PENDING': return 'Đang chờ người bán xác nhận đơn hàng.';
    case 'CONFIRMED': return delivery
      ? 'Người bán đang chuẩn bị hàng để bàn giao cho vận chuyển.'
      : 'Chờ hai bên gặp nhau để giao nhận hàng.';
    case 'SHIPPING':
      if (carrierReported(order, DELIVERING_STATUSES)) return 'Shipper đang giao hàng tới người nhận.';
      if (carrierReported(order, PICKED_STATUSES)) return 'Shipper đã lấy hàng, đang chuyển tới người nhận.';
      if (carrierReported(order, ['picking'])) return 'Shipper đang lấy hàng từ người bán.';
      return 'Đã tạo vận đơn, chờ đơn vị vận chuyển đến lấy hàng.';
    case 'DELIVERED': return 'Hàng đã giao tới, chờ người mua xác nhận đã nhận.';
    case 'COMPLETED': return 'Đơn hàng đã hoàn tất.';
    case 'CANCELLED': {
      const reason = order.history?.find((entry) => entry.toStatus === 'CANCELLED')?.note;
      return reason ? `Đơn hàng đã bị hủy. Lý do: ${reason}.` : 'Đơn hàng đã bị hủy.';
    }
  }
}

function OrderDetailsSkeleton() {
  return (
    <div aria-busy="true" aria-label="Đang tải chi tiết" className="animate-pulse space-y-4">
      <div className="h-36 rounded-2xl border border-slate-200 bg-white" />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="space-y-4">
          <div className="h-28 rounded-2xl border border-slate-200 bg-white" />
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="h-32 rounded-2xl border border-slate-200 bg-white" />
            <div className="h-32 rounded-2xl border border-slate-200 bg-white" />
          </div>
        </div>
        <div className="h-64 rounded-2xl border border-slate-200 bg-white" />
      </div>
    </div>
  );
}

export default function OrderDetails({ order, isLoading, error }: OrderDetailsProps) {
  const userId = useAuthStore((state) => state.user?.id);
  const navigate = useNavigate();
  const setScope = useActiveIdentityStore((state) => state.setScope);
  const [openingChat, setOpeningChat] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);

  if (isLoading) return <OrderDetailsSkeleton />;
  if (error) return <div role="alert" className="p-6 text-sm text-status-danger-strong">{error}</div>;
  if (!order) return null;

  const isBuyer = userId === order.buyer.id;
  const isSeller = userId === order.seller.id;
  const delivery = order.shippingMethod === 'DELIVERY';
  const otherParty = isSeller ? order.buyer : order.seller;
  const subtotal = order.totalAmount - (order.shippingFee || 0);
  const address = [order.shippingAddress, order.shippingWard, order.shippingDistrict, order.shippingCity].filter(Boolean).join(', ');
  const lastUpdate = order.history?.[order.history.length - 1];
  const openChat = async () => {
    if (openingChat) return;
    setOpeningChat(true);
    setChatError(null);
    try {
      const scope = isSeller ? order.listing.listingScope : 'PERSONAL';
      const response = await chatApi.openOrderConversation(order.id, scope);
      if (!response.success || !response.data) throw new Error(response.message || 'Không mở được cuộc trò chuyện.');
      setScope(scope);
      navigate(`/chat?conversationId=${encodeURIComponent(response.data.id)}`);
    } catch (error) {
      setChatError(error instanceof Error ? error.message : 'Không mở được cuộc trò chuyện.');
    } finally {
      setOpeningChat(false);
    }
  };

  return (
    <div className="space-y-4">
      <OrderSectionCard title="Tiến trình đơn hàng" icon={<Truck className="h-4 w-4" />}>
        <OrderStepper order={order} />
        <p className="mt-4 text-sm text-slate-700">{currentStatusText(order)}</p>
        {lastUpdate && (
          <p className="mt-1 text-xs text-slate-400">
            Cập nhật lần cuối: {ORDER_STATUS_LABELS[lastUpdate.toStatus]} · {formatTime(lastUpdate.createdAt)}
          </p>
        )}
        {order.history && order.history.length > 0 && <OrderProgressDetails key={order.id} history={order.history} />}
      </OrderSectionCard>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="space-y-4">
          <OrderSectionCard title="Sản phẩm" icon={<Package className="h-4 w-4" />}>
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-100 bg-slate-50">
                {order.listing.primaryImageUrl
                  ? <img src={order.listing.primaryImageUrl} alt="" className="h-full w-full object-cover" />
                  : <Package className="h-6 w-6 text-slate-400" />}
              </div>
              <div className="min-w-0 flex-1 text-sm">
                <p className="truncate font-medium text-slate-900">{order.listing.title}</p>
                <p className="text-xs text-slate-500">Số lượng: {order.quantity} × {formatPrice(subtotal / Math.max(order.quantity, 1))}</p>
                <p className="text-xs text-slate-500">{isSeller ? 'Người mua' : 'Người bán'}: <span className="font-medium text-slate-700">{otherParty.fullName}</span></p>
              </div>
              <p className="shrink-0 text-sm font-semibold text-slate-900">{formatPrice(subtotal)}</p>
            </div>
            {(isBuyer || isSeller) && (
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <Button type="button" size="sm" variant="outline" disabled={openingChat} onClick={() => void openChat()}>
                  {openingChat ? <Loader2 className="h-4 w-4 animate-spin" /> : <MessageCircle className="h-4 w-4" />}
                  {isSeller ? 'Nhắn người mua' : 'Nhắn người bán'}
                </Button>
                <Button type="button" size="sm" variant="outline" onClick={() => printOrderReceipt(order)}>
                  <Printer className="h-4 w-4" />
                  In phiếu đơn
                </Button>
                {chatError && <p role="alert" className="w-full text-xs text-status-danger-strong">{chatError}</p>}
              </div>
            )}
          </OrderSectionCard>

          <div className="grid gap-4 sm:grid-cols-2">
            <OrderSectionCard title={delivery ? 'Địa chỉ giao hàng' : 'Người nhận'} icon={<MapPin className="h-4 w-4" />}>
              <p className="text-sm font-medium text-slate-900">{order.receiverName}</p>
              {order.receiverPhone && <p className="text-sm text-slate-600">{order.receiverPhone}</p>}
              {delivery ? <p className="mt-1 text-sm text-slate-600">{address}</p> : <p className="mt-1 text-sm text-slate-600">Nhận trực tiếp từ người bán</p>}
            </OrderSectionCard>

            <OrderShippingCard order={order} isSeller={isSeller} />
          </div>

          {isBuyer && ['PENDING', 'AWAITING_PAYMENT'].includes(order.status) && !order.trackingCode && (
            <OrderBuyerInfoEditor key={order.id} order={order} />
          )}

          {order.buyerNote && (
            <OrderSectionCard title="Ghi chú" icon={<FileText className="h-4 w-4" />}>
              <p className="text-sm text-slate-700">{order.buyerNote}</p>
            </OrderSectionCard>
          )}

          <OrderReviewCard order={order} />
        </div>

        <div>
          <OrderPaymentCard order={order} isBuyer={isBuyer} />
        </div>
      </div>
    </div>
  );
}
