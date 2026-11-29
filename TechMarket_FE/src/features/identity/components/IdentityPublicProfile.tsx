import { useMemo, useState, type ReactNode } from 'react';
import {
  MapPin,
  Package,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Star,
} from 'lucide-react';
import Link from '@/components/ui/Link';
import { formatPrice } from '@/lib/format';
import { conditionLabel } from '@/features/listing/config/listingFormConfig';

export interface PublicListingCardData {
  id: string;
  title: string;
  price: number;
  status?: string;
  itemCondition?: string;
  city?: string;
  primaryImageUrl?: string;
  images?: Array<{ url: string; isPrimary?: boolean }>;
  createdAt?: string;
}

export interface PublicReviewCardData {
  id: string;
  reviewerId?: string;
  reviewerFullName: string;
  reviewerAvatarUrl?: string;
  rating: number;
  comment?: string;
  createdAt: string;
  listingTitle?: string;
  listingImageUrl?: string;
}

export interface ProfileStatItem {
  label: string;
  value: ReactNode;
  icon?: ReactNode;
}

export function IdentityPublicProfileCard({
  headingId,
  variant = 'personal',
  name,
  avatarUrl,
  avatarFallback,
  isVerified,
  verificationLabel = 'Đã xác minh',
  subtitle,
  actions,
  metadata,
  stats,
  children,
}: {
  headingId: string;
  variant?: 'personal' | 'shop';
  name: string;
  avatarUrl?: string | null;
  avatarFallback?: ReactNode;
  isVerified?: boolean;
  verificationLabel?: string;
  subtitle?: ReactNode;
  actions?: ReactNode;
  metadata?: ReactNode;
  stats?: ProfileStatItem[];
  children?: ReactNode;
}) {
  const isShop = variant === 'shop';

  return (
    <section
      className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs"
      aria-labelledby={headingId}
    >
      {/* Dải nhấn mảnh đồng bộ ngôn ngữ thiết kế TechMarket */}
      <div
        aria-hidden="true"
        className={`h-1.5 w-full ${
          isShop
            ? 'bg-gradient-to-r from-lavender-200 via-lavender-300 to-sage-200'
            : 'bg-gradient-to-r from-slate-200 via-slate-300 to-slate-200'
        }`}
      />

      <div className="p-5 sm:p-6">
        {/* Top Row: Avatar + Title + Actions */}
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 items-center gap-4">
            <div
              className={`flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl border text-2xl font-bold ${
                isShop
                  ? 'border-lavender-200 bg-lavender-100 text-lavender-900'
                  : 'border-slate-200 bg-slate-100 text-slate-700'
              }`}
            >
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={`Ảnh đại diện ${name}`}
                  className="h-full w-full object-cover"
                />
              ) : (
                avatarFallback ?? (
                  <span aria-hidden="true">
                    {name ? name.charAt(0).toUpperCase() : 'U'}
                  </span>
                )
              )}
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1
                  id={headingId}
                  className="max-w-full break-words text-xl font-bold tracking-tight text-slate-900 sm:text-2xl"
                >
                  {name}
                </h1>
                {isVerified && (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-sage-100 px-2.5 py-0.5 text-xs font-semibold text-sage-900">
                    <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    {verificationLabel}
                  </span>
                )}
              </div>
              {subtitle && (
                <div className="mt-1 text-sm text-slate-500">{subtitle}</div>
              )}
            </div>
          </div>

          {actions && (
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              {actions}
            </div>
          )}
        </div>

        {/* Clean Flat Stats Strip (no nested grey boxes) */}
        {stats && stats.length > 0 && (
          <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-3 border-t border-slate-100 pt-5 sm:grid-cols-4 sm:divide-x sm:divide-slate-100">
            {stats.map((stat, idx) => (
              <div
                key={stat.label}
                className={`min-w-0 ${idx > 0 ? 'sm:pl-5' : ''}`}
              >
                <dt className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                  {stat.icon}
                  <span>{stat.label}</span>
                </dt>
                <dd className="mt-1 truncate text-sm font-semibold text-slate-900">
                  {stat.value}
                </dd>
              </div>
            ))}
          </dl>
        )}

        {metadata && (
          <dl className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-600">
            {metadata}
          </dl>
        )}

        {children}
      </div>
    </section>
  );
}

