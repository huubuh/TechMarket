import { useQuery } from '@tanstack/react-query';
import { Star } from 'lucide-react';
import { reviewQueryKeys } from '../queryKeys';
import { reviewService } from '../services/reviewService';
import type { ReviewTargetScope } from '../types';

interface SellerRatingSummaryProps {
  sellerId: string;
  scope: ReviewTargetScope;
  className?: string;
}

// Hiện điểm trung bình và số lượt đánh giá của người bán.
export default function SellerRatingSummary({ sellerId, scope, className = '' }: SellerRatingSummaryProps) {
  const ratingQuery = useQuery({
    queryKey: reviewQueryKeys.rating(sellerId, scope),
    queryFn: async () => (await reviewService.getSellerRating(sellerId, scope)).data ?? null,
  });

  const rating = ratingQuery.data;
  if (!rating) return null;
  const hasRating = rating.averageRating != null;

  return (
    <span className={`inline-flex items-center gap-1 ${className}`}>
      <Star
        className={`h-3.5 w-3.5 ${hasRating ? 'fill-status-rating-fill text-status-rating-fill' : 'text-slate-300'}`}
        aria-hidden="true"
      />
      {rating.averageRating == null ? (
        <span className="text-slate-500">Chưa có đánh giá</span>
      ) : (
        <>
          <span className="font-semibold text-slate-800">{rating.averageRating.toFixed(1)}</span>
          <span className="text-slate-500">· {rating.totalReviews} đánh giá</span>
        </>
      )}
    </span>
  );
}
