import { Pagination } from '@/components/ui/pagination';
import { Button } from '@/components/ui/button';
import { SearchInput } from '@/components/ui/search-input';
import SearchAutocomplete from '@/components/ui/SearchAutocomplete';
import { LoadingState } from '@/components/ui/loading-state';
import { EmptyState } from '@/components/ui/empty-state';
import { useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  MapPin,
  MessageCircle,
  Package,
  ShieldCheck,
  Star,
} from "lucide-react";

import { useAuthStore } from "@/features/auth/authStore";
import Link from "@/components/ui/Link";
import { shopService } from "@/features/shop/services/shopService";
import { shopQueryKeys } from "@/features/shop/queryKeys";
import { getProvinceName, useAddressProvinces } from "@/features/address";

interface ShopItem {
  id: string;
  shopName: string;
  ownerFullName: string;
  avatarUrl: string;
  phone: string;
  provinceCode?: string;
  bio: string;
  averageRating: number | null;
  totalReviews: number;
  totalProducts: number;
  createdAt: string;
}

interface ShopPage {
  content: ShopItem[];
  totalPages: number;
  last: boolean;
}

const EMPTY_PAGE: ShopPage = { content: [], totalPages: 0, last: true };

export default function ShopDirectoryPage() {
  const user = useAuthStore((state) => state.user);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  const [keyword, setKeyword] = useState("");
  const [appliedKeyword, setAppliedKeyword] = useState("");
  const [page, setPage] = useState(0);
  const { provinceOptions } = useAddressProvinces();
  const shopsQuery = useQuery({
    queryKey: shopQueryKeys.shops(appliedKeyword, page),
    queryFn: async () => {
      const res = await shopService.getShops<ShopPage>(appliedKeyword, page);
      return res.success && res.data ? res.data : EMPTY_PAGE;
    },
    placeholderData: keepPreviousData,
  });
  const shops = shopsQuery.data?.content ?? [];
  const totalPages = Math.max(shopsQuery.data?.totalPages ?? 0, 1);
  const loading = shopsQuery.isPending;

  const handleSearch = (term: string) => {
    setAppliedKeyword(term);
    setPage(0);
  };

  return (
    <main className="marketplace-container pb-12 pt-2 text-slate-900">
      <div className="space-y-6">
        <section className="space-y-5" aria-labelledby="shop-directory-title">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <h1
                id="shop-directory-title"
                className="text-3xl font-bold tracking-tight text-slate-900"
              >
                Danh sách cửa hàng
              </h1>
            </div>

            <SearchAutocomplete
              id="shop-search"
              label="Tìm gian hàng"
              className="flex w-full gap-2 md:max-w-md"
              value={keyword}
              onChange={setKeyword}
              onSearch={handleSearch}
              queryKey={shopQueryKeys.shopSuggestions(provinceOptions.length)}
              loadSuggestions={async (term, signal, limit) => {
                const result = await shopService.getShops<ShopPage>(term, 0, limit, signal);
                return (result.data?.content ?? []).map((shop) => ({
                  id: shop.id,
                  title: shop.shopName,
                  imageUrl: shop.avatarUrl,
                  subtitle: shop.provinceCode ? getProvinceName(shop.provinceCode, provinceOptions) : 'Toàn quốc',
                  href: `/shops/${shop.id}`,
                }));
              }}
              renderInput={(props) => <SearchInput {...props} className="pr-10" placeholder="Tìm theo tên gian hàng" />}
              submitButton={<Button type="submit" className="shrink-0 rounded-xl">Tìm kiếm</Button>}
            />
          </div>

          {shopsQuery.isError ? (
            <div
              role="alert"
              className="flex flex-col items-center gap-3 rounded-2xl border border-status-danger-border bg-status-danger-soft px-5 py-10 text-center text-sm text-status-danger-strong"
            >
              Không tải được danh sách cửa hàng.
              <Button type="button" variant="outline" size="sm" onClick={() => void shopsQuery.refetch()} className="rounded-xl">
                Thử lại
              </Button>
            </div>
          ) : loading ? (
            <LoadingState label="Đang tải danh sách cửa hàng..." className="min-h-48" />
          ) : shops.length === 0 ? (
            <EmptyState className="rounded-2xl border border-slate-200 bg-white">
              Không tìm thấy gian hàng phù hợp.
            </EmptyState>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {shops.map((shop) => (
                <article
                  key={shop.id}
                  className="flex flex-col rounded-[12px] border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-cyan-50 font-semibold text-cyan-700">
                      {shop.avatarUrl ? (
                        <img
                          src={shop.avatarUrl}
                          alt={`Ảnh đại diện ${shop.shopName}`}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <span aria-hidden="true">
                          {shop.shopName
                            ? shop.shopName.charAt(0).toUpperCase()
                            : "S"}
                        </span>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <h2 className="truncate font-semibold text-slate-900">
                          {shop.shopName}
                        </h2>
                        <ShieldCheck
                          className="h-4 w-4 shrink-0 text-status-success"
                          aria-label="Cửa hàng đã duyệt"
                        />
                      </div>
                      <p className="truncate text-sm text-slate-500">
                        {shop.ownerFullName}
                      </p>
                      {isAuthenticated && user?.id === shop.id && (
                        <span className="mt-1 inline-flex rounded-full bg-cyan-50 px-2 py-0.5 text-xs font-medium text-cyan-700">
                          Cửa hàng của bạn
                        </span>
                      )}
                    </div>
                  </div>

                  {shop.bio && (
                    <p className="mt-4 line-clamp-2 min-h-10 text-sm leading-5 text-slate-600">
                      {shop.bio}
                    </p>
                  )}

                  <dl className="mt-4 grid grid-cols-2 gap-2 border-t border-slate-100 pt-4 text-sm">
                    <div className="flex items-center gap-1.5 text-slate-600">
                      <Star
                        className="h-4 w-4 fill-status-rating-fill text-status-rating-fill"
                        aria-hidden="true"
                      />
                      <dt className="sr-only">Đánh giá</dt>
                      <dd>
                        {shop.averageRating == null ? "Chưa có đánh giá" : (
                          <>
                            {shop.averageRating.toFixed(1)}{" "}
                            <span className="text-slate-400">({shop.totalReviews})</span>
                          </>
                        )}
                      </dd>
                    </div>
                    <div className="flex items-center justify-end gap-1.5 text-slate-600">
                      <Package
                        className="h-4 w-4 text-slate-400"
                        aria-hidden="true"
                      />
                      <dt className="sr-only">Sản phẩm</dt>
                      <dd>{shop.totalProducts} sản phẩm</dd>
                    </div>
                    <div className="col-span-2 flex items-center gap-1.5 text-slate-500">
                      <MapPin
                        className="h-4 w-4 text-slate-400"
                        aria-hidden="true"
                      />
                      <dt className="sr-only">Khu vực</dt>
                      <dd className="truncate">{getProvinceName(shop.provinceCode, provinceOptions) || "Toàn quốc"}</dd>
                    </div>
                  </dl>

                  <div className="mt-auto flex gap-2 pt-5">
                    <Link
                      href={`/shops/${shop.id}`}
                      className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-cyan-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-cyan-700"
                    >
                      Xem gian hàng
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                    {(!isAuthenticated || user?.id !== shop.id) && (
                      <Link
                        href={`/chat?sellerId=${shop.id}&scope=SHOP`}
                        className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition hover:border-cyan-200 hover:bg-cyan-50 hover:text-cyan-700"
                        title="Nhắn tin với gian hàng"
                        aria-label={`Nhắn tin với ${shop.shopName}`}
                      >
                        <MessageCircle className="h-4 w-4" aria-hidden="true" />
                      </Link>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}

          <Pagination page={page} totalPages={totalPages} onPageChange={setPage} disabled={shopsQuery.isFetching} />
        </section>
      </div>
    </main>
  );
}
