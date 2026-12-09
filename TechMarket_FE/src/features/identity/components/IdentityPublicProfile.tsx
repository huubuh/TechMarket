import type { ReactNode } from 'react';
import { MapPin, Package, ShieldCheck, Star } from 'lucide-react';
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

export function IdentityPublicProfileCard({
  headingId,
  name,
  avatarUrl,
  avatarFallback,
  isVerified,
  verificationLabel = 'Đã xác minh',
  subtitle,
  actions,
  metadata,
  children,
}: {
  headingId: string;
  name: string;
  avatarUrl?: string | null;
  avatarFallback?: ReactNode;
  isVerified?: boolean;
  verificationLabel?: string;
  subtitle?: ReactNode;
  actions?: ReactNode;
  metadata?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <section
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
      aria-labelledby={headingId}
    >
      <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
        <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-cyan-50 text-2xl font-semibold text-cyan-700">
          {avatarUrl ? (
            <img src={avatarUrl} alt={`Ảnh đại diện ${name}`} className="h-full w-full object-cover" />
          ) : avatarFallback ?? (
            <span aria-hidden="true">{name ? name.charAt(0).toUpperCase() : 'U'}</span>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 id={headingId} className="text-2xl font-semibold text-slate-900">{name}</h1>
            {isVerified && (
              <span className="inline-flex items-center gap-1 rounded-full bg-status-success-soft px-2.5 py-1 text-xs font-medium text-status-success">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                {verificationLabel}
              </span>
            )}
          </div>
          {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
          {metadata && (
            <dl className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-600">
              {metadata}
            </dl>
          )}
        </div>

        {actions && <div className="flex shrink-0 flex-wrap gap-2 sm:justify-end">{actions}</div>}
      </div>
      {children}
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
    <div className="border-b border-slate-200" role="tablist" aria-label={ariaLabel}>
      {tabs.map((tab) => (
        <button
          key={tab.key}
          id={tab.id}
          type="button"
          role="tab"
          aria-selected={activeTab === tab.key}
          aria-controls={tab.controls}
          onClick={() => onChange(tab.key)}
          className={`border-b-2 px-4 py-3 text-sm font-medium transition ${
            activeTab === tab.key
              ? 'border-cyan-600 text-cyan-700'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          {tab.label} ({tab.count})
        </button>
      ))}
    </div>
  );
}

export function IdentityPublicListingGrid({
  listings,
  emptyMessage,
}: {
  listings: PublicListingCardData[];
  emptyMessage: string;
}) {
  if (listings.length === 0) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white px-5 py-10 text-center text-sm text-slate-500">
        {emptyMessage}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {listings.map((listing) => {
        const imageUrl = listing.primaryImageUrl
          ?? listing.images?.find((image) => image.isPrimary)?.url
          ?? listing.images?.[0]?.url;

        return (
          <Link
            key={listing.id}
            href={`/listings/${listing.id}`}
            className="group overflow-hidden rounded-[12px] border border-slate-200 bg-white shadow-sm transition hover:border-cyan-200"
          >
            <div className="relative flex h-44 items-center justify-center overflow-hidden bg-slate-100 text-slate-400">
              {imageUrl ? (
                <img
                  src={imageUrl}
                  alt={listing.title}
                  className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.02]"
                />
              ) : (
                <Package className="h-8 w-8" aria-hidden="true" />
              )}
              {listing.status === 'SOLD' && (
                <span className="absolute right-3 top-3 rounded-full bg-slate-900/90 px-2.5 py-1 text-xs font-semibold text-white">
                  Hết hàng
                </span>
              )}
            </div>
            <div className="space-y-2 p-4">
              <h2 className="line-clamp-2 min-h-10 text-sm font-medium text-slate-900">{listing.title}</h2>
              <p className="tm-price font-semibold">{formatPrice(listing.price)}</p>
              <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-3 text-xs text-slate-500">
                <span className="truncate">
                  {conditionLabel(listing.itemCondition)}
                </span>
                {listing.city && (
                  <span className="flex shrink-0 items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                    {listing.city}
                  </span>
                )}
              </div>
            </div>
          </Link>
        );
      })}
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
          <span aria-hidden="true">{review.reviewerFullName?.charAt(0).toUpperCase() || 'U'}</span>
        )}
      </span>
      <span className="truncate text-sm font-medium text-slate-900">{review.reviewerFullName}</span>
    </span>
  );

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        {review.reviewerId ? (
          <Link href={`/users/${review.reviewerId}`} className="min-w-0">{reviewer}</Link>
        ) : reviewer}
        <span className="flex shrink-0" aria-label={`${review.rating} trên 5 sao`}>
          {Array.from({ length: 5 }).map((_, index) => (
            <Star
              key={index}
              className={`h-3.5 w-3.5 ${
                index < review.rating ? 'fill-status-rating-fill text-status-rating-fill' : 'text-slate-200'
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
            <span className="truncate text-sm text-slate-700">{review.listingTitle}</span>
          </div>
        )}
      <time dateTime={review.createdAt} className="mt-2 block text-xs text-slate-400">
        {new Date(review.createdAt).toLocaleDateString('vi-VN')}
      </time>
    </article>
  );
}
