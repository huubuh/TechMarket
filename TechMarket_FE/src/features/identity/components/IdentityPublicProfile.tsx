import { useMemo, useState, type ReactNode } from 'react';
import {
  CheckCircle2,
  ChevronRight,
  Clock,
  Layers,
  MapPin,
  Package,
  RotateCcw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Star,
  Store,
  Tag,
  X,
} from 'lucide-react';
import Link from '@/components/ui/Link';
import { formatPrice } from '@/lib/format';
import { conditionLabel } from '@/features/listing/config/listingFormConfig';
import { getSpecSummary } from '@/features/listing/utils/listingSearchUtils';

export interface PublicListingCardData {
  id: string;
  title: string;
  price: number;
  status?: string;
  listingScope?: 'PERSONAL' | 'SHOP';
  itemCondition?: string;
  categoryName?: string;
  categorySlug?: string;
  specifications?: Record<string, unknown>;
  city?: string;
  primaryImageUrl?: string;
  images?: Array<{ url: string; isPrimary?: boolean }>;
  viewCount?: number;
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
  listingId?: string;
  listingTitle?: string;
  listingImageUrl?: string;
  listingPrice?: number | null;
  listingStatus?: string | null;
}

export interface PublicSoldItemData {
  orderId: number;
  listingId?: string | null;
  title: string;
  imageUrl?: string | null;
  categoryName?: string | null;
  categorySlug?: string | null;
  itemCondition?: string | null;
  price: number;
  quantity: number;
  city?: string | null;
  soldAt?: string | null;
  listingViewable?: boolean;
  reviewRating?: number | null;
  reviewComment?: string | null;
  reviewerName?: string | null;
}

export interface ProfileStatItem {
  label: string;
  value: ReactNode;
  icon?: ReactNode;
  onClick?: () => void;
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
      className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs"
      aria-labelledby={headingId}
    >
      {/* Cover Banner tinh tế tạo điểm nhấn như trang gian hàng TMĐT */}
      <div
        aria-hidden="true"
        className={`relative z-0 h-24 w-full overflow-hidden sm:h-28 ${
          isShop
            ? 'bg-gradient-to-r from-slate-900 via-slate-800 to-lavender-900'
            : 'border-b border-slate-100 bg-gradient-to-r from-slate-100 via-slate-50 to-lavender-100/70'
        }`}
      >
        <div
          className={`absolute inset-0 ${
            isShop
              ? 'bg-[radial-gradient(circle_at_85%_20%,rgba(221,210,238,0.22),transparent_48%)]'
              : 'bg-[radial-gradient(circle_at_85%_20%,rgba(148,163,184,0.16),transparent_50%)]'
          }`}
        />
        {isShop && (
          <div className="absolute right-5 top-4 hidden items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold text-white/90 backdrop-blur-xs sm:inline-flex">
            <Store className="h-3.5 w-3.5" />
            Gian hàng chính thức TechMarket
          </div>
        )}
      </div>

