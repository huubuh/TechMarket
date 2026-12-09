import { useQuery } from '@tanstack/react-query';
import { ArrowRight } from 'lucide-react';
import Link from '@/components/ui/Link';
import ListingCard, { type ListingCardItem } from './ListingCard';
import { listingApi } from '../services/listingApi';

interface SimilarListingsSectionProps {
  currentListingId: string;
  categorySlug?: string;
  categoryName?: string;
  price: number;
}

interface ListingsPageResponse {
  content?: ListingCardItem[];
}

export default function SimilarListingsSection({
  currentListingId,
  categorySlug,
  categoryName,
  price,
}: SimilarListingsSectionProps) {
  const similarQuery = useQuery({
    queryKey: ['listings', 'similar', currentListingId, categorySlug ?? '', price],
    enabled: Boolean(categorySlug),
    staleTime: 60_000,
    queryFn: async () => {
      const slug = categorySlug!;
      const collected: ListingCardItem[] = [];
      const seen = new Set<string>([currentListingId]);

      const pushUnique = (items: ListingCardItem[]) => {
        for (const item of items) {
          if (seen.has(item.id)) continue;
          seen.add(item.id);
          collected.push(item);
          if (collected.length >= 4) break;
        }
      };

      // Ưu tiên tin cùng danh mục trong biên ±30% giá
      if (price > 0) {
        const minPrice = Math.max(0, Math.floor(price * 0.7));
        const maxPrice = Math.ceil(price * 1.3);
        const params = new URLSearchParams({
          categorySlug: slug,
          minPrice: String(minPrice),
          maxPrice: String(maxPrice),
          size: '6',
          page: '0',
        });
        const res = await listingApi.getListings<ListingsPageResponse>(params);
        if (res.success && res.data?.content) {
          pushUnique(res.data.content);
        }
      }

      // Bổ sung tin cùng danh mục nếu chưa đủ 4 món
      if (collected.length < 4) {
        const fallbackParams = new URLSearchParams({
          categorySlug: slug,
          size: '8',
          page: '0',
        });
        const fallbackRes = await listingApi.getListings<ListingsPageResponse>(fallbackParams);
        if (fallbackRes.success && fallbackRes.data?.content) {
          pushUnique(fallbackRes.data.content);
        }
      }

      return collected.slice(0, 4);
    },
  });

  const items = similarQuery.data ?? [];
  if (!categorySlug || (!similarQuery.isPending && items.length === 0)) {
    return null;
  }

  return (
    <section className="mt-10 space-y-4" aria-labelledby="similar-listings-title">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 id="similar-listings-title" className="text-lg font-bold text-slate-900">
            Sản phẩm tương tự
          </h2>
          {categoryName && (
            <p className="text-xs text-slate-500">
              Các tin đăng cùng danh mục {categoryName} gần tầm giá để bạn tham khảo thêm
            </p>
          )}
        </div>
        <Link
          href={`/listings?categorySlug=${encodeURIComponent(categorySlug)}`}
          className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-slate-700 hover:text-slate-900"
        >
          Xem tất cả
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>

      {similarQuery.isPending ? (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div key={idx} className="h-[360px] animate-pulse rounded-[12px] border border-slate-200 bg-white" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {items.map((item) => (
            <ListingCard key={item.id} item={item} />
          ))}
        </div>
      )}
    </section>
  );
}
