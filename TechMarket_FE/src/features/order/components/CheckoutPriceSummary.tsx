import { Loader2 } from 'lucide-react';

import { formatPrice } from '@/features/order/utils/orderFormatters';

interface CheckoutPriceSummaryProps {
  subtotal: number;
  delivery: boolean;
  shippingFee: number | null;
  isCalculating: boolean;
  quoteError: string | null;
}

export default function CheckoutPriceSummary({ subtotal, delivery, shippingFee, isCalculating, quoteError }: CheckoutPriceSummaryProps) {
  const totalPrice = shippingFee === null ? null : subtotal + shippingFee;

  return (
    <div className="space-y-1.5 border-t border-slate-100 pt-4 text-xs">
      <div className="flex justify-between text-slate-600">
        <span>Tiền hàng</span>
        <span>{formatPrice(subtotal)}</span>
      </div>
      {delivery && (
        <div className="flex justify-between text-slate-600">
          <span>Phí vận chuyển</span>
          {isCalculating ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : quoteError ? (
            <span className="text-status-danger-strong">{quoteError}</span>
          ) : shippingFee === null ? (
            <span className="text-slate-400">Chọn địa chỉ để tính</span>
          ) : (
            <span>{formatPrice(shippingFee)}</span>
          )}
        </div>
      )}
      <div className="flex items-center justify-between pt-1">
        <span className="text-slate-700 font-semibold">Tổng thanh toán</span>
        <span className="tm-price text-lg font-bold">{totalPrice === null ? '—' : formatPrice(totalPrice)}</span>
      </div>
    </div>
  );
}
