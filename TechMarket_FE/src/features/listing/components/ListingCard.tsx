import { useState } from 'react';
import { ImageIcon, MapPin } from 'lucide-react';
import Link from '@/components/ui/Link';

export interface ListingCardItem {
  id: string;
  title: string;
  price: number;
  itemCondition?: string;
  listingType?: string;
  primaryImageUrl?: string;
  categoryName?: string;
  sellerName?: string;
  city?: string;
  viewCount?: number;
  createdAt?: string;
}

interface ListingCardProps {
  item: ListingCardItem;
}

const CONDITION_LABELS: Record<string, string> = {
  NEW: 'Mới',
  LIKE_NEW: 'Như mới',
  GOOD: 'Tốt',
  FAIR: 'Khá',
};

function formatPrice(price: number) {
  return new Intl.NumberFormat('vi-VN').format(Number(price) || 0) + ' ₫';
}

export default function ListingCard({ item }: ListingCardProps) {
  const [imageFailed, setImageFailed] = useState(false);
  const condition = item.itemCondition ? CONDITION_LABELS[item.itemCondition] ?? item.itemCondition : '';

  return (
    <Link href={`/listings/${item.id}`} className="group block overflow-hidden rounded-2xl border border-slate-200 bg-white transition hover:border-slate-300 hover:shadow-md">
      <div className="relative aspect-square overflow-hidden bg-slate-100">
        {item.primaryImageUrl && !imageFailed ? (
          <img
            src={item.primaryImageUrl}
            alt={item.title}
            loading="lazy"
            onError={() => setImageFailed(true)}
            className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.02]"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-slate-400">
            <ImageIcon className="h-7 w-7" strokeWidth={1.5} />
            <span className="text-xs">Chưa có ảnh</span>
          </div>
        )}

        <span
          className={`absolute left-3 top-3 rounded-full px-2.5 py-1 text-[10px] font-semibold ${
            item.listingType === 'BUY' ? 'bg-amber-50 text-amber-700' : 'bg-white/95 text-cyan-700'
          }`}
        >
          {item.listingType === 'BUY' ? 'Cần mua' : 'Cần bán'}
        </span>
      </div>

      <div className="p-4">
        <div className="mb-2 flex items-center gap-2 text-[11px] text-slate-500">
          {item.categoryName && <span>{item.categoryName}</span>}
          {item.categoryName && condition && <span aria-hidden="true">·</span>}
          {condition && <span>{condition}</span>}
        </div>
        <h2 className="line-clamp-2 min-h-[2.8em] text-sm font-medium leading-[1.4] text-slate-900 transition group-hover:text-cyan-700">
          {item.title}
        </h2>
        <p className="mt-3 text-base font-semibold text-rose-600">{formatPrice(item.price)}</p>
        <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-3 text-[11px] text-slate-500">
          <span className="truncate">{item.sellerName || 'Người dùng TechMarket'}</span>
          <span className="flex shrink-0 items-center gap-1">
            <MapPin className="h-3.5 w-3.5" />
            {item.city || 'Toàn quốc'}
          </span>
        </div>
      </div>
    </Link>
  );
}
