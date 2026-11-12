import { useQuery } from '@tanstack/react-query';
import { MapPin, Navigation, Package, Star, Store } from 'lucide-react';
import Link from '@/components/ui/Link';
import { shopService } from '@/features/shop/services/shopService';
import { shopQueryKeys } from '@/features/shop/queryKeys';
import type { ShopData } from '@/features/shop/types';
import type { NearbyShop } from '@/features/listing/types';

// Bỏ tỉnh/thành và viết tắt phường, xã cho popup gọn.
function shortAddress(address: string) {
  const parts = address.split(', ');
  return (parts.length > 2 ? parts.slice(0, -1) : parts)
    .map((part) => part.replace(/^Phường /, 'P. ').replace(/^Xã /, 'X. '))
    .join(', ');
}

// Thông tin cửa hàng hiện ngay trên ghim khi bấm.
export default function ShopMapPanel({ shop }: { shop: NearbyShop }) {
  const detailQuery = useQuery({
    queryKey: shopQueryKeys.shop(shop.id),
    queryFn: async () => {
      const response = await shopService.getShop<ShopData>(shop.id);
      return response.success ? response.data ?? null : null;
    },
  });
  const detail = detailQuery.data;
  const rating = detail?.averageRating;

  return (
    <div className="text-slate-900">
      <div className="flex items-center gap-3 pr-4">
        <span className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-cyan-600 bg-white">
          {shop.avatarUrl ? <img src={shop.avatarUrl} alt="" className="h-full w-full object-cover" /> : <Store className="h-6 w-6 text-cyan-700" />}
        </span>
        <div className="min-w-0">
          <h3 className="!m-0 truncate text-base font-semibold text-slate-900">{shop.shopName}</h3>
          <p className="!m-0 !mt-0.5 flex items-center gap-1 text-xs text-slate-600">
            <Star className={rating ? 'h-3.5 w-3.5 fill-amber-400 text-amber-400' : 'h-3.5 w-3.5 text-slate-400'} />
            {rating ? (
              <span><b className="text-slate-900">{rating.toFixed(1)}</b> ({detail?.totalReviews ?? 0} đánh giá)</span>
            ) : (
              <span>Chưa có đánh giá</span>
            )}
          </p>
        </div>
      </div>

      <ul className="!m-0 !mt-3 space-y-1.5 !p-0 text-xs text-slate-600">
        {shop.address && (
          <li className="flex gap-2" title={shop.address}><MapPin className="h-3.5 w-3.5 shrink-0 text-cyan-600" /> <span className="truncate">{shortAddress(shop.address)}</span></li>
        )}
        <li className="flex gap-2"><Package className="h-3.5 w-3.5 shrink-0 text-cyan-600" /> {shop.listings.length} tin đang bán</li>
      </ul>

      <div className="mt-4 flex gap-2">
        <Link href={`/shops/${shop.id}`} className="flex-1 rounded-lg bg-cyan-600 py-2 text-center text-sm font-semibold !text-white hover:bg-cyan-700">
          Xem cửa hàng
        </Link>
        <a
          href={`https://www.google.com/maps/dir/?api=1&destination=${shop.latitude},${shop.longitude}`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-200 py-2 text-sm font-semibold !text-slate-700 hover:bg-slate-50"
        >
          <Navigation className="h-4 w-4" /> Chỉ đường
        </a>
      </div>
    </div>
  );
}
