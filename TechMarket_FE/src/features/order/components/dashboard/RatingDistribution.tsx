import { Star } from 'lucide-react';

import type { SellerRating } from '@/features/order/services/orderApi';

/** Điểm đánh giá trung bình và số lượt theo từng mức sao. */
export default function RatingDistribution({ rating }: { rating: SellerRating }) {
  const max = Math.max(...rating.stars, 0);

  return (
    <section aria-labelledby="rating-title" className="rounded-[12px] border border-slate-200 bg-white p-6">
      <h2 id="rating-title" className="text-base font-semibold text-slate-900">Đánh giá</h2>
      {rating.count ? (
        <>
          <div className="mt-4 flex items-baseline gap-2">
            <p className="text-4xl font-bold tracking-tight tabular-nums text-slate-900">{rating.average.toLocaleString('vi-VN')}</p>
            <div className="flex gap-0.5" aria-hidden="true">
              {[1, 2, 3, 4, 5].map((value) => (
                <Star
                  key={value}
                  className={`h-4 w-4 ${value <= Math.round(rating.average) ? 'fill-amber-400 text-amber-400' : 'text-slate-200'}`}
                />
              ))}
            </div>
          </div>
          <p className="text-xs text-slate-500">{rating.count} lượt</p>
          <ul className="mt-5 space-y-2">
            {[5, 4, 3, 2, 1].map((value) => {
              const count = rating.stars[value - 1] ?? 0;
              return (
                <li key={value} className="flex items-center gap-3 text-xs">
                  <span className="w-3 tabular-nums text-slate-500">{value}</span>
                  <div className="h-1.5 flex-1 rounded-full bg-slate-100">
                    <div className="h-1.5 rounded-full bg-amber-400" style={{ width: max ? `${(count / max) * 100}%` : 0 }} />
                  </div>
                  <span className="w-6 text-right tabular-nums text-slate-400">{count}</span>
                </li>
              );
            })}
          </ul>
        </>
      ) : (
        <p className="mt-3 text-sm text-slate-500">Chưa có đánh giá.</p>
      )}
    </section>
  );
}
