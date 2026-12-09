import Link from '@/components/ui/Link';
import { ArrowUpRight, MapPin, Package } from 'lucide-react';
import type { LinkedListingSummary } from '../types';

const CONDITION_LABELS: Record<string, string> = {
  NEW: 'Mới 100%',
  LIKE_NEW: 'Như mới',
  GOOD: 'Tốt',
  FAIR: 'Khá',
  FOR_PARTS: 'Lấy linh kiện',
};

function formatPrice(price: number | null) {
  if (price == null) return 'Liên hệ';
  return `${new Intl.NumberFormat('vi-VN').format(price)} ₫`;
}

interface LinkedListingCardProps {
  listing: LinkedListingSummary;
  compact?: boolean;
}

export default function LinkedListingCard({ listing, compact = false }: LinkedListingCardProps) {
  const isSold = listing.status && listing.status !== 'ACTIVE';
  const conditionText = listing.condition ? CONDITION_LABELS[listing.condition] ?? listing.condition : null;

  if (compact) {
    return (
      <div className="inline-flex max-w-full items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-700">
        <Package className="h-3.5 w-3.5 shrink-0 text-slate-500" aria-hidden="true" />
        <span className="truncate font-medium">{listing.title}</span>
        <span className="shrink-0 font-semibold text-slate-900">{formatPrice(listing.price)}</span>
      </div>
    );
  }

  return (
    <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 transition hover:border-slate-300">
      <div className="mb-2 flex items-center justify-between gap-2 text-xs font-medium text-slate-500">
        <span className="inline-flex items-center gap-1.5">
          <Package className="h-3.5 w-3.5 text-slate-600" aria-hidden="true" />
          Sản phẩm đính kèm trên sàn
        </span>
        {isSold && (
          <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700">
            Ngừng bán / Đã bán
          </span>
        )}
      </div>

      <Link
        href={`/listings/${listing.id}`}
        className="group flex items-center gap-3.5 rounded-lg bg-white p-2.5 ring-1 ring-slate-200/80 transition hover:ring-slate-400"
      >
        <div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-slate-100">
          {listing.imageUrl ? (
            <img
              src={listing.imageUrl}
              alt={listing.title}
              className="h-full w-full object-cover transition duration-200 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-slate-400">
              <Package className="h-6 w-6" aria-hidden="true" />
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1 space-y-1">
          <p className="line-clamp-1 text-sm font-semibold text-slate-900 group-hover:underline">
            {listing.title}
          </p>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
            <span className="text-sm font-bold text-slate-900">{formatPrice(listing.price)}</span>
            {conditionText && (
              <>
                <span aria-hidden="true">•</span>
                <span>{conditionText}</span>
              </>
            )}
            {listing.categoryName && (
              <>
                <span aria-hidden="true">•</span>
                <span>{listing.categoryName}</span>
              </>
            )}
            {listing.city && (
              <>
                <span aria-hidden="true">•</span>
                <span className="inline-flex items-center gap-0.5">
                  <MapPin className="h-3 w-3" aria-hidden="true" />
                  {listing.city}
                </span>
              </>
            )}
          </div>
        </div>

        <span className="hidden shrink-0 items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition group-hover:bg-slate-800 sm:inline-flex">
          Xem tin
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
      </Link>
    </div>
  );
}
