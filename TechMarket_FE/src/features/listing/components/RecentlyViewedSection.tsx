import { useEffect, useState } from 'react';
import { Clock, Trash2 } from 'lucide-react';
import ListingCard, { type ListingCardItem } from './ListingCard';
import {
  clearRecentlyViewedListings,
  getRecentlyViewedListings,
  subscribeRecentlyViewed,
} from '../utils/recentlyViewed';

interface RecentlyViewedSectionProps {
  /** Ẩn tin hiện tại khi hiển thị ở trang chi tiết tin đăng */
  excludeListingId?: string;
  limit?: number;
  className?: string;
}

export default function RecentlyViewedSection({
  excludeListingId,
  limit = 4,
  className = 'mt-12',
}: RecentlyViewedSectionProps) {
  const [items, setItems] = useState<ListingCardItem[]>(() => getRecentlyViewedListings());

  useEffect(() => {
    const refresh = () => setItems(getRecentlyViewedListings());
    refresh();
    return subscribeRecentlyViewed(refresh);
  }, []);

  const visible = items
    .filter((item) => !excludeListingId || item.id !== excludeListingId)
    .slice(0, limit);

  if (visible.length === 0) return null;

  return (
    <section aria-labelledby="recently-viewed-title" className={className}>
      <div className="mb-5 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <Clock className="h-5 w-5 text-slate-500" aria-hidden="true" />
          <h2 id="recently-viewed-title" className="text-lg font-semibold text-slate-900 sm:text-xl">
            Sản phẩm vừa xem gần đây
          </h2>
        </div>
        <button
          type="button"
          onClick={clearRecentlyViewedListings}
          className="inline-flex shrink-0 items-center gap-1.5 text-xs font-medium text-slate-500 transition hover:text-rose-600"
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          Xóa lịch sử
        </button>
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
        {visible.map((item) => (
          <ListingCard key={item.id} item={item} />
        ))}
      </div>
    </section>
  );
}
