import { useEffect, useState } from 'react';
import { Heart, ImageIcon, X } from 'lucide-react';

import Link from '@/components/ui/Link';
import { useFavoriteListings, useToggleFavorite } from '@/features/favorite/hooks/useFavorites';
import type { FavoriteListing, FavoriteListingStatus } from '@/features/favorite/types';
import ListingCard from '@/features/listing/components/ListingCard';

const UNAVAILABLE_LABELS: Partial<Record<FavoriteListingStatus, string>> = {
  SOLD: 'Đã bán',
  EXPIRED: 'Đã hết hạn',
  HIDDEN: 'Người bán đã ẩn',
  ADMIN_HIDDEN: 'Tin đã bị gỡ',
};

/** Thẻ cho tin không còn khả dụng: không điều hướng, chỉ cho phép bỏ yêu thích. */
function UnavailableCard({ item }: { item: FavoriteListing }) {
  const { listing } = item;
  const toggle = useToggleFavorite();
  const label = UNAVAILABLE_LABELS[listing.status] ?? 'Không còn khả dụng';

  return (
    <div className="flex h-[330px] w-full min-w-0 flex-col overflow-hidden rounded-[12px] border border-slate-200 bg-white opacity-80 shadow-sm">
      <div className="relative flex h-[158px] shrink-0 items-center justify-center bg-slate-100 text-slate-400">
        {listing.primaryImageUrl ? (
          <img src={listing.primaryImageUrl} alt="" className="h-full w-full object-cover grayscale" />
        ) : (
          <ImageIcon className="h-8 w-8" strokeWidth={1.35} />
        )}
        <span className="absolute left-3 top-3 rounded-full bg-slate-800/90 px-2.5 py-1 text-[10px] font-bold text-white">
          {label}
        </span>
      </div>
      <div className="flex flex-1 flex-col p-4">
        <h2 className="line-clamp-2 text-sm font-semibold leading-5 text-slate-600">{listing.title}</h2>
        <p className="mt-2 text-xs text-slate-500">Tin đăng này hiện không còn khả dụng.</p>
        <button
          type="button"
          disabled={toggle.isPending}
          onClick={() => toggle.mutate({ listingId: listing.id, favorited: true })}
          className="mt-auto inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
        >
          <X className="h-4 w-4" aria-hidden="true" /> Bỏ yêu thích
        </button>
      </div>
    </div>
  );
}

export default function FavoritesPage() {
  const [page, setPage] = useState(0);
  const query = useFavoriteListings(page);
  const data = query.data;
  const items = data?.content ?? [];

  // Xóa mục cuối của trang cuối làm trang hiện tại vượt giới hạn: lùi về trang cuối còn dữ liệu.
  useEffect(() => {
    if (data && page > 0 && page >= data.totalPages) setPage(Math.max(0, data.totalPages - 1));
  }, [data, page]);

  return (
    <section className="space-y-4">
      <h1 className="text-xl font-bold text-slate-900">Tin đăng yêu thích</h1>

      {query.isLoading && <p className="text-sm text-slate-500">Đang tải...</p>}
      {query.isError && <p className="text-sm text-status-danger">Không thể tải danh sách yêu thích. Vui lòng thử lại.</p>}

      {data && data.totalElements === 0 && (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-slate-300 bg-white py-16 text-center">
          <Heart className="h-10 w-10 text-slate-300" aria-hidden="true" />
          <p className="text-sm text-slate-600">Bạn chưa yêu thích tin đăng nào.</p>
          <Link href="/listings" className="text-sm font-semibold text-cyan-700 underline">
            Khám phá tin đăng
          </Link>
        </div>
      )}

      {items.length > 0 && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {items.map((item) =>
            item.available ? (
              <ListingCard key={item.listing.id} item={item.listing} knownFavorited />
            ) : (
              <UnavailableCard key={item.listing.id} item={item} />
            ),
          )}
        </div>
      )}

      {data && data.totalPages > 1 && (
        <div className="flex items-center justify-center gap-3 pt-2 text-sm">
          <button
            type="button"
            disabled={page === 0}
            onClick={() => setPage(page - 1)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 disabled:opacity-50"
          >
            Trước
          </button>
          <span className="text-slate-600">
            Trang <strong className="text-slate-800">{page + 1}</strong> / {data.totalPages}
          </span>
          <button
            type="button"
            disabled={data.last}
            onClick={() => setPage(page + 1)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 disabled:opacity-50"
          >
            Sau
          </button>
        </div>
      )}
    </section>
  );
}
