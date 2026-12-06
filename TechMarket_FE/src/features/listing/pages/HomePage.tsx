import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  Cpu,
  MapPin,
  ShieldCheck,
  Sparkles,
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

const QUICK_AI_PROMPTS = [
  {
    label: "PC Gaming ~15 triệu",
    prompt: "Gợi ý cấu hình PC Gaming khoảng 15 triệu chơi mượt Valorant và các game phổ biến.",
  },
  {
    label: "PC Đồ họa ~25 triệu",
    prompt: "Tư vấn cấu hình PC làm đồ họa, dựng video khoảng 25 triệu ổn định.",
  },
  {
    label: "Card VGA tầm 5–7 triệu",
    prompt: "Tư vấn chọn card màn hình VGA hiệu năng tốt trong tầm giá 5 đến 7 triệu.",
  },
];

function openAiAssistant(prompt?: string) {
  window.dispatchEvent(
    new CustomEvent("techmarket:open-ai-assistant", {
      detail: prompt ? { prompt } : undefined,
    }),
  );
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
    <div className="space-y-12 pb-16 pt-6">
      {/* Hero gọn rõ giá trị cốt lõi: AI tư vấn + Tự Build PC + Sàn linh kiện */}
      <section className="marketplace-container">
        <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs sm:p-8">
          <div className="grid items-center gap-6 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-7">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-lavender-100 px-3 py-1 text-xs font-semibold text-lavender-900">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Sàn linh kiện PC tích hợp Trợ lý AI
              </span>
              <h1 className="text-2xl font-bold leading-tight tracking-tight text-slate-900 sm:text-3xl">
                Tìm linh kiện chuẩn, build cấu hình gọn theo đúng ngân sách
              </h1>
              <p className="max-w-xl text-sm leading-6 text-slate-600">
                Hỏi Trợ lý AI để nhận gợi ý cấu hình tối ưu, tự lắp ráp với 10 luật kiểm tra tương thích hoặc mua bán trực tiếp từ các gian hàng đã duyệt.
              </p>
              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => openAiAssistant()}
                  className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
                >
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  Nhờ AI gợi ý cấu hình
                </button>
                <Link
                  href="/pc-builder"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition hover:border-slate-300 hover:bg-slate-50"
                >
                  <Cpu className="h-4 w-4 text-slate-600" aria-hidden="true" />
                  Tự Build PC
                </Link>
              </div>
            </div>

            <div className="rounded-xl border border-slate-100 bg-slate-50/90 p-4 lg:col-span-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-700">
                  Gợi ý hỏi nhanh Trợ lý AI
                </span>
                <span className="text-[11px] text-slate-400">Miễn phí</span>
              </div>
              <div className="mt-3 space-y-2">
                {QUICK_AI_PROMPTS.map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => openAiAssistant(item.prompt)}
                    className="group flex w-full items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-white px-3.5 py-2.5 text-left transition hover:border-slate-300 hover:shadow-xs"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-900">
                        {item.label}
                      </div>
                      <div className="truncate text-[11px] text-slate-500">
                        {item.prompt}
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-slate-900" />
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Khám phá theo danh mục */}
      <section aria-labelledby="category-title" className="marketplace-container">
        <div className="mb-4 flex items-center justify-between gap-4">
          <h2
            id="category-title"
            className="text-lg font-bold tracking-tight text-slate-900"
          >
            Khám phá danh mục
          </h2>
          <Link
            href="/listings"
            className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-slate-600 transition hover:text-slate-900"
          >
            Tất cả sản phẩm <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <CategoryCarousel
          categories={categories}
          loading={categoriesLoading}
          error={categoriesError}
        />
      </section>

      {/* Tin đăng mới nhất */}
      <section aria-labelledby="latest-title" className="marketplace-container">
        <div className="mb-5 flex items-end justify-between gap-4">
          <div>
            <h2
              id="latest-title"
              className="text-lg font-bold tracking-tight text-slate-900"
            >
              Tin đăng mới nhất
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Cập nhật liên tục từ người dùng cá nhân và các gian hàng công nghệ.
            </p>
          </div>
          <Link
            href="/listings"
            className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
          >
            Xem tất cả <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {loadingListings ? (
          <div className="rounded-2xl border border-slate-200 bg-white px-5 py-14 text-center text-sm text-slate-500">
            Đang tải tin đăng...
          </div>
        ) : listingsError ? (
          <div className="rounded-2xl border border-slate-200 bg-white px-5 py-12 text-center">
            <p className="text-sm font-medium text-slate-700">
              Chưa thể tải tin đăng mới.
            </p>
            <button
              type="button"
              onClick={() => void latestListingsQuery.refetch()}
              className="mt-3 text-sm font-semibold text-slate-900 underline underline-offset-4"
            >
              Thử lại
            </button>
          </div>
        ) : listings.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white px-5 py-14 text-center text-sm text-slate-500">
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

      <RecentlyViewedSection className="marketplace-container" />

      {/* Gian hàng nổi bật */}
      {featuredShops.length > 0 && (
        <section
          aria-labelledby="featured-shops-title"
          className="marketplace-container"
        >
          <div className="mb-5 flex flex-col items-start gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2
                id="featured-shops-title"
                className="flex items-center gap-2 text-lg font-bold tracking-tight text-slate-900"
              >
                <Store className="h-5 w-5 text-slate-700" />
                Gian hàng nổi bật
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Các cửa hàng linh kiện đã được xác thực và đang hoạt động trên sàn.
              </p>
            </div>
            <Link
              href="/shops"
              className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
            >
              Xem tất cả <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {featuredShops.map((shop) => (
              <Link
                key={shop.id}
                href={`/shops/${shop.id}`}
                className="group flex flex-col rounded-2xl border border-slate-200/90 bg-white p-5 transition hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-slate-100 font-semibold text-slate-700">
                    {shop.avatarUrl ? (
                      <img
                        src={shop.avatarUrl}
                        alt=""
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      shop.shopName.charAt(0).toUpperCase()
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex min-w-0 items-center gap-1.5">
                      <h3 className="truncate text-sm font-bold text-slate-900">
                        {shop.shopName}
                      </h3>
                      <ShieldCheck
                        aria-label="Cửa hàng đã duyệt"
                        className="h-4 w-4 shrink-0 text-emerald-600"
                      />
                    </div>
                    <p className="mt-0.5 truncate text-xs text-slate-500">
                      {shop.totalProducts || 0} sản phẩm · {shop.ownerFullName}
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
                  <span className="flex items-center gap-1 font-medium text-slate-700">
                    <Star
                      className={`h-3.5 w-3.5 ${
                        shop.totalReviews > 0
                          ? "fill-status-rating-fill text-status-rating-fill"
                          : "text-slate-300"
                      }`}
                    />
                    {shop.averageRating != null
                      ? `${shop.averageRating.toFixed(1)} (${shop.totalReviews})`
                      : "Chưa có đánh giá"}
                  </span>
                  <span className="flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-slate-400" />
                    {getProvinceName(shop.provinceCode, provinceOptions) ||
                      "Toàn quốc"}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
