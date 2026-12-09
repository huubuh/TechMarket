import { useState } from 'react';
import { Check, CheckCircle2, Copy } from 'lucide-react';

import { Modal } from '@/components/ui/antd';
import { Button } from '@/components/ui/button';
import { PAYMENT_METHOD_LABELS, SHIPPING_METHOD_LABELS } from '@/features/order/config/orderStatus';
import type { OrderItemData } from '@/features/order/services/orderApi';

interface OrderSuccessModalProps {
  order: OrderItemData;
  onViewOrder: () => void;
  onClose: () => void;
}

export default function OrderSuccessModal({ order, onViewOrder, onClose }: OrderSuccessModalProps) {
  const [copied, setCopied] = useState(false);
  const address = [order.shippingAddress, order.shippingWard, order.shippingCity].filter(Boolean).join(', ');

  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(order.orderCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Trình duyệt chặn sao chép thì bỏ qua.
    }
  };

  return (
    <Modal open centered onCancel={onClose} footer={null} width={460}>
      <div className="space-y-5 pt-2 text-center">
        <CheckCircle2 className="mx-auto h-14 w-14 text-status-success" />
        <div className="space-y-1">
          <h2 className="text-lg font-semibold text-slate-900">Đặt hàng thành công</h2>
          <p className="text-sm text-slate-500">Người bán sẽ xác nhận đơn của bạn trong thời gian sớm nhất.</p>
        </div>

        <button
          type="button"
          onClick={() => void copyCode()}
          className="mx-auto flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-4 py-1.5 text-sm font-medium text-slate-800 hover:bg-slate-100"
          title="Sao chép mã đơn"
        >
          #{order.orderCode}
          {copied ? <Check className="h-4 w-4 text-cyan-600" /> : <Copy className="h-4 w-4 text-slate-400" />}
        </button>

        <dl className="space-y-2 rounded-xl border border-slate-200 p-4 text-left text-sm">
          <div className="flex justify-between gap-3">
            <dt className="text-slate-500">Sản phẩm</dt>
            <dd className="truncate text-right text-slate-800">{order.listing.title} · x{order.quantity}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-slate-500">Nhận hàng</dt>
            <dd className="text-right text-slate-800">{order.shippingMethod === 'DELIVERY' ? address : SHIPPING_METHOD_LABELS.IN_PERSON}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-slate-500">Thanh toán</dt>
            <dd className="text-right text-slate-800">{PAYMENT_METHOD_LABELS[order.paymentMethod]}</dd>
          </div>
          <div className="flex justify-between gap-3 border-t border-slate-100 pt-2">
            <dt className="font-semibold text-slate-900">Tổng cộng</dt>
            <dd className="font-semibold text-slate-900">{new Intl.NumberFormat('vi-VN').format(order.totalAmount)}đ</dd>
          </div>
        </dl>

        <div className="grid grid-cols-2 gap-3">
          <Button type="button" variant="outline" onClick={onClose}>Tiếp tục mua sắm</Button>
          <Button type="button" onClick={onViewOrder}>Xem đơn hàng</Button>
        </div>
      </div>
    </Modal>
  );
}
