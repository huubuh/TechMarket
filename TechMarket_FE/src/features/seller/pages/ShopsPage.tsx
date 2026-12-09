import { useEffect, useState } from "react";
import {
  ArrowRight,
  Loader2,
  MapPin,
  MessageCircle,
  Package,
  Search,
  ShieldCheck,
  Star,
  Store,
} from "lucide-react";
import { useAuth } from "@/app/hooks";
import Link from "@/components/ui/Link";
import { sellerApi } from "@/features/seller/sellerApi";

interface ShopItem {
  id: string;
  shopName: string;
  ownerFullName: string;
  avatarUrl: string;
  phone: string;
  city: string;
  district: string;
  bio: string;
  averageRating: number;
  totalReviews: number;
  totalProducts: number;
  isVerified: boolean;
  createdAt: string;
}

export default function ShopDirectoryPage() {
  const { user, isAuthenticated } = useAuth();

  const [shops, setShops] = useState<ShopItem[]>([]);
  const [keyword, setKeyword] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchShops();
  }, []);

  const fetchShops = async (searchKeyword = "") => {
    setLoading(true);
    try {
      const res = await sellerApi.getShops<{ content: ShopItem[] }>(
        searchKeyword,
      );
      if (res.success && res.data?.content) {
        setShops(res.data.content);
      }
    } catch {
      // Ignore shop load failure
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchShops(keyword);
  };

  const isSeller = user?.role === "SELLER" || user?.role === "ADMIN";

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 text-slate-900 sm:px-6">
      <div className="mx-auto max-w-[1200px] space-y-6">
        {isAuthenticated && user && (
          <section className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                <Store className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h2 className="font-semibold text-slate-900">
                  {isSeller ? "Gian hàng của bạn" : "Bắt đầu bán hàng"}
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  {isSeller
                    ? "Quản lý sản phẩm và xem trang gian hàng."
                    : "Đăng ký tài khoản người bán để tạo gian hàng."}
                </p>
              </div>
            </div>

            <Link
              href={isSeller ? `/shops/${user.id}` : "/seller/register"}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-indigo-700"
            >
              {isSeller ? "Xem gian hàng" : "Đăng ký bán hàng"}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </section>
        )}

        <section className="space-y-5" aria-labelledby="shop-directory-title">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <h1
                id="shop-directory-title"
                className=" font-semibold text-slate-700 sm:text-3xl"
              >
                Danh sách cửa hàng
              </h1>
            </div>

            <form
              onSubmit={handleSearch}
              className="flex w-full gap-2 md:max-w-md"
              role="search"
            >
              <div className="relative min-w-0 flex-1">
                <label htmlFor="shop-search" className="sr-only">
                  Tìm gian hàng
                </label>
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  id="shop-search"
                  type="search"
                  placeholder="Tên gian hàng, chủ shop, khu vực"
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                  className="h-10 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="h-10 shrink-0 rounded-xl bg-indigo-600 px-4 text-sm font-medium text-white transition hover:bg-indigo-700"
              >
                Tìm kiếm
              </button>
            </form>
          </div>

          {loading ? (
            <div
              className="flex min-h-48 items-center justify-center gap-2 text-sm text-slate-500"
              role="status"
            >
              <Loader2
                className="h-5 w-5 animate-spin text-indigo-600"
                aria-hidden="true"
              />
              Đang tải danh sách cửa hàng...
            </div>
          ) : shops.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white px-5 py-12 text-center text-sm text-slate-500">
              Không tìm thấy gian hàng phù hợp.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {shops.map((shop) => (
                <article
                  key={shop.id}
                  className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-indigo-50 font-semibold text-indigo-700">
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
                        {shop.isVerified && (
                          <ShieldCheck
                            className="h-4 w-4 shrink-0 text-emerald-600"
                            aria-label="Đã xác minh"
                          />
                        )}
                      </div>
                      <p className="truncate text-sm text-slate-500">
                        {shop.ownerFullName}
                      </p>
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
                        className="h-4 w-4 fill-amber-400 text-amber-400"
                        aria-hidden="true"
                      />
                      <dt className="sr-only">Đánh giá</dt>
                      <dd>
                        {shop.averageRating.toFixed(1)}{" "}
                        <span className="text-slate-400">
                          ({shop.totalReviews})
                        </span>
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
                      <dd className="truncate">{shop.city || "Toàn quốc"}</dd>
                    </div>
                  </dl>

                  <div className="mt-auto flex gap-2 pt-5">
                    <Link
                      href={`/shops/${shop.id}`}
                      className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-indigo-700"
                    >
                      Xem gian hàng
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                    <Link
                      href={`/chat?sellerId=${shop.id}`}
                      className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
                      title="Nhắn tin với gian hàng"
                      aria-label={`Nhắn tin với ${shop.shopName}`}
                    >
                      <MessageCircle className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