      <div className="relative z-10 px-5 pb-6 sm:px-6">
        {/* Top Row: Overlapping Avatar + Name + Actions */}
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex min-w-0 items-end gap-4">
            <div
              className={`relative z-10 -mt-10 flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl text-2xl font-bold ring-4 ring-white shadow-md sm:-mt-12 sm:h-24 sm:w-24 ${
                isShop
                  ? 'bg-lavender-100 text-lavender-900'
                  : 'bg-slate-900 text-white'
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

            <div className="min-w-0 flex-1 pb-0.5 pt-2">
              <div className="flex flex-wrap items-center gap-2">
                <h1
                  id={headingId}
                  className="max-w-full break-words text-xl font-bold tracking-tight text-slate-900 sm:text-2xl"
                >
                  {name}
                </h1>
                {isVerified && (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200/70">
                    <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    {verificationLabel}
                  </span>
                )}
              </div>
              {subtitle && (
                <div className="mt-1 text-xs text-slate-500 sm:text-sm">{subtitle}</div>
              )}
            </div>
          </div>

          {actions && (
            <div className="flex shrink-0 flex-wrap items-center gap-2 lg:pb-0.5">
              {actions}
            </div>
          )}
        </div>

        {/* Clean Stats Strip */}
        {stats && stats.length > 0 && (
          <dl className="mt-5 grid grid-cols-2 gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 sm:grid-cols-4 sm:gap-0 sm:divide-x sm:divide-slate-200/70">
            {stats.map((stat, idx) => {
              const inner = (
                <>
                  <dt className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                    {stat.icon}
                    <span>{stat.label}</span>
                  </dt>
                  <dd className="mt-1 truncate text-sm font-bold text-slate-900">
                    {stat.value}
                  </dd>
                </>
              );
              return stat.onClick ? (
                <button
                  key={stat.label}
                  type="button"
                  onClick={stat.onClick}
                  className={`min-w-0 text-left transition hover:opacity-75 ${
                    idx > 0 ? 'sm:pl-4' : ''
                  } ${idx < stats.length - 1 ? 'sm:pr-4' : ''}`}
                >
                  {inner}
                </button>
              ) : (
                <div
                  key={stat.label}
                  className={`min-w-0 ${idx > 0 ? 'sm:pl-4' : ''} ${
                    idx < stats.length - 1 ? 'sm:pr-4' : ''
                  }`}
                >
                  {inner}
                </div>
              );
            })}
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
  soldTabId,
  soldPanelId,
  soldLabel = 'Đã bán',
  soldCount,
  reviewsTabId,
  reviewsPanelId,
  reviewsCount,
}: {
  ariaLabel: string;
  activeTab: 'primary' | 'sold' | 'reviews';
  onChange: (tab: 'primary' | 'sold' | 'reviews') => void;
  primaryTabId: string;
  primaryPanelId: string;
  primaryLabel: string;
  primaryCount: number;
  soldTabId?: string;
  soldPanelId?: string;
  soldLabel?: string;
  soldCount?: number;
  reviewsTabId: string;
  reviewsPanelId: string;
  reviewsCount: number;
}) {
  const tabs: Array<{
    key: 'primary' | 'sold' | 'reviews';
    id: string;
    controls: string;
    label: string;
    count: number;
  }> = [
    {
      key: 'primary',
      id: primaryTabId,
      controls: primaryPanelId,
      label: primaryLabel,
      count: primaryCount,
    },
  ];

  if (typeof soldCount === 'number' && soldTabId && soldPanelId) {
    tabs.push({
      key: 'sold',
      id: soldTabId,
      controls: soldPanelId,
      label: soldLabel,
      count: soldCount,
    });
  }

  tabs.push({
    key: 'reviews',
    id: reviewsTabId,
    controls: reviewsPanelId,
    label: 'Đánh giá',
    count: reviewsCount,
  });

  return (
    <div
      className="flex gap-1 overflow-x-auto border-b border-slate-200"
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
            className={`inline-flex shrink-0 items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition ${
              selected
                ? 'border-slate-900 text-slate-900'
                : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            <span>{tab.label}</span>
            <span
              className={`rounded-full px-2 py-0.5 text-xs ${
                selected
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600'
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

export function IdentityPublicSoldGrid({
  items,
  emptyMessage = 'Chưa có sản phẩm nào được giao dịch thành công.',
}: {
  items: PublicSoldItemData[];
  emptyMessage?: string;
}) {
  const [keyword, setKeyword] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');

  const categories = useMemo(() => {
    const map = new Map<string, { key: string; name: string; count: number }>();
    for (const item of items) {
      const name = item.categoryName?.trim() || 'Khác';
      const key = item.categorySlug?.trim() || name;
      const existing = map.get(key);
      if (existing) existing.count += 1;
      else map.set(key, { key, name, count: 1 });
    }
    return Array.from(map.values()).sort((a, b) => b.count - a.count);
  }, [items]);

  const filtered = useMemo(() => {
    const kw = keyword.trim().toLowerCase();
    return items.filter((item) => {
      if (selectedCategory !== 'ALL') {
        const key = item.categorySlug?.trim() || item.categoryName?.trim() || 'Khác';
        if (key !== selectedCategory) return false;
      }
      if (kw) {
        const matchTitle = item.title.toLowerCase().includes(kw);
        const matchCat = (item.categoryName ?? '').toLowerCase().includes(kw);
        if (!matchTitle && !matchCat) return false;
      }
      return true;
    });
  }, [items, keyword, selectedCategory]);

  const totalUnitsSold = useMemo(
    () => items.reduce((sum, item) => sum + (item.quantity || 1), 0),
    [items],
  );

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-slate-200 bg-white px-5 py-16 text-center text-sm text-slate-500">
        <CheckCircle2 className="h-9 w-9 text-slate-300" aria-hidden="true" />
        <p className="font-medium text-slate-700">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
            <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              Lịch sử sản phẩm đã bán thành công ({totalUnitsSold} sản phẩm)
            </h2>
            <p className="text-xs text-slate-500">
              Các đơn hàng đã giao thành công trên TechMarket giúp bạn kiểm chứng độ uy tín của người bán.
            </p>
          </div>
        </div>

        <div className="relative w-full sm:w-64">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="text"
            value={keyword}
            onChange={(event) => setKeyword(event.target.value)}
            placeholder="Tìm trong sản phẩm đã bán..."
            className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-9 pr-8 text-xs text-slate-900 outline-none transition focus:border-slate-900 focus:bg-white"
          />
          {keyword && (
            <button
              type="button"
              aria-label="Xóa từ khóa"
              onClick={() => setKeyword('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {categories.length > 1 && (
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedCategory('ALL')}
            className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
              selectedCategory === 'ALL'
                ? 'border-slate-900 bg-slate-900 text-white'
                : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
            }`}
          >
            Tất cả ({items.length})
          </button>
          {categories.map((cat) => (
            <button
              key={cat.key}
              type="button"
              onClick={() => setSelectedCategory(cat.key)}
              className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                selectedCategory === cat.key
                  ? 'border-slate-900 bg-slate-900 text-white'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
              }`}
            >
              {cat.name} ({cat.count})
            </button>
          ))}
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          Không tìm thấy sản phẩm đã bán nào khớp với từ khóa.
        </div>
      ) : (
        <div className="grid gap-3.5 md:grid-cols-2">
          {filtered.map((item) => {
            const canOpenListing = Boolean(item.listingId && item.listingViewable);
            const cardBody = (
              <div className="flex h-full flex-col justify-between gap-3">
                <div className="flex items-start gap-3.5">
                  <div className="relative flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200/80 bg-slate-100 text-slate-400">
                    {item.imageUrl ? (
                      <img
                        src={item.imageUrl}
                        alt={item.title}
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <Package className="h-6 w-6" aria-hidden="true" />
                    )}
                    <span className="absolute inset-x-0 bottom-0 bg-emerald-600/90 py-0.5 text-center text-[10px] font-bold text-white">
                      Đã bán
                    </span>
                  </div>

                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {item.categoryName && (
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                          {item.categoryName}
                        </span>
                      )}
                      {item.itemCondition && (
                        <span className="rounded-md bg-slate-50 px-2 py-0.5 text-[10px] font-medium text-slate-500 ring-1 ring-slate-200/70">
                          {conditionLabel(item.itemCondition)}
                        </span>
                      )}
                    </div>

                    <h3 className="line-clamp-2 text-sm font-bold text-slate-900 group-hover:text-slate-700">
                      {item.title}
                    </h3>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                      <span className="font-bold text-slate-900">
                        {formatPrice(item.price)}
                      </span>
                      {item.quantity > 1 && (
                        <span className="text-slate-500">SL: {item.quantity}</span>
                      )}
                      {item.soldAt && (
                        <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                          <Clock className="h-3 w-3" aria-hidden="true" />
                          {new Date(item.soldAt).toLocaleDateString('vi-VN')}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {item.reviewRating != null ? (
                  <div className="flex items-start justify-between gap-2 rounded-xl bg-amber-50/70 px-3 py-2 text-xs text-slate-700 ring-1 ring-amber-200/60">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="inline-flex items-center gap-0.5 font-bold text-amber-700">
                          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                          {item.reviewRating}.0
                        </span>
                        {item.reviewerName && (
                          <span className="truncate text-[11px] text-slate-500">
                            · {item.reviewerName}
                          </span>
                        )}
                      </div>
                      {item.reviewComment && (
                        <p className="mt-0.5 line-clamp-2 text-[11px] text-slate-600">
                          “{item.reviewComment}”
                        </p>
                      )}
                    </div>
                    {canOpenListing && (
                      <span className="inline-flex shrink-0 items-center gap-0.5 self-center text-[11px] font-semibold text-slate-700 group-hover:text-slate-950">
                        Xem tin
                        <ChevronRight className="h-3.5 w-3.5" />
                      </span>
                    )}
                  </div>
                ) : (
                  <div className="flex items-center justify-between border-t border-slate-100 pt-2 text-[11px] text-slate-500">
                    <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Giao dịch hoàn tất
                    </span>
                    {canOpenListing && (
                      <span className="inline-flex items-center gap-0.5 font-semibold text-slate-700 group-hover:text-slate-950">
                        Xem sản phẩm
                        <ChevronRight className="h-3.5 w-3.5" />
                      </span>
                    )}
                  </div>
                )}
              </div>
            );

            return canOpenListing ? (
              <Link
                key={item.orderId}
                href={`/listings/${item.listingId}`}
                className="group block rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs transition hover:border-slate-300 hover:shadow-md"
              >
                {cardBody}
              </Link>
            ) : (
              <article
                key={item.orderId}
                className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs"
              >
                {cardBody}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function IdentityPublicListingGrid({
  listings,
  emptyMessage,
  searchPlaceholder = 'Tìm kiếm sản phẩm...',
  showControls = true,
  soldLabel = 'Đã bán',
}: {
  listings: PublicListingCardData[];
  emptyMessage: string;
  searchPlaceholder?: string;
  showControls?: boolean;
  soldLabel?: string;
}) {
  const [keyword, setKeyword] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [selectedCondition, setSelectedCondition] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'SOLD'>('ALL');
  const [sortBy, setSortBy] = useState<'newest' | 'price_asc' | 'price_desc'>('newest');

  const activeCount = useMemo(
    () => listings.filter((item) => item.status !== 'SOLD').length,
    [listings],
  );
  const soldCount = useMemo(
    () => listings.filter((item) => item.status === 'SOLD').length,
    [listings],
  );

  // Tự gom danh mục hiện có của cửa hàng / người bán kèm số lượng.
  const categories = useMemo(() => {
    const map = new Map<string, { key: string; name: string; count: number }>();
    for (const item of listings) {
      const name = item.categoryName?.trim() || 'Khác';
      const key = item.categorySlug?.trim() || name;
      const existing = map.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(key, { key, name, count: 1 });
      }
    }
    return Array.from(map.values()).sort((a, b) => b.count - a.count);
  }, [listings]);

  // Tự gom tình trạng hiện có trong gian hàng.
  const conditions = useMemo(() => {
    const map = new Map<string, { value: string; label: string; count: number }>();
    for (const item of listings) {
      if (!item.itemCondition) continue;
      const existing = map.get(item.itemCondition);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(item.itemCondition, {
          value: item.itemCondition,
          label: conditionLabel(item.itemCondition) || item.itemCondition,
          count: 1,
        });
      }
    }
    return Array.from(map.values()).sort((a, b) => b.count - a.count);
  }, [listings]);

  const filteredListings = useMemo(() => {
    const normalized = keyword.trim().toLowerCase();
    const list = listings.filter((item) => {
      if (statusFilter === 'ACTIVE' && item.status === 'SOLD') return false;
      if (statusFilter === 'SOLD' && item.status !== 'SOLD') return false;

      if (selectedCategory !== 'ALL') {
        const key = item.categorySlug?.trim() || item.categoryName?.trim() || 'Khác';
        if (key !== selectedCategory) return false;
      }

      if (selectedCondition !== 'ALL' && item.itemCondition !== selectedCondition) {
        return false;
      }

      if (normalized) {
        const specText = getSpecSummary(item.categorySlug, item.specifications).toLowerCase();
        const catText = (item.categoryName ?? '').toLowerCase();
        if (
          !item.title.toLowerCase().includes(normalized) &&
          !catText.includes(normalized) &&
          !specText.includes(normalized)
        ) {
          return false;
        }
      }

      return true;
    });

    if (sortBy === 'price_asc') {
      return [...list].sort((a, b) => (a.price || 0) - (b.price || 0));
    }
    if (sortBy === 'price_desc') {
      return [...list].sort((a, b) => (b.price || 0) - (a.price || 0));
    }
    // Mặc định đưa sản phẩm đang bán lên trên, mới nhất trước.
    return [...list].sort((a, b) => {
      const aSold = a.status === 'SOLD' ? 1 : 0;
      const bSold = b.status === 'SOLD' ? 1 : 0;
      if (aSold !== bSold) return aSold - bSold;
      const aTime = a.createdAt ? new Date(a.createdAt).getTime() : 0;
      const bTime = b.createdAt ? new Date(b.createdAt).getTime() : 0;
      return bTime - aTime;
    });
  }, [keyword, listings, selectedCategory, selectedCondition, sortBy, statusFilter]);

  const hasActiveFilters =
    Boolean(keyword.trim()) ||
    selectedCategory !== 'ALL' ||
    selectedCondition !== 'ALL' ||
    statusFilter !== 'ALL';

  const resetFilters = () => {
    setKeyword('');
    setSelectedCategory('ALL');
    setSelectedCondition('ALL');
    setStatusFilter('ALL');
  };

  if (listings.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-slate-200 bg-white px-5 py-16 text-center text-sm text-slate-500">
        <Package className="h-9 w-9 text-slate-300" aria-hidden="true" />
        <p className="font-medium text-slate-700">{emptyMessage}</p>
      </div>
    );
  }

  const showSidebar = showControls && (categories.length > 1 || conditions.length > 1);

  return (
    <div className={showSidebar ? 'grid items-start gap-5 lg:grid-cols-[230px_minmax(0,1fr)]' : 'space-y-4'}>
      {/* Sidebar phân loại danh mục & tình trạng trên Desktop (kiểu gian hàng TMĐT) */}
      {showSidebar && (
        <aside className="hidden space-y-5 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs lg:sticky lg:top-28 lg:block">
          {categories.length > 0 && (
            <div>
              <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-500">
                <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                Danh mục sản phẩm
              </h3>
              <ul className="mt-2.5 space-y-1">
                <li>
                  <button
                    type="button"
                    onClick={() => setSelectedCategory('ALL')}
                    className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold transition ${
                      selectedCategory === 'ALL'
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <span className="truncate">Tất cả sản phẩm</span>
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[11px] ${
                        selectedCategory === 'ALL'
                          ? 'bg-white/20 text-white'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {listings.length}
                    </span>
                  </button>
                </li>
                {categories.map((cat) => {
                  const active = selectedCategory === cat.key;
                  return (
                    <li key={cat.key}>
                      <button
                        type="button"
                        onClick={() => setSelectedCategory(cat.key)}
                        className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs font-medium transition ${
                          active
                            ? 'bg-slate-900 font-semibold text-white'
                            : 'text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <span className="truncate">{cat.name}</span>
                        <span
                          className={`rounded-full px-1.5 py-0.5 text-[11px] ${
                            active
                              ? 'bg-white/20 text-white'
                              : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {cat.count}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {conditions.length > 1 && (
            <div className="border-t border-slate-100 pt-4">
              <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-500">
                <Tag className="h-3.5 w-3.5" aria-hidden="true" />
                Tình trạng
              </h3>
              <ul className="mt-2.5 space-y-1">
                <li>
                  <button
                    type="button"
                    onClick={() => setSelectedCondition('ALL')}
                    className={`flex w-full items-center justify-between rounded-xl px-3 py-1.5 text-left text-xs font-medium transition ${
                      selectedCondition === 'ALL'
                        ? 'bg-slate-100 font-semibold text-slate-900'
                        : 'text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <span>Tất cả tình trạng</span>
                    <span className="text-[11px] text-slate-400">{listings.length}</span>
                  </button>
                </li>
                {conditions.map((cond) => {
                  const active = selectedCondition === cond.value;
                  return (
                    <li key={cond.value}>
                      <button
                        type="button"
                        onClick={() => setSelectedCondition(cond.value)}
                        className={`flex w-full items-center justify-between rounded-xl px-3 py-1.5 text-left text-xs font-medium transition ${
                          active
                            ? 'bg-slate-100 font-semibold text-slate-900'
                            : 'text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        <span className="truncate">{cond.label}</span>
                        <span className="text-[11px] text-slate-400">{cond.count}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {hasActiveFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 py-2 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Đặt lại bộ lọc
            </button>
          )}
        </aside>
      )}

      {/* Khu vực nội dung chính: Thanh tìm kiếm + Lọc trạng thái + Sắp xếp + Lưới sản phẩm */}
      <div className="min-w-0 space-y-4">
        {/* Chip danh mục cuộn ngang cho Mobile/Tablet */}
        {showControls && categories.length > 1 && (
          <div className="tm-horizontal-scroll flex items-center gap-2 overflow-x-auto pb-1 lg:hidden">
            <button
              type="button"
              onClick={() => setSelectedCategory('ALL')}
              className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                selectedCategory === 'ALL'
                  ? 'border-slate-900 bg-slate-900 text-white'
                  : 'border-slate-200 bg-white text-slate-700'
              }`}
            >
              Tất cả ({listings.length})
            </button>
            {categories.map((cat) => (
              <button
                key={cat.key}
                type="button"
                onClick={() => setSelectedCategory(cat.key)}
                className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                  selectedCategory === cat.key
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-200 bg-white text-slate-700'
                }`}
              >
                {cat.name} ({cat.count})
              </button>
            ))}
          </div>
        )}

        {showControls && (
          <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-xs sm:flex-row sm:items-center sm:justify-between">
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
                className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-9 pr-8 text-xs text-slate-900 outline-none transition focus:border-slate-900 focus:bg-white sm:text-sm"
              />
              {keyword && (
                <button
                  type="button"
                  aria-label="Xóa từ khóa"
                  onClick={() => setKeyword('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {soldCount > 0 && (
                <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-0.5 text-xs font-medium">
                  {[
                    { value: 'ALL' as const, label: `Tất cả (${listings.length})` },
                    { value: 'ACTIVE' as const, label: `Đang bán (${activeCount})` },
                    { value: 'SOLD' as const, label: `${soldLabel} (${soldCount})` },
                  ].map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setStatusFilter(opt.value)}
                      className={`rounded-lg px-2.5 py-1 transition ${
                        statusFilter === opt.value
                          ? 'bg-slate-900 font-semibold text-white'
                          : 'text-slate-600 hover:text-slate-900'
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
                  className="bg-transparent font-semibold text-slate-700 outline-none"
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
          <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-slate-200 bg-white px-5 py-12 text-center text-sm text-slate-500">
            <p>Không tìm thấy sản phẩm phù hợp với từ khóa hoặc bộ lọc hiện tại.</p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="mt-1 inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Xem tất cả sản phẩm
              </button>
            )}
          </div>
        ) : (
          <div
            className={`grid grid-cols-2 gap-4 ${
              showSidebar ? 'md:grid-cols-3' : 'md:grid-cols-3 lg:grid-cols-4'
            }`}
          >
            {filteredListings.map((listing) => {
              const imageUrl =
                listing.primaryImageUrl ??
                listing.images?.find((image) => image.isPrimary)?.url ??
                listing.images?.[0]?.url;
              const isSold = listing.status === 'SOLD';
              const specSummary = getSpecSummary(
                listing.categorySlug,
                listing.specifications,
              );

              return (
                <Link
                  key={listing.id}
                  href={`/listings/${listing.id}`}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs transition duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md"
                >
                  <div className="relative flex aspect-[4/3] items-center justify-center overflow-hidden bg-slate-100 text-slate-400">
                    {imageUrl ? (
                      <img
                        src={imageUrl}
                        alt={listing.title}
                        loading="lazy"
                        className={`h-full w-full object-cover transition duration-300 group-hover:scale-[1.03] ${
                          isSold ? 'opacity-75 grayscale-[45%]' : ''
                        }`}
                      />
                    ) : (
                      <Package className="h-8 w-8" aria-hidden="true" />
                    )}

                    {listing.itemCondition && !isSold && (
                      <span className="absolute left-2.5 top-2.5 rounded-full bg-white/95 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 shadow-xs">
                        {conditionLabel(listing.itemCondition)}
                      </span>
                    )}

                    {isSold && (
                      <>
                        <div className="absolute inset-0 bg-slate-900/20" />
                        <span className="absolute right-2.5 top-2.5 rounded-full bg-slate-900/90 px-2.5 py-1 text-[11px] font-bold text-white shadow-sm">
                          {soldLabel}
                        </span>
                      </>
                    )}
                  </div>

                  <div className="flex flex-1 flex-col p-3.5">
                    {listing.categoryName && (
                      <span className="mb-1 w-fit rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                        {listing.categoryName}
                      </span>
                    )}
                    <h2 className="line-clamp-2 min-h-10 text-sm font-semibold leading-5 text-slate-900 transition-colors group-hover:text-slate-700">
                      {listing.title}
                    </h2>
                    {specSummary && (
                      <p className="mt-1 truncate text-[11px] text-slate-500">
                        {specSummary}
                      </p>
                    )}
                    <p
                      className={`tm-price mt-2 text-base font-bold ${
                        isSold ? 'text-slate-500 line-through decoration-slate-300' : 'text-slate-950'
                      }`}
                    >
                      {formatPrice(listing.price)}
                    </p>
                    <div className="mt-auto flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-[11px] text-slate-500">
                      <span className="truncate">
                        {isSold ? soldLabel : conditionLabel(listing.itemCondition) || 'Đang bán'}
                      </span>
                      {listing.city && (
                        <span className="flex shrink-0 items-center gap-1">
                          <MapPin className="h-3 w-3" aria-hidden="true" />
                          <span className="max-w-[92px] truncate">{listing.city}</span>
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
    <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs">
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
      <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-slate-100 text-xs font-bold text-slate-700">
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
      <div className="min-w-0">
        <span className="block truncate text-sm font-semibold text-slate-900">
          {review.reviewerFullName}
        </span>
        <time dateTime={review.createdAt} className="block text-[11px] text-slate-400">
          {new Date(review.createdAt).toLocaleDateString('vi-VN')}
        </time>
      </div>
    </span>
  );

  const productPreviewContent = (
    <>
      <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200/80 bg-white text-slate-400">
        {review.listingImageUrl ? (
          <img src={review.listingImageUrl} alt="" className="h-full w-full object-cover" />
        ) : (
          <Package className="h-4 w-4" aria-hidden="true" />
        )}
      </span>
      <div className="min-w-0 flex-1">
        <span className="block truncate text-xs font-semibold text-slate-900 group-hover/product:text-slate-700">
          {review.listingTitle}
        </span>
        <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
          {typeof review.listingPrice === 'number' && (
            <span className="font-semibold text-slate-700">
              {formatPrice(review.listingPrice)}
            </span>
          )}
          {review.listingStatus === 'SOLD' && (
            <span className="rounded bg-slate-200/80 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
              Đã bán
            </span>
          )}
        </div>
      </div>
      {review.listingId && (
        <span className="inline-flex shrink-0 items-center gap-0.5 text-xs font-semibold text-slate-500 transition group-hover/product:translate-x-0.5 group-hover/product:text-slate-900">
          Xem sản phẩm
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
      )}
    </>
  );

  return (
    <article className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs transition hover:border-slate-300">
      <div className="flex items-start justify-between gap-3">
        {review.reviewerId ? (
          <Link href={`/users/${review.reviewerId}`} className="min-w-0 hover:underline">
            {reviewer}
          </Link>
        ) : (
          reviewer
        )}
        <span className="flex shrink-0 gap-0.5 pt-0.5" aria-label={`${review.rating} trên 5 sao`}>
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

      {review.listingTitle &&
        (review.listingId ? (
          <Link
            href={`/listings/${review.listingId}`}
            className="group/product mt-3 flex min-w-0 items-center gap-3 rounded-xl border border-slate-200/80 bg-slate-50/80 p-2.5 transition hover:border-slate-300 hover:bg-slate-100/80"
          >
            {productPreviewContent}
          </Link>
        ) : (
          <div className="mt-3 flex min-w-0 items-center gap-3 rounded-xl border border-slate-100 bg-slate-50 p-2.5">
            {productPreviewContent}
          </div>
        ))}
    </article>
  );
}
