import { useState } from 'react';
import { ImageIcon, MapPin, Store } from 'lucide-react';
import Link from '@/components/ui/Link';
import { getProvinceDisplayName, useProvinceDetails } from '@/features/address';
import FavoriteButton from '@/features/favorite/components/FavoriteButton';

export interface ListingCardItem {
  id: string;
  title: string;
  price: number;
  itemCondition?: string;
  primaryImageUrl?: string;
  categoryName?: string;
  sellerName?: string;
  sellerAvatarUrl?: string;
  city?: string;
  listingScope?: 'PERSONAL' | 'SHOP';
  shop?: {
    provinceCode?: string;
    districtCode?: string;
  };
  viewCount?: number;
  createdAt?: string;
}

interface ListingCardProps {
  item: ListingCardItem;
  /** Trạng thái yêu thích đã biết từ nguồn dữ liệu của trang chứa card. */
  knownFavorited?: boolean;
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

export default function ListingCard({ item, knownFavorited }: ListingCardProps) {
  const [imageFailed, setImageFailed] = useState(false);
  const condition = item.itemCondition ? CONDITION_LABELS[item.itemCondition] ?? item.itemCondition : '';
  const provinceCode = item.shop?.provinceCode;
  const provinceQuery = useProvinceDetails(
    provinceCode,
    item.listingScope === 'SHOP' && Boolean(provinceCode) && !item.shop?.districtCode,
  );
  const shopCity = provinceQuery.province
    ? getProvinceDisplayName(provinceQuery.province.name)
    : item.city?.trim() || '';

  const location = item.listingScope === 'SHOP'
    ? shopCity || 'Chưa có thành phố'
    : item.city?.trim() || 'Toàn quốc';

  return (
    <Link
      href={`/listings/${item.id}`}
      className="group flex h-[330px] w-full min-w-0 max-w-none flex-col overflow-hidden rounded-[12px] border border-slate-200/90 bg-white shadow-sm transition duration-300 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-lg hover:shadow-slate-900/10"
    >
      <div className="relative h-[158px] shrink-0 overflow-hidden rounded-t-[12px] bg-slate-50">
        {item.primaryImageUrl && !imageFailed ? (
          <img
            src={item.primaryImageUrl}
            alt={item.title}
            loading="lazy"
            onError={() => setImageFailed(true)}
            className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.02]"
          />
        ) : (
          <div className="relative flex h-full w-full flex-col items-center justify-center gap-2 overflow-hidden bg-gradient-to-br from-slate-800 via-slate-700 to-cyan-900 text-slate-200">
            <span className="absolute -right-8 -top-10 h-32 w-32 rounded-full bg-white/10" />
            <span className="absolute -bottom-14 -left-10 h-36 w-36 rounded-full bg-cyan-300/10" />
            <ImageIcon className="relative h-8 w-8" strokeWidth={1.35} />
            <span className="relative text-[11px] font-medium text-slate-200/80">Chưa có ảnh</span>
          </div>
        )}

        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/25 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />

        <div className="absolute left-3 top-3 flex max-w-[calc(100%-1.5rem)] flex-wrap gap-1.5">
          {item.listingScope === 'SHOP' && (
            <span className="inline-flex items-center gap-1 rounded-full border border-cyan-100 bg-cyan-50/95 px-2.5 py-1 text-[10px] font-bold text-cyan-700 shadow-sm backdrop-blur">
              <Store className="h-3 w-3" aria-hidden="true" />
              Cửa hàng
            </span>
          )}
        </div>

        <FavoriteButton listingId={item.id} knownFavorited={knownFavorited} className="absolute right-3 top-3" />
      </div>

      <div className="flex min-h-0 flex-1 flex-col overflow-hidden p-3.5 sm:p-4">
        <h2 className="line-clamp-2 h-[2.5em] text-sm font-semibold leading-tight text-slate-900 transition-colors group-hover:text-cyan-700">
          {item.title}
        </h2>
        <p className="tm-price mt-2 text-base font-bold tracking-tight sm:text-lg">{formatPrice(item.price)}</p>

        <div className="mt-2.5 min-h-6">
          {condition && (
            <span className="inline-flex items-center rounded-full border border-amber-100 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700">
              Tình trạng: {condition}
            </span>
          )}
        </div>

        <div className="mt-auto flex items-center justify-between gap-2 pt-2 text-xs text-slate-500">
          <span className="flex min-w-0 items-center gap-1.5">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center overflow-hidden rounded-full bg-cyan-50 text-[9px] font-bold text-cyan-700">
              {item.sellerAvatarUrl ? (
                <img src={item.sellerAvatarUrl} alt="" className="h-full w-full object-cover" />
              ) : (
                (item.sellerName || 'N').charAt(0).toUpperCase()
              )}
            </span>
            <span className="truncate" title={item.sellerName || 'Người bán'}>
              {item.sellerName || 'Người bán'}
            </span>
          </span>
          <span className="flex min-w-0 shrink-0 items-center gap-1" title={location}>
            <MapPin className="h-3.5 w-3.5" />
            <span className="max-w-[92px] truncate">{location}</span>
          </span>
        </div>
      </div>
    </Link>
  );
}
