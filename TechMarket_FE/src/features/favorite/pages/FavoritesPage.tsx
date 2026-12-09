import { Pagination } from '@/components/ui/pagination';
import { useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Heart, ImageIcon, Loader2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import StatusBadge from '@/components/ui/StatusBadge';
import Link from '@/components/ui/Link';
import { useFavoriteCounts, useFavoriteListings, useToggleFavorite } from '@/features/favorite/hooks/useFavorites';
import type { FavoriteListing, FavoriteListingStatus } from '@/features/favorite/types';
import { CONDITION_OPTIONS } from '@/features/listing/config/listingSearchConfig';
import { formatPrice } from '@/lib/format';

const UNAVAILABLE_LABELS: Partial<Record<FavoriteListingStatus, string>> = {
  SOLD: 'Hết hàng',
  HIDDEN: 'Người bán đã ẩn',
  ADMIN_HIDDEN: 'Tin đã bị gỡ',
};

const TABS = [
  { label: 'Tất cả', value: '' },
  { label: 'Đang bán', value: 'true' },
  { label: 'Ngừng bán', value: 'false' },
];

const formatDate = (value: string) => new Date(value).toLocaleDateString('vi-VN');

// Một dòng tin yêu thích.
function FavoriteRow({ item }: { item: FavoriteListing }) {
  const { listing, available } = item;
  const toggle = useToggleFavorite();
  const href = `/listings/${listing.id}`;
  const condition = CONDITION_OPTIONS.find((option) => option.value === listing.itemCondition)?.label;
  const meta = [condition, listing.sellerName, listing.city, `Lưu ngày ${formatDate(item.favoritedAt)}`]
    .filter(Boolean).join(' · ');

  const image = listing.primaryImageUrl
    ? <img src={listing.primaryImageUrl} alt="" className={`h-20 w-20 rounded-[12px] object-cover ${available ? '' : 'grayscale'}`} />
    : <div className="flex h-20 w-20 items-center justify-center rounded-[12px] bg-slate-100 text-slate-400"><ImageIcon className="h-6 w-6" /></div>;

  return (
    <li className="flex gap-4 py-4">
      {available ? <Link href={href} className="shrink-0">{image}</Link> : <div className="shrink-0 opacity-70">{image}</div>}

      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-4">
          {available
            ? <Link href={href} className="line-clamp-1 font-medium text-slate-900 hover:underline">{listing.title}</Link>
            : <p className="line-clamp-1 font-medium text-slate-500">{listing.title}</p>}
          <p className={`shrink-0 font-semibold ${available ? 'text-slate-900' : 'text-slate-400'}`}>{formatPrice(listing.price)}</p>
        </div>
        <p className="mt-1 truncate text-xs text-slate-500">{meta}</p>
        <div className="mt-2">
          {available
            ? <StatusBadge tone="success">Đang bán</StatusBadge>
            : <StatusBadge tone="neutral">{UNAVAILABLE_LABELS[listing.status] ?? 'Không còn khả dụng'}</StatusBadge>}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {available && <Button asChild variant="outline" size="sm"><Link href={href}>Xem tin</Link></Button>}
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={toggle.isPending}
            onClick={() => toggle.mutate({ listingId: listing.id, favorited: true })}
          >
            Bỏ yêu thích
          </Button>
        </div>
      </div>
    </li>
  );
}

export default function FavoritesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const available = searchParams.get('available') ?? '';
  const page = Math.max(0, Number(searchParams.get('page') ?? 0) || 0);
  const query = useFavoriteListings(page, available);
  const countsQuery = useFavoriteCounts();
  const data = query.data;
  const items = data?.content ?? [];
  const counts = countsQuery.data;

  const updateParams = (nextAvailable: string, nextPage: number) => {
    const next = new URLSearchParams(searchParams);
    if (nextAvailable) next.set('available', nextAvailable);
    else next.delete('available');
    if (nextPage) next.set('page', String(nextPage));
    else next.delete('page');
    setSearchParams(next);
  };

  // Xóa mục cuối của trang cuối làm trang hiện tại vượt giới hạn: lùi về trang cuối còn dữ liệu.
  useEffect(() => {
    if (data && page > 0 && page >= data.totalPages) updateParams(available, Math.max(0, data.totalPages - 1));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, page]);

  const countOf = (value: string) => {
    if (!counts) return undefined;
    return value === '' ? counts.total : value === 'true' ? counts.available : counts.total - counts.available;
  };

  return (
    <main className="marketplace-container min-h-[70vh] py-6 text-slate-900">
      <div className="mx-auto max-w-4xl space-y-5">
        <header>
          <h1 className="flex items-center gap-2.5 text-2xl font-bold tracking-tight text-slate-900">
            <Heart className="h-6 w-6 text-rose-500" aria-hidden="true" />
            Tin đăng yêu thích
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Lưu lại các linh kiện và sản phẩm bạn quan tâm để tiện theo dõi và so sánh.
          </p>
        </header>

        <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <nav aria-label="Lọc tin yêu thích" className="-mx-5 -mt-5 overflow-x-auto rounded-t-2xl border-b border-slate-200 px-2">
          <div role="tablist" className="flex min-w-max">
            {TABS.map((tab) => {
              const active = available === tab.value;
              const count = countOf(tab.value);
              return (
                <button
                  key={tab.label}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => updateParams(tab.value, 0)}
                  className={`whitespace-nowrap border-b-2 px-4 py-3.5 text-sm transition-colors ${active ? 'border-cyan-600 font-semibold text-cyan-700' : 'border-transparent text-slate-600 hover:text-slate-900'}`}
                >
                  {tab.label}
                  {count ? <span className={`ml-1 ${active ? 'text-cyan-700' : 'text-slate-400'}`}>({count})</span> : null}
                </button>
              );
            })}
          </div>
        </nav>

        {query.isLoading ? (
          <div className="flex justify-center py-16"><Loader2 className="h-6 w-6 animate-spin text-cyan-700" /></div>
        ) : query.isError ? (
          <p role="alert" className="rounded-xl bg-status-danger-soft p-4 text-sm text-status-danger-strong">
            Không thể tải danh sách yêu thích. Vui lòng thử lại.
          </p>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-14 text-center text-sm text-slate-500">
            <Heart className="h-10 w-10 text-slate-300" aria-hidden="true" />
            {available ? (
              <p>Không có tin nào trong mục này.</p>
            ) : (
              <>
                <p>Bạn chưa yêu thích tin đăng nào.</p>
                <Link href="/listings" className="font-semibold text-cyan-700 hover:underline">Khám phá tin đăng</Link>
              </>
            )}
          </div>
        ) : (
          <>
            <p className="text-xs text-slate-500">{data?.totalElements ?? 0} tin yêu thích</p>
            <ul className="-mt-2 divide-y divide-slate-100">
              {items.map((item) => <FavoriteRow key={item.listing.id} item={item} />)}
            </ul>
            <Pagination page={page} totalPages={data?.totalPages ?? 0}
              onPageChange={(nextPage) => updateParams(available, nextPage)}
              disabled={query.isFetching} className="border-t border-slate-100 pt-4" />
          </>
        )}
        </section>
      </div>
    </main>
  );
}
