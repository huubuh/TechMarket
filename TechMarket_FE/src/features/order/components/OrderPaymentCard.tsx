import { useMutation } from '@tanstack/react-query';
import { CreditCard, Loader2, Wallet } from 'lucide-react';

import { Button } from '@/components/ui/button';
import OrderSectionCard from '@/features/order/components/OrderSectionCard';
import StatusBadge from '@/components/ui/StatusBadge';
import { PAYMENT_METHOD_LABELS, PAYMENT_STATUS_LABELS, PAYMENT_STATUS_TONES } from '@/features/order/config/orderStatus';
import { orderApi, type OrderItemData } from '@/features/order/services/orderApi';
import { formatTime } from '@/features/order/utils/orderFormatters';
import { formatPrice } from '@/lib/format';

export default function OrderPaymentCard({ order, isBuyer }: { order: OrderItemData; isBuyer: boolean }) {
  const payMutation = useMutation({
    mutationFn: async () => {
      const response = await orderApi.createVnPayUrl(order.id);
      if (!response.success || !response.data) throw new Error(response.message || 'Không mở được trang thanh toán.');
      window.location.assign(response.data.paymentUrl);
    },
  });

  const shippingFee = order.shippingFee || 0;
  const subtotal = order.totalAmount - shippingFee;
  const canPay = isBuyer && order.status === 'AWAITING_PAYMENT' && order.paymentMethod === 'VNPAY';

  return (
    <OrderSectionCard title="Thanh toán" icon={<Wallet className="h-4 w-4" />}>
      <dl className="space-y-3 text-sm">
        <div className="flex items-center justify-between gap-3">
          <dt className="text-slate-500">Trạng thái</dt>
          <dd><StatusBadge tone={PAYMENT_STATUS_TONES[order.paymentStatus]}>{PAYMENT_STATUS_LABELS[order.paymentStatus]}</StatusBadge></dd>
        </div>
        <div className="flex items-center justify-between gap-3">
          <dt className="text-slate-500">Phương thức</dt>
          <dd className="text-right text-slate-800">{PAYMENT_METHOD_LABELS[order.paymentMethod]}</dd>
        </div>
        <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-3">
          <dt className="text-slate-500">Tiền hàng</dt>
          <dd className="text-slate-800">{formatPrice(subtotal)}</dd>
        </div>
        <div className="flex items-center justify-between gap-3">
          <dt className="text-slate-500">Phí vận chuyển</dt>
          <dd className="text-slate-800">{formatPrice(shippingFee)}</dd>
        </div>
        <div className="flex items-end justify-between gap-3 border-t border-slate-100 pt-3">
          <dt className="font-semibold text-slate-900">Tổng cộng</dt>
          <dd className="text-xl font-bold text-slate-900">{formatPrice(order.totalAmount)}</dd>
        </div>
      </dl>
      {order.paidAt && <p className="mt-3 text-xs text-slate-500">Đã trả lúc {formatTime(order.paidAt)}</p>}
      {order.paymentTransactionNo && <p className="text-xs text-slate-500">Mã giao dịch VNPay: {order.paymentTransactionNo}</p>}
      {order.paymentStatus === 'REFUND_PENDING' && (
        <p className="mt-2 text-xs text-status-warning-strong">
          Quản trị viên sẽ hoàn {formatPrice(order.totalAmount)} cho người mua.
        </p>
      )}
      {order.paymentStatus === 'REFUNDED' && order.refundedAt && (
        <p className="mt-2 text-xs text-status-success-strong">
          Đã hoàn tiền lúc {formatTime(order.refundedAt)}, mã đối chiếu: {order.refundReference}
        </p>
      )}
      {canPay && (
        <div className="mt-3 space-y-2">
          <p className="text-xs text-status-warning-strong">Hạn thanh toán: {formatTime(order.paymentDeadline)}</p>
          <Button size="sm" className="w-full" disabled={payMutation.isPending} onClick={() => payMutation.mutate()}>
            {payMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <CreditCard className="h-4 w-4" />}
            Thanh toán qua VNPay
          </Button>
          {payMutation.isError && <p role="alert" className="text-xs text-status-danger-strong">{payMutation.error.message}</p>}
        </div>
      )}
    </OrderSectionCard>
  );
}
