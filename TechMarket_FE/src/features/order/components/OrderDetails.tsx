import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { reviewService } from '@/features/review/services/reviewService';
import { reviewQueryKeys } from '@/features/review/queryKeys';
import { shopQueryKeys } from '@/features/shop/queryKeys';
import { orderQueryKeys } from '@/features/order/queryKeys';
import {
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  SHIPPING_METHOD_LABELS,
} from '@/features/order/config/orderStatus';
import type { OrderItemData } from '@/features/order/services/orderApi';

interface OrderDetailsProps {
  order?: OrderItemData;
  isLoading: boolean;
  error: string | null;
}

export default function OrderDetails({ order, isLoading, error }: OrderDetailsProps) {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const queryClient = useQueryClient();
  const reviewMutation = useMutation({
    mutationFn: () => reviewService.createReview({ orderId: order!.id, rating, comment: comment.trim() }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: orderQueryKeys.all }),
        queryClient.invalidateQueries({ queryKey: reviewQueryKeys.seller(order!.seller.id, order!.listing.listingScope) }),
        ...(order!.listing.listingScope === 'SHOP'
          ? [queryClient.invalidateQueries({ queryKey: shopQueryKeys.shop(order!.seller.id) })]
          : []),
      ]);
    },
  });
  if (isLoading) return <div className="flex items-center gap-2 py-5 text-sm text-slate-500"><Loader2 className="h-4 w-4 animate-spin" />Đang tải chi tiết...</div>;
  if (error) return <div role="alert" className="py-4 text-sm text-status-danger-strong">{error}</div>;
  if (!order) return null;

  return (
    <>
    <div className="mt-4 grid gap-3 border-t border-slate-100 pt-4 text-sm sm:grid-cols-2">
      <p><span className="text-slate-500">Người mua:</span> {order.buyer.fullName}</p>
      <p><span className="text-slate-500">Người bán:</span> {order.seller.fullName}</p>
      <p><span className="text-slate-500">Sản phẩm:</span> {order.listing.title} · x{order.quantity}</p>
      <p><span className="text-slate-500">Thanh toán:</span> {PAYMENT_METHOD_LABELS[order.paymentMethod]}</p>
      <p><span className="text-slate-500">Nhận hàng:</span> {SHIPPING_METHOD_LABELS[order.shippingMethod]} · {ORDER_STATUS_LABELS[order.status]}</p>
      <p><span className="text-slate-500">Liên hệ:</span> {order.receiverName} · {order.receiverPhone}</p>
      <p className="sm:col-span-2"><span className="text-slate-500">Địa chỉ:</span> {[order.shippingAddress, order.shippingWard, order.shippingDistrict, order.shippingCity].filter(Boolean).join(', ')}</p>
      {order.buyerNote && <p className="sm:col-span-2"><span className="text-slate-500">Ghi chú:</span> {order.buyerNote}</p>}
    </div>
    {order.reviewId ? (
      <p role="status" className="mt-4 text-sm font-medium text-status-success">Đơn hàng này đã được đánh giá.</p>
    ) : order.canReview ? (
      <form className="mt-4 space-y-3 border-t border-slate-100 pt-4" onSubmit={(event) => {
        event.preventDefault();
        reviewMutation.mutate();
      }}>
        <h3 className="font-semibold text-slate-900">Đánh giá đơn hàng đã hoàn tất</h3>
        <label className="block text-sm font-medium text-slate-700" htmlFor={`review-rating-${order.id}`}>Số sao</label>
        <select
          id={`review-rating-${order.id}`}
          value={rating}
          onChange={(event) => setRating(Number(event.target.value))}
          className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-600/20"
        >
          {[5, 4, 3, 2, 1].map((value) => <option key={value} value={value}>{value} sao</option>)}
        </select>
        <label className="block text-sm font-medium text-slate-700" htmlFor={`review-comment-${order.id}`}>Nhận xét (không bắt buộc)</label>
        <Textarea
          id={`review-comment-${order.id}`}
          value={comment}
          maxLength={2000}
          onChange={(event) => setComment(event.target.value)}
          placeholder="Chia sẻ trải nghiệm của bạn"
          rows={3}
        />
        {reviewMutation.isError && <p role="alert" className="text-sm text-status-danger-strong">{reviewMutation.error instanceof Error ? reviewMutation.error.message : 'Không gửi được đánh giá.'}</p>}
        <Button type="submit" disabled={reviewMutation.isPending}>
          {reviewMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          {reviewMutation.isPending ? 'Đang gửi...' : 'Gửi đánh giá'}
        </Button>
      </form>
    ) : null}
    </>
  );
}
