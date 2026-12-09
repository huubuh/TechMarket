import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Loader2, Star } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import OrderSectionCard from '@/features/order/components/OrderSectionCard';
import { orderQueryKeys } from '@/features/order/queryKeys';
import type { OrderItemData } from '@/features/order/services/orderApi';
import { reviewQueryKeys } from '@/features/review/queryKeys';
import { reviewService } from '@/features/review/services/reviewService';
import { shopQueryKeys } from '@/features/shop/queryKeys';

export default function OrderReviewCard({ order }: { order: OrderItemData }) {
  const queryClient = useQueryClient();
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');

  const reviewMutation = useMutation({
    mutationFn: () => reviewService.createReview({ orderId: order.id, rating, comment: comment.trim() }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: orderQueryKeys.all }),
        queryClient.invalidateQueries({ queryKey: reviewQueryKeys.seller(order.seller.id, order.listing.listingScope) }),
        ...(order.listing.listingScope === 'SHOP'
          ? [queryClient.invalidateQueries({ queryKey: shopQueryKeys.shop(order.seller.id) })]
          : []),
      ]);
    },
  });

  if (order.reviewId) {
    return (
      <OrderSectionCard title="Đánh giá" icon={<Star className="h-4 w-4" />}>
        <p role="status" className="text-sm font-medium text-status-success">Đơn hàng này đã được đánh giá.</p>
      </OrderSectionCard>
    );
  }
  if (!order.canReview) return null;

  return (
    <OrderSectionCard title="Đánh giá đơn hàng" icon={<Star className="h-4 w-4" />}>
      <form className="space-y-3" onSubmit={(event) => {
        event.preventDefault();
        reviewMutation.mutate();
      }}>
        <div role="radiogroup" aria-label="Số sao" className="flex items-center gap-1">
          {[1, 2, 3, 4, 5].map((value) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={rating === value}
              aria-label={`${value} sao`}
              onClick={() => setRating(value)}
              className="rounded p-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-600/30"
            >
              <Star className={`h-6 w-6 ${value <= rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'}`} />
            </button>
          ))}
          <span className="ml-2 text-sm text-slate-600">{rating} sao</span>
        </div>
        <Textarea
          aria-label="Nhận xét"
          value={comment}
          maxLength={2000}
          onChange={(event) => setComment(event.target.value)}
          placeholder="Chia sẻ trải nghiệm của bạn (không bắt buộc)"
          rows={3}
        />
        {reviewMutation.isError && <p role="alert" className="text-sm text-status-danger-strong">{reviewMutation.error instanceof Error ? reviewMutation.error.message : 'Không gửi được đánh giá.'}</p>}
        <Button type="submit" disabled={reviewMutation.isPending}>
          {reviewMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          {reviewMutation.isPending ? 'Đang gửi...' : 'Gửi đánh giá'}
        </Button>
      </form>
    </OrderSectionCard>
  );
}