export function IdentityPublicProfileTabs({
  ariaLabel,
  activeTab,
  onChange,
  primaryTabId,
  primaryPanelId,
  primaryLabel,
  primaryCount,
  reviewsTabId,
  reviewsPanelId,
  reviewsCount,
}: {
  ariaLabel: string;
  activeTab: 'primary' | 'reviews';
  onChange: (tab: 'primary' | 'reviews') => void;
  primaryTabId: string;
  primaryPanelId: string;
  primaryLabel: string;
  primaryCount: number;
  reviewsTabId: string;
  reviewsPanelId: string;
  reviewsCount: number;
}) {
  const tabs = [
    {
      key: 'primary' as const,
      id: primaryTabId,
      controls: primaryPanelId,
      label: primaryLabel,
      count: primaryCount,
    },
    {
      key: 'reviews' as const,
      id: reviewsTabId,
      controls: reviewsPanelId,
      label: 'Đánh giá',
      count: reviewsCount,
    },
  ];

  return (
    <div
      className="flex gap-2 border-b border-slate-200"
      role="tablist"
      aria-label={ariaLabel}
    >
      {tabs.map((tab) => {
        const selected = activeTab === tab.key;
        return (
          <button
            key={tab.key}
            id={tab.id}
            type="button"
            role="tab"
            aria-selected={selected}
            aria-controls={tab.controls}
            onClick={() => onChange(tab.key)}
            className={`inline-flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition ${
              selected
                ? 'border-cyan-600 text-cyan-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <span>{tab.label}</span>
            <span
              className={`rounded-full px-2 py-0.5 text-xs ${
                selected
                  ? 'bg-cyan-50 text-cyan-700'
                  : 'bg-slate-100 text-slate-500'
              }`}
            >
              {tab.count}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function IdentityPublicListingGrid({
  listings,
  emptyMessage,
  searchPlaceholder = 'Tìm kiếm sản phẩm...',
  showControls = true,
}: {
  listings: PublicListingCardData[];
  emptyMessage: string;
  searchPlaceholder?: string;
  showControls?: boolean;
}) {
  const [keyword, setKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'SOLD'>('ALL');
  const [sortBy, setSortBy] = useState<'newest' | 'price_asc' | 'price_desc'>('newest');

  const hasSoldItems = useMemo(
    () => listings.some((item) => item.status === 'SOLD'),
    [listings],
  );

  const filteredListings = useMemo(() => {
    const normalized = keyword.trim().toLowerCase();
    const list = listings.filter((item) => {
      if (statusFilter === 'ACTIVE' && item.status === 'SOLD') return false;
      if (statusFilter === 'SOLD' && item.status !== 'SOLD') return false;
      if (normalized && !item.title.toLowerCase().includes(normalized)) return false;
      return true;
    });

    if (sortBy === 'price_asc') {
      return [...list].sort((a, b) => (a.price || 0) - (b.price || 0));
    }
    if (sortBy === 'price_desc') {
      return [...list].sort((a, b) => (b.price || 0) - (a.price || 0));
    }
    return list;
  }, [keyword, listings, sortBy, statusFilter]);

  if (listings.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-5 py-14 text-center text-sm text-slate-500">
        <Package className="h-9 w-9 text-slate-300" aria-hidden="true" />
        <p>{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {showControls && (
        <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 sm:max-w-sm">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="text"
              value={keyword}
              onChange={(event) => setKeyword(event.target.value)}
              placeholder={searchPlaceholder}
              className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-9 pr-3 text-sm text-slate-900 outline-none transition focus:border-cyan-600 focus:bg-white"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {hasSoldItems && (
              <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-0.5 text-xs font-medium">
                {[
                  { value: 'ALL' as const, label: 'Tất cả' },
                  { value: 'ACTIVE' as const, label: 'Đang bán' },
                  { value: 'SOLD' as const, label: 'Hết hàng' },
                ].map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setStatusFilter(opt.value)}
                    className={`rounded-lg px-2.5 py-1 transition ${
                      statusFilter === opt.value
                        ? 'bg-white font-semibold text-slate-900 shadow-2xs'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            )}

            <div className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs">
              <SlidersHorizontal className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
              <select
                aria-label="Sắp xếp sản phẩm"
                value={sortBy}
                onChange={(event) =>
                  setSortBy(event.target.value as 'newest' | 'price_asc' | 'price_desc')
                }
                className="bg-transparent font-medium text-slate-700 outline-none"
              >
                <option value="newest">Mới nhất</option>
                <option value="price_asc">Giá thấp → cao</option>
                <option value="price_desc">Giá cao → thấp</option>
              </select>
            </div>
          </div>
        </div>
      )}

      {filteredListings.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white px-5 py-10 text-center text-sm text-slate-500">
          Không tìm thấy sản phẩm phù hợp với từ khóa hoặc bộ lọc hiện tại.
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
          {filteredListings.map((listing) => {
            const imageUrl =
              listing.primaryImageUrl ??
              listing.images?.find((image) => image.isPrimary)?.url ??
              listing.images?.[0]?.url;

            return (
              <Link
                key={listing.id}
                href={`/listings/${listing.id}`}
                className="group overflow-hidden rounded-[12px] border border-slate-200 bg-white shadow-2xs transition hover:border-cyan-200 hover:shadow-sm"
              >
                <div className="relative flex aspect-[4/3] items-center justify-center overflow-hidden bg-slate-100 text-slate-400">
                  {imageUrl ? (
                    <img
                      src={imageUrl}
                      alt={listing.title}
                      loading="lazy"
                      className={`h-full w-full object-cover transition duration-300 group-hover:scale-[1.03] ${
                        listing.status === 'SOLD' ? 'grayscale-[45%]' : ''
                      }`}
                    />
                  ) : (
                    <Package className="h-8 w-8" aria-hidden="true" />
                  )}
                  {listing.status === 'SOLD' && (
                    <span className="absolute right-2.5 top-2.5 rounded-full bg-slate-900/90 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                      Hết hàng
                    </span>
                  )}
                </div>
                <div className="space-y-2 p-3.5">
                  <h2 className="line-clamp-2 min-h-10 text-sm font-medium text-slate-900 group-hover:text-cyan-700">
                    {listing.title}
                  </h2>
                  <p className="tm-price text-base font-bold">
                    {formatPrice(listing.price)}
                  </p>
                  <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-xs text-slate-500">
                    <span className="truncate">
                      {conditionLabel(listing.itemCondition)}
                    </span>
                    {listing.city && (
                      <span className="flex shrink-0 items-center gap-1">
                        <MapPin className="h-3 w-3" aria-hidden="true" />
                        <span className="max-w-[96px] truncate">{listing.city}</span>
                      </span>
                    )}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function IdentityPublicReviewSummary({
  reviews,
  averageRating,
  totalReviews,
  selectedStar,
  onSelectStar,
}: {
  reviews: PublicReviewCardData[];
  averageRating?: number | null;
  totalReviews: number;
  selectedStar: number | null;
  onSelectStar: (star: number | null) => void;
}) {
  const counts = useMemo(() => {
    const map: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    for (const r of reviews) {
      const s = Math.min(5, Math.max(1, Math.round(r.rating)));
      map[s] = (map[s] ?? 0) + 1;
    }
    return map;
  }, [reviews]);

  const computedAvg = useMemo(() => {
    if (typeof averageRating === 'number') return averageRating;
    if (reviews.length === 0) return null;
    const sum = reviews.reduce((acc, r) => acc + r.rating, 0);
    return sum / reviews.length;
  }, [averageRating, reviews]);

  const denominator = Math.max(reviews.length, 1);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
        <div className="flex shrink-0 flex-col items-center justify-center rounded-xl bg-slate-50 px-6 py-4 text-center sm:min-w-[160px]">
          <p className="text-3xl font-bold tabular-nums text-slate-900">
            {computedAvg !== null ? computedAvg.toFixed(1) : '—'}
            <span className="text-sm font-medium text-slate-400"> / 5</span>
          </p>
          <div className="mt-1.5 flex items-center gap-0.5">
            {Array.from({ length: 5 }).map((_, index) => (
              <Star
                key={index}
                className={`h-4 w-4 ${
                  computedAvg !== null && index < Math.round(computedAvg)
                    ? 'fill-status-rating-fill text-status-rating-fill'
                    : 'text-slate-200'
                }`}
                aria-hidden="true"
              />
            ))}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {totalReviews > 0 ? `${totalReviews} lượt đánh giá` : 'Chưa có đánh giá'}
          </p>
        </div>

        <div className="flex-1 space-y-1.5">
          {[5, 4, 3, 2, 1].map((star) => {
            const count = counts[star] ?? 0;
            const pct = reviews.length > 0 ? Math.round((count / denominator) * 100) : 0;
            return (
              <div key={star} className="flex items-center gap-2.5 text-xs">
                <span className="flex w-10 shrink-0 items-center justify-end gap-0.5 font-medium text-slate-600">
                  {star}
                  <Star className="h-3 w-3 fill-status-rating-fill text-status-rating-fill" />
                </span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-amber-400 transition-all"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <span className="w-8 shrink-0 text-right tabular-nums text-slate-500">
                  {count}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {reviews.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-1.5 border-t border-slate-100 pt-3.5">
          <button
            type="button"
            onClick={() => onSelectStar(null)}
            className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
              selectedStar === null
                ? 'bg-slate-900 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Tất cả ({reviews.length})
          </button>
          {[5, 4, 3, 2, 1].map((star) => (
            <button
              key={star}
              type="button"
              onClick={() => onSelectStar(star)}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                selectedStar === star
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {star} sao ({counts[star] ?? 0})
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function IdentityPublicReviewCard({ review }: { review: PublicReviewCardData }) {
  const reviewer = (
    <span className="flex min-w-0 items-center gap-2.5">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-cyan-50 text-xs font-medium text-cyan-700">
        {review.reviewerAvatarUrl ? (
          <img
            src={review.reviewerAvatarUrl}
            alt={`Ảnh đại diện ${review.reviewerFullName}`}
            className="h-full w-full object-cover"
          />
        ) : (
          <span aria-hidden="true">
            {review.reviewerFullName?.charAt(0).toUpperCase() || 'U'}
          </span>
        )}
      </span>
      <span className="truncate text-sm font-semibold text-slate-900">
        {review.reviewerFullName}
      </span>
    </span>
  );

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
      <div className="flex items-start justify-between gap-3">
        {review.reviewerId ? (
          <Link href={`/users/${review.reviewerId}`} className="min-w-0 hover:underline">
            {reviewer}
          </Link>
        ) : (
          reviewer
        )}
        <span className="flex shrink-0 gap-0.5" aria-label={`${review.rating} trên 5 sao`}>
          {Array.from({ length: 5 }).map((_, index) => (
            <Star
              key={index}
              className={`h-3.5 w-3.5 ${
                index < review.rating
                  ? 'fill-status-rating-fill text-status-rating-fill'
                  : 'text-slate-200'
              }`}
              aria-hidden="true"
            />
          ))}
        </span>
      </div>
      <p className="mt-3 text-sm leading-6 text-slate-700">
        {review.comment || 'Khách hàng không để lại nhận xét.'}
      </p>
      {review.listingTitle && (
        <div className="mt-3 flex min-w-0 items-center gap-2.5 rounded-xl bg-slate-50 p-2">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-slate-200 text-slate-400">
            {review.listingImageUrl ? (
              <img src={review.listingImageUrl} alt="" className="h-full w-full object-cover" />
            ) : (
              <Package className="h-4 w-4" aria-hidden="true" />
            )}
          </span>
          <span className="truncate text-xs font-medium text-slate-700">
            {review.listingTitle}
          </span>
        </div>
      )}
      <time dateTime={review.createdAt} className="mt-2 block text-xs text-slate-400">
        {new Date(review.createdAt).toLocaleDateString('vi-VN')}
      </time>
    </article>
  );
}
