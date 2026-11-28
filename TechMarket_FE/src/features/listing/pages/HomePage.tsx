import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  MapPin,
  ShieldCheck,
  Star,
  Store,
} from "lucide-react";
import Link from "@/components/ui/Link";
import CategoryCarousel from "@/features/listing/components/CategoryCarousel";
import ListingCard, {
  type ListingCardItem,
} from "@/features/listing/components/ListingCard";
import RecentlyViewedSection from "@/features/listing/components/RecentlyViewedSection";
import { listingApi } from "@/features/listing/services/listingApi";
import { shopService } from "@/features/shop/services/shopService";
import { listingQueryKeys } from "@/features/listing/queryKeys";
import { shopQueryKeys } from "@/features/shop/queryKeys";
import { useCategoryTree } from "@/features/listing/hooks/useCategoryTree";
import { getProvinceName, useAddressProvinces } from "@/features/address";

interface PagedListings {
  content: ListingCardItem[];
}

interface FeaturedShop {
  id: string;
  shopName: string;
  ownerFullName: string;
  avatarUrl?: string;
  provinceCode?: string;
  averageRating: number | null;
  totalReviews: number;
  totalProducts: number;
}

export default function HomePage() {
  const categoriesQuery = useCategoryTree();
  const { provinceOptions } = useAddressProvinces();
  const latestListingsQuery = useQuery({
    queryKey: listingQueryKeys.latest(8),
    queryFn: async () => {
      const params = new URLSearchParams({
        page: "0",
        size: "8",
        sortBy: "createdAt",
        sortDirection: "DESC",
      });
      const response = await listingApi.getListings<PagedListings>(params);
      return response.data?.content ?? [];
    },
  });
  // Dùng chung dữ liệu với trang cửa hàng.
  const featuredShopsQuery = useQuery({
    queryKey: shopQueryKeys.shops(),
    queryFn: async () => {
      const response = await shopService.getShops<{ content: FeaturedShop[] }>();
      return response.data ?? { content: [] };
    },
    select: (page) => page.content.slice(0, 3),
  });

  const categories = categoriesQuery.categories;
  const listings = latestListingsQuery.data ?? [];
  const featuredShops = featuredShopsQuery.data ?? [];
  const categoriesLoading = categoriesQuery.isLoading;
  const categoriesError = categoriesQuery.isError;
  const loadingListings = latestListingsQuery.isPending;
  const listingsError = latestListingsQuery.isError;

  return (
    <div className="pb-14 pt-8">
      <h1 className="sr-only">Tìm linh kiện phù hợp, giao dịch dễ dàng</h1>

      {/* Khu vực khám phá danh mục nằm dưới header, cùng trục với grid tin đăng. */}
      <section
        aria-labelledby="category-title"
        className="marketplace-container"
      >
        <CategoryCarousel
          categories={categories}
          loading={categoriesLoading}
          error={categoriesError}
        />
      </section>

      <section
        aria-labelledby="latest-title"
        className="marketplace-container mt-6"
      >
        <div className="flex items-end justify-between gap-4 mb-5">
          <h2
            id="latest-title"
            className="text-xl font-semibold text-slate-900"
          >
            Tin đăng mới
          </h2>
          <Link
            href="/listings"
            className="inline-flex shrink-0 items-center gap-1.5 text-sm font-medium text-cyan-700 hover:text-cyan-800"
          >
            Xem tất cả <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {loadingListings ? (
          <div className="px-5 text-sm text-center bg-white border rounded-2xl border-slate-200 py-14 text-slate-500">
            Đang tải tin đăng...
          </div>
        ) : listingsError ? (
          <div className="px-5 py-12 text-center bg-white border rounded-2xl border-slate-200">
            <p className="text-sm font-medium text-slate-700">
              Chưa thể tải tin đăng mới.
            </p>
            <button
              type="button"
              onClick={() => void latestListingsQuery.refetch()}
              className="mt-3 text-sm font-medium text-cyan-700 hover:text-cyan-800"
            >
              Thử lại
            </button>
          </div>
        ) : listings.length === 0 ? (
          <div className="px-5 text-sm text-center bg-white border rounded-2xl border-slate-200 py-14 text-slate-500">
            Chưa có tin đăng nào. Hãy là người đầu tiên đăng sản phẩm.
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {listings.map((item) => (
              <ListingCard key={item.id} item={item} />
            ))}
          </div>
        )}
      </section>

      <RecentlyViewedSection className="marketplace-container mt-12" />

      {featuredShops.length > 0 && (
        <section
          aria-labelledby="featured-shops-title"
          className="marketplace-container mt-12"
        >
          <div className="flex flex-col items-start gap-2 mb-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2
                id="featured-shops-title"
                className="flex items-center gap-2 text-xl font-semibold text-slate-900"
              >
                <Store className="w-5 h-5 text-cyan-600" /> Gian hàng trên
                TechMarket
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Khám phá các cửa hàng linh kiện đang hoạt động trên hệ thống.
              </p>
            </div>
            <Link
              href="/shops"
              className="inline-flex shrink-0 items-center gap-1.5 text-sm font-medium text-cyan-700 hover:text-cyan-800"
            >
              Xem tất cả <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {featuredShops.map((shop) => (
              <div
                key={shop.id}
                className="flex flex-col p-5 transition bg-white border rounded-[12px] border-slate-200 hover:border-slate-300"
              >
                <div className="flex items-center gap-3">
                  <span className="flex items-center justify-center w-12 h-12 overflow-hidden font-semibold shrink-0 rounded-xl bg-cyan-50 text-cyan-700">
                    {shop.avatarUrl ? (
                      <img
                        src={shop.avatarUrl}
                        alt=""
                        className="object-cover w-full h-full"
                      />
                    ) : (
                      shop.shopName.charAt(0).toUpperCase()
                    )}
                  </span>
                  <div className="min-w-0">
                    <div className="flex min-w-0 items-center gap-1.5">
                      <h3 className="text-sm font-semibold truncate text-slate-900">
                        {shop.shopName}
                      </h3>
                      <ShieldCheck
                        aria-label="Cửa hàng đã duyệt"
                        className="w-4 h-4 shrink-0 text-cyan-600"
                      />
                    </div>
                    <p className="mt-0.5 truncate text-xs text-slate-500">
                      {shop.totalProducts || 0} sản phẩm · {shop.ownerFullName}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-3 mt-4 text-xs border-t border-slate-100 text-slate-500">
                  <span
                    className={`flex items-center gap-1 font-medium ${
                      shop.totalReviews > 0
                        ? "text-cyan-700"
                        : "text-slate-500"
                    }`}
                  >
                    <Star
                      className={`h-3.5 w-3.5 ${
                        shop.totalReviews > 0
                          ? "fill-status-rating-fill text-status-rating-fill"
                          : "text-slate-400"
                      }`}
                    />
                    {shop.averageRating != null
                      ? `${shop.averageRating.toFixed(1)} (${shop.totalReviews})`
                      : "Chưa có đánh giá"}
                  </span>
                  <span className="flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-slate-400" />
                    {getProvinceName(shop.provinceCode, provinceOptions) || "Toàn quốc"}
                  </span>
                </div>

                <Link
                  href={`/shops/${shop.id}`}
                  className="mt-4 flex items-center justify-center gap-1.5 rounded-lg border border-cyan-200 bg-cyan-50 py-2 text-xs font-semibold text-cyan-700 transition hover:bg-cyan-100"
                >
                  Ghé thăm gian hàng <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
