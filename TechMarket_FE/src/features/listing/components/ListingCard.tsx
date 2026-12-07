import { useState } from 'react';
import { Check, ImageIcon, Scale, Store } from 'lucide-react';
import Link from '@/components/ui/Link';
import { getProvinceDisplayName, useProvinceDetails } from '@/features/address';
import FavoriteButton from '@/features/favorite/components/FavoriteButton';
import { getSpecSummary } from '../utils/listingSearchUtils';
import { formatPrice } from '@/lib/format';
import { conditionLabel } from '@/features/listing/config/listingFormConfig';

export interface ListingCardItem {
  id: string;
  title: string;
  price: number;
  quantity?: number;
  itemCondition?: string;
  primaryImageUrl?: string;
  categoryName?: string;
  categorySlug?: string;
  specifications?: Record<string, unknown>;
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
  compared?: boolean;
  compareDisabled?: boolean;
  onToggleCompare?: (item: ListingCardItem) => void;
}

export default function ListingCard({ item, knownFavorited, compared, compareDisabled, onToggleCompare }: ListingCardProps) {
  const [imageFailed, setImageFailed] = useState(false);
  const specSummary = getSpecSummary(item.categorySlug, item.specifications);
  const condition = conditionLabel(item.itemCondition) ?? '';
  const provinceCode = item.shop?.provinceCode;
  const provinceQuery = useProvinceDetails(
    provinceCode,
    item.listingScope === 'SHOP' && Boolean(provinceCode) && !item.shop?.districtCode,
  );
  const shopCity = provinceQuery.province
    ? getProvinceDisplayName(provinceQuery.province.name)
    : '';
  const cityParts = item.city?.split(',').map((part) => part.trim()).filter(Boolean) ?? [];
  const listingProvince = cityParts.length > 0
    ? getProvinceDisplayName(cityParts[cityParts.length - 1])
    : '';

  const location = item.listingScope === 'SHOP'
    ? shopCity || listingProvince
    : listingProvince;

  return (
    <Link
      href={`/listings/${item.id}`}
      className="group flex h-[352px] w-full min-w-0 max-w-none flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs transition duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md"
    >
      <div className="relative h-[186px] shrink-0 overflow-hidden bg-slate-100">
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

        {condition && (
          <span className="absolute left-2.5 top-2.5 inline-flex max-w-[calc(100%-3rem)] truncate rounded-full bg-white/95 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 shadow-xs backdrop-blur-xs">
            {condition}
          </span>
        )}

        <FavoriteButton listingId={item.id} knownFavorited={knownFavorited} className="absolute right-2.5 top-2.5" />

        {onToggleCompare && (
          <button
            type="button"
            aria-pressed={Boolean(compared)}
            title={compareDisabled ? 'Chỉ so sánh các sản phẩm cùng danh mục' : undefined}
            onClick={(event) => {
              event.preventDefault();
              event.stopPropagation();
              onToggleCompare(item);
            }}
            className={`absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold shadow-sm transition ${
              compared
                ? 'bg-slate-900 text-white opacity-100'
                : compareDisabled
                  ? 'border border-slate-200 bg-white/85 text-slate-400 sm:opacity-0 sm:group-hover:opacity-100'
                  : 'border border-slate-200 bg-white/95 text-slate-700 hover:bg-slate-900 hover:text-white sm:opacity-0 sm:group-hover:opacity-100'
            }`}
          >
            {compared ? <Check className="h-3 w-3" aria-hidden="true" /> : <Scale className="h-3 w-3" aria-hidden="true" />}
            {compared ? 'Đã chọn' : 'So sánh'}
          </button>
        )}
      </div>

      <div className="flex min-h-0 flex-1 flex-col overflow-hidden p-3.5">
        <h2 className="line-clamp-2 h-11 text-[15px] font-semibold leading-5.5 text-slate-900 transition-colors group-hover:text-slate-700">
          {item.listingScope === 'SHOP' && (
            <Store className="mr-1 inline-block h-3.5 w-3.5 align-[-2px] text-slate-400" role="img" aria-label="Cửa hàng" />
          )}
          {item.title}
        </h2>
        <p className="mt-1 h-4.5 truncate text-xs leading-4.5 text-slate-500" title={specSummary || undefined}>
          {specSummary}
        </p>
        <p className="tm-price mt-2.5 text-lg font-bold leading-6 tracking-tight text-slate-950">{formatPrice(item.price)}</p>
        <div className="mt-auto flex min-w-0 items-center gap-1.5 border-t border-slate-100 pt-2.5 text-xs text-slate-500">
          <span className="flex h-5 w-5 shrink-0 items-center justify-center overflow-hidden rounded-full bg-cyan-50 text-[9px] font-bold text-cyan-700">
            {item.sellerAvatarUrl ? (
              <img src={item.sellerAvatarUrl} alt="" className="h-full w-full object-cover" />
            ) : (
              (item.sellerName || 'N').charAt(0).toUpperCase()
            )}
          </span>
          <span className="flex min-w-0 flex-1 items-center justify-between gap-2 leading-5">
            <span className="truncate" title={item.sellerName || 'Người bán'}>
              {item.sellerName || 'Người bán'}
            </span>
            {location && (
              <span className="max-w-[45%] shrink-0 truncate text-right text-slate-500" title={location}>
                {location}
              </span>
            )}
          </span>
        </div>
      </div>
    </Link>
  );
}
