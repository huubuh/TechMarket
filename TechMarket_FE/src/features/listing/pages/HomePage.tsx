import {
  type FormEvent,
  useEffect,
  useState,
} from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Search } from "lucide-react";
import Link from "@/components/ui/Link";
import CategoryCarousel from "@/features/listing/components/CategoryCarousel";
import ListingCard, {
  type ListingCardItem,
} from "@/features/listing/components/ListingCard";
import { listingApi } from "@/features/listing/listingApi";
import { type CategoryOption } from "@/features/listing/types";

interface PagedListings {
  content: ListingCardItem[];
}

export default function HomePage() {
  const navigate = useNavigate();
  const [keyword, setKeyword] = useState("");
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [categoriesError, setCategoriesError] = useState(false);
  const [listings, setListings] = useState<ListingCardItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [retryKey, setRetryKey] = useState(0);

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
      setLoading(true);
      setError(false);
      try {
        const params = new URLSearchParams({
          page: "0",
          size: "8",
          sortBy: "createdAt",
          sortDirection: "DESC",
        });
        const response = await listingApi.getListings<PagedListings>(params);
        if (active) setListings(response.data?.content ?? []);
      } catch {
        if (active) setError(true);
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadLatestListings();
    return () => {
      active = false;
    };
  }, [retryKey]);

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const search = keyword.trim();
    navigate(
      search ? `/listings?search=${encodeURIComponent(search)}` : "/listings",
    );
  };

  return (
    <div className="pb-14">
      <section className="bg-cyan-600 px-4 pb-14 pt-12 text-white sm:px-6 sm:pb-16 sm:pt-14">
        <div className="mx-auto max-w-3xl text-center">
          <p className="mb-3 text-sm font-medium text-indigo-100">
            Chợ linh kiện dành cho cộng đồng PC
          </p>
          <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            Tìm linh kiện phù hợp, giao dịch dễ dàng
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm leading-6 text-indigo-100 sm:text-base">
            Mua, bán và trao đổi linh kiện máy tính theo nhu cầu, tình trạng và
            khu vực của bạn.
          </p>

          <form
            onSubmit={handleSearch}
            className="mx-auto mt-7 flex max-w-2xl items-center rounded-xl bg-white p-1.5 shadow-lg"
          >
            <label htmlFor="home-search" className="sr-only">
              Tìm kiếm linh kiện
            </label>
            <Search className="ml-3 h-5 w-5 shrink-0 text-slate-400" />
            <input
              id="home-search"
              type="search"
              value={keyword}
              onChange={(event) => setKeyword(event.target.value)}
              placeholder="Tìm sản phâm..."
              className="min-w-0 flex-1 bg-transparent px-3 py-2.5 text-sm text-slate-900 outline-none placeholder:text-slate-400"
            />
            <button
              type="submit"
              className="shrink-0 rounded-lg bg-cyan-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-cyan-800 cursor-pointer"
            >
              Tìm kiếm
            </button>
          </form>
        </div>
      </section>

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

      <section
        aria-labelledby="latest-title"
        className="mx-auto mt-10 max-w-7xl px-4 sm:px-6 lg:px-8"
      >
        <div className="mb-5 flex items-end justify-between gap-4">
          <div>
            <h2
              id="latest-title"
              className="text-xl font-semibold text-slate-900"
            >
              Tin đăng mới
            </h2>
          </div>
          <Link
            href="/listings"
            className="inline-flex shrink-0 items-center gap-1.5 text-sm font-medium text-cyan-700 hover:text-cyan-800"
          >
            Xem tất cả <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loading ? (
          <div className="rounded-2xl border border-slate-200 bg-white px-5 py-14 text-center text-sm text-slate-500">
            Đang tải tin đăng...
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-slate-200 bg-white px-5 py-12 text-center">
            <p className="text-sm font-medium text-slate-700">
              Chưa thể tải tin đăng mới.
            </p>
            <button
              type="button"
              onClick={() => setRetryKey((key) => key + 1)}
              className="mt-3 text-sm font-medium text-cyan-700 hover:text-cyan-800"
            >
              Thử lại
            </button>
          </div>
        ) : listings.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white px-5 py-14 text-center text-sm text-slate-500">
            Chưa có tin đăng nào. Hãy là người đầu tiên chia sẻ nhu cầu của bạn.
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5 xl:grid-cols-4">
            {listings.map((item) => (
              <ListingCard key={item.id} item={item} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
