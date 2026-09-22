import { type FormEvent, useEffect, useState } from 'react';
import {
  ArrowRight,
  FileText,
  MapPin,
  MessageCircle,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Store,
  TrendingUp,
  Zap,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Link from '@/components/ui/Link';
import CategoryCarousel from '@/features/listing/components/CategoryCarousel';
import ListingCard, {
  type ListingCardItem,
} from '@/features/listing/components/ListingCard';
import { listingApi } from '@/features/listing/listingApi';
import { type CategoryOption } from '@/features/listing/types';
import { sellerApi } from '@/features/seller/sellerApi';

interface PagedListings {
  content: ListingCardItem[];
}

interface FeaturedShop {
  id: string;
  shopName: string;
  ownerFullName: string;
  avatarUrl?: string;
  city?: string;
  averageRating: number;
  totalReviews: number;
  totalProducts: number;
  isVerified: boolean;
}

const POPULAR_TAGS = [
  { label: 'VGA RTX 3060', query: 'RTX 3060' },
  { label: 'Core i5 12400F', query: 'i5 12400F' },
  { label: 'Ryzen 7 7840HS', query: 'Ryzen 7' },
  { label: 'Màn 144Hz', query: '144Hz' },
  { label: 'RAM 16GB', query: 'RAM 16GB' },
  { label: 'Laptop Gaming', query: 'Laptop Gaming' },
  { label: 'Bàn phím cơ', query: 'Bàn phím' },
];

const QUICK_CATEGORY_TABS = [
  { slug: '', label: 'Tất cả' },
  { slug: 'vga', label: 'Card đồ họa (VGA)' },
  { slug: 'laptop', label: 'Laptop' },
  { slug: 'man-hinh', label: 'Màn hình' },
  { slug: 'ban-phim', label: 'Bàn phím / Chuột' },
  { slug: 'pc-nguyen-bo', label: 'PC Nguyên bộ' },
];

export default function HomePage() {
  const navigate = useNavigate();
  const [keyword, setKeyword] = useState('');
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [categoriesError, setCategoriesError] = useState(false);
  const [listings, setListings] = useState<ListingCardItem[]>([]);
  const [activeCategorySlug, setActiveCategorySlug] = useState('');
  const [loadingListings, setLoadingListings] = useState(true);
  const [listingsError, setListingsError] = useState(false);
  const [retryKey, setRetryKey] = useState(0);

  // Featured Shops state
  const [featuredShops, setFeaturedShops] = useState<FeaturedShop[]>([]);

  useEffect(() => {
    let active = true;

    const loadCategories = async () => {
      try {
        const response = await listingApi.getCategories<CategoryOption[]>();
        if (active) setCategories(response.data ?? []);
      } catch {
        if (active) setCategoriesError(true);
      } finally {
        if (active) setCategoriesLoading(false);
      }
    };

    void loadCategories();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;

    const loadLatestListings = async () => {
      setLoadingListings(true);
      setListingsError(false);
      try {
        const params = new URLSearchParams({
          page: '0',
          size: '8',
          sortBy: 'createdAt',
          sortDirection: 'DESC',
        });
        if (activeCategorySlug) {
          params.set('categorySlug', activeCategorySlug);
        }
        const response = await listingApi.getListings<PagedListings>(params);
        if (active) setListings(response.data?.content ?? []);
      } catch {
        if (active) setListingsError(true);
      } finally {
        if (active) setLoadingListings(false);
      }
    };

    void loadLatestListings();
    return () => {
      active = false;
    };
  }, [activeCategorySlug, retryKey]);

  useEffect(() => {
    let active = true;

    const loadShops = async () => {
      try {
        const response = await sellerApi.getShops<{ content: FeaturedShop[] }>();
        if (active && response.data?.content) {
          setFeaturedShops(response.data.content.slice(0, 3));
        }
      } catch {
        // Ignore shop fetch error
      }
    };

    void loadShops();
    return () => {
      active = false;
    };
  }, []);

  const handleSearchSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const query = keyword.trim();
    navigate(query ? `/listings?search=${encodeURIComponent(query)}` : '/listings');
  };

  const handleTagClick = (tagQuery: string) => {
    navigate(`/listings?search=${encodeURIComponent(tagQuery)}`);
  };

  return (
    <div className="pb-16">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-slate-900 py-16 text-white sm:py-20">
        {/* Glowing Background Light Gradients */}
        <div className="pointer-events-none absolute -left-20 -top-20 h-96 w-96 rounded-full bg-cyan-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -right-20 bottom-0 h-96 w-96 rounded-full bg-indigo-500/20 blur-3xl" />

        <div className="relative mx-auto max-w-5xl px-4 text-center sm:px-6 lg:px-8">
          <div className="mx-auto inline-flex items-center gap-2 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3.5 py-1.5 text-xs font-semibold text-cyan-300 backdrop-blur-md">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Chợ công nghệ & linh kiện PC uy tín #1</span>
          </div>

          <h1 className="mt-5 text-3xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl">
            Sàn Mua Bán & Nâng Cấp <br className="hidden sm:inline" />
            <span className="bg-gradient-to-r from-cyan-400 via-sky-300 to-indigo-300 bg-clip-text text-transparent">
              Linh Kiện Máy Tính PC
            </span>
          </h1>

          <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
            Tìm mua Card màn hình (VGA), CPU, RAM, Laptop giá tốt từ các shop uy tín & cộng đồng trên toàn quốc.
          </p>

          {/* Search Box */}
          <form
            onSubmit={handleSearchSubmit}
            className="mx-auto mt-8 flex max-w-2xl flex-col gap-2 rounded-2xl border border-white/10 bg-white/10 p-2 shadow-2xl backdrop-blur-md sm:flex-row sm:items-center"
          >
            <div className="relative flex min-w-0 flex-1 items-center">
              <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-slate-400" />
              <input
                type="search"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="Nhập tên linh kiện, mã VGA, CPU, Laptop..."
                className="h-11 w-full bg-transparent pl-10 pr-3 text-sm text-white placeholder:text-slate-400 outline-none"
              />
            </div>
            <button
              type="submit"
              className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-cyan-600 px-6 text-sm font-semibold text-white shadow-lg shadow-cyan-600/30 transition hover:bg-cyan-500"
            >
              <Search className="h-4 w-4" /> Tìm kiếm
            </button>
          </form>

          {/* Popular Search Tag Pills */}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-xs">
            <span className="text-slate-400 font-medium">Từ khóa hot:</span>
            {POPULAR_TAGS.map((tag) => (
              <button
                key={tag.query}
                type="button"
                onClick={() => handleTagClick(tag.query)}
                className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-slate-300 transition hover:border-cyan-400 hover:bg-cyan-500/20 hover:text-cyan-200"
              >
                {tag.label}
              </button>
            ))}
          </div>

          {/* Quick CTA Action Buttons */}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/listings/create"
              className="inline-flex items-center gap-2 rounded-xl bg-cyan-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-cyan-600/30 transition hover:bg-cyan-500"
            >
              <Plus className="h-4 w-4" /> Đăng tin bán hàng ngay
            </Link>
            <Link
              href="/listings"
              className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/5 px-5 py-3 text-sm font-semibold text-white backdrop-blur-md transition hover:bg-white/10"
            >
              Khám phá Chợ linh kiện <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {/* AI Budget Recommender Banner */}
          <div className="mt-10 rounded-2xl border border-cyan-500/30 bg-gradient-to-r from-cyan-950/60 via-slate-900/80 to-indigo-950/60 p-5 shadow-2xl backdrop-blur-md text-left max-w-4xl mx-auto">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-cyan-500/20 ring-2 ring-cyan-400/30">
                  <Sparkles className="h-6 w-6 text-amber-300" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    AI Tư vấn Cấu hình theo Nhu cầu & Ngân sách
                    <span className="rounded-full bg-amber-400/20 border border-amber-400/40 px-2 py-0.5 text-[10px] font-bold text-amber-300">New AI Feature</span>
                  </h3>
                  <p className="text-xs text-slate-300 mt-0.5">
                    Nhập Nhu cầu (Gaming, Đồ họa, Học tập) và Ngân sách - AI sẽ tính toán phân bổ linh kiện và chọn sản phẩm tối ưu nhất!
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-white/10 flex flex-wrap items-center gap-2 text-xs">
              <span className="text-cyan-300 font-semibold">Thử gợi ý ngân sách nhanh:</span>
              <button
                type="button"
                onClick={() => navigate('/listings?search=PC&maxPrice=15000000')}
                className="rounded-lg border border-cyan-400/30 bg-cyan-500/10 px-3 py-1.5 text-cyan-200 hover:bg-cyan-500 hover:text-white transition"
              >
                🎮 PC Gaming 15TR
              </button>
              <button
                type="button"
                onClick={() => navigate('/listings?search=PC&maxPrice=25000000')}
                className="rounded-lg border border-cyan-400/30 bg-cyan-500/10 px-3 py-1.5 text-cyan-200 hover:bg-cyan-500 hover:text-white transition"
              >
                🎨 PC Đồ họa 25TR
              </button>
              <button
                type="button"
                onClick={() => navigate('/listings?search=VGA&maxPrice=6000000')}
                className="rounded-lg border border-cyan-400/30 bg-cyan-500/10 px-3 py-1.5 text-cyan-200 hover:bg-cyan-500 hover:text-white transition"
              >
                💎 VGA dưới 6TR
              </button>
              <button
                type="button"
                onClick={() => navigate('/listings?search=CPU&maxPrice=5000000')}
                className="rounded-lg border border-cyan-400/30 bg-cyan-500/10 px-3 py-1.5 text-cyan-200 hover:bg-cyan-500 hover:text-white transition"
              >
                ⚡ CPU dưới 5TR
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Category Carousel Section */}
      <section
        aria-labelledby="category-title"
        className="relative z-10 mx-auto -mt-6 max-w-7xl px-4 sm:px-6 lg:px-8"
      >
        <h2 id="category-title" className="sr-only">
          Danh mục linh kiện
        </h2>
        <CategoryCarousel
          categories={categories}
          loading={categoriesLoading}
          error={categoriesError}
        />
      </section>

      {/* Value Proposition Highlights (4 Feature Cards) */}
      <section className="mx-auto mt-12 max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              title: 'Minh Bạch & Xác Thực',
              desc: 'Shop đã xác thực CCCD/Giấy phép, thông tin công khai rõ ràng.',
              icon: ShieldCheck,
              tone: 'text-emerald-600 bg-emerald-50 border-emerald-100',
            },
            {
              title: 'Định Vị Tỉnh Thành',
              desc: 'Xem sản phẩm xung quanh vị trí của bạn hoặc giao dịch toàn quốc.',
              icon: MapPin,
              tone: 'text-cyan-600 bg-cyan-50 border-cyan-100',
            },
            {
              title: 'Chat Realtime Trực Tiếp',
              desc: 'Thương lượng giá và hỏi thông tin tình trạng linh kiện tức thì.',
              icon: MessageCircle,
              tone: 'text-indigo-600 bg-indigo-50 border-indigo-100',
            },
            {
              title: 'Video Test & PDF Datasheet',
              desc: 'Được đính kèm video test thực tế và tài liệu chi tiết từ người bán.',
              icon: FileText,
              tone: 'text-amber-600 bg-amber-50 border-amber-100',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-slate-300 hover:shadow-md"
              >
                <span className={`flex h-10 w-10 items-center justify-center rounded-xl border ${item.tone}`}>
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="mt-3.5 text-sm font-bold text-slate-900">{item.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-500">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Latest Listings Grid Section */}
      <section
        aria-labelledby="latest-title"
        className="mx-auto mt-12 max-w-7xl px-4 sm:px-6 lg:px-8"
      >
        <div className="flex flex-col gap-4 border-b border-slate-200 pb-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-cyan-600" />
              <h2 id="latest-title" className="text-xl font-bold text-slate-900">
                Tin đăng mới nhất
              </h2>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Các sản phẩm vừa được người bán đăng tải gần đây trên hệ thống.
            </p>
          </div>

          <div className="flex items-center justify-between gap-3">
            {/* Category Quick Filter Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
              {QUICK_CATEGORY_TABS.map((tab) => (
                <button
                  key={tab.slug}
                  type="button"
                  onClick={() => setActiveCategorySlug(tab.slug)}
                  className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                    activeCategorySlug === tab.slug
                      ? 'bg-cyan-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <Link
              href="/listings"
              className="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold text-cyan-700 hover:text-cyan-800"
            >
              Xem tất cả <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>

        <div className="mt-6">
          {loadingListings ? (
            <div className="rounded-3xl border border-slate-200 bg-white p-16 text-center text-sm text-slate-500 shadow-xs">
              <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-slate-200 border-t-cyan-600" />
              <p className="mt-3 font-medium">Đang tải tin đăng mới nhất...</p>
            </div>
          ) : listingsError ? (
            <div className="rounded-3xl border border-slate-200 bg-white p-12 text-center shadow-xs">
              <p className="text-sm font-medium text-slate-700">Chưa thể tải bài đăng mới nhất.</p>
              <button
                type="button"
                onClick={() => setRetryKey((key) => key + 1)}
                className="mt-4 rounded-xl bg-cyan-600 px-4 py-2 text-xs font-semibold text-white hover:bg-cyan-700"
              >
                Thử lại
              </button>
            </div>
          ) : listings.length === 0 ? (
            <div className="rounded-3xl border border-slate-200 bg-white p-16 text-center text-sm text-slate-500 shadow-xs">
              Chưa có tin đăng phù hợp trong danh mục này.
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3.5 md:grid-cols-3 xl:grid-cols-4 sm:gap-5">
              {listings.map((item) => (
                <ListingCard key={item.id} item={item} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Featured Shops Preview Section */}
      {featuredShops.length > 0 && (
        <section className="mx-auto mt-14 max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between border-b border-slate-200 pb-4">
            <div>
              <h2 className="flex items-center gap-2 text-xl font-bold text-slate-900">
                <Store className="h-5 w-5 text-indigo-600" /> Gian hàng tiêu biểu
              </h2>
              <p className="mt-1 text-xs text-slate-500">Các cửa hàng máy tính uy tín trong hệ thống.</p>
            </div>
            <Link
              href="/shops"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-800"
            >
              Xem danh sách gian hàng <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-3">
            {featuredShops.map((shop) => (
              <div key={shop.id} className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:shadow-md">
                <div className="flex items-center gap-3">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-indigo-50 font-bold text-indigo-700">
                    {shop.avatarUrl ? <img src={shop.avatarUrl} alt="" className="h-full w-full object-cover" /> : shop.shopName.charAt(0).toUpperCase()}
                  </span>
                  <div className="min-w-0">
                    <p className="flex items-center gap-1.5 truncate text-sm font-bold text-slate-900">
                      {shop.shopName}
                      {shop.isVerified && <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500 truncate">{shop.ownerFullName}</p>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
                  <span className="flex items-center gap-1 font-semibold text-amber-600">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                    {Number(shop.averageRating || 5).toFixed(1)} ({shop.totalReviews || 0})
                  </span>
                  <span className="flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-slate-400" />
                    {shop.city || 'Toàn quốc'}
                  </span>
                </div>

                <Link
                  href={`/shops/${shop.id}`}
                  className="mt-4 flex items-center justify-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50/60 py-2 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100"
                >
                  Ghé thăm gian hàng <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Seller CTA Banner */}
      <section className="mx-auto mt-16 max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-cyan-600 via-sky-600 to-indigo-700 p-8 text-white shadow-xl sm:p-10">
          <div className="relative z-10 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3.5 py-1 text-xs font-semibold text-white backdrop-blur-md">
              <Zap className="h-3.5 w-3.5" /> Đăng tin miễn phí
            </span>
            <h2 className="mt-3 text-2xl font-extrabold sm:text-3xl">
              Bạn có linh kiện máy tính dư dùng muốn bán?
            </h2>
            <p className="mt-2 text-sm text-cyan-100 sm:text-base">
              Đăng bài trong 1 phút và kết nối trực tiếp tới hàng nghìn người mua tiềm năng trong cộng đồng PC.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                href="/listings/create"
                className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-slate-900 shadow-md transition hover:bg-slate-100"
              >
                <Plus className="h-4 w-4 text-cyan-700" /> Đăng tin bán sản phẩm
              </Link>
              <Link
                href="/seller/register"
                className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-5 py-3 text-sm font-semibold text-white backdrop-blur-md transition hover:bg-white/20"
              >
                Đăng ký mở Gian hàng <Store className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
