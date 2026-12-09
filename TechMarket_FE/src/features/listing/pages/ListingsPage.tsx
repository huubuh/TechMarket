import { type FormEvent, useEffect, useMemo, useState } from 'react';
import { Filter, RefreshCw, Search } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import ListingCard, { type ListingCardItem } from '@/features/listing/components/ListingCard';
import { listingApi } from '@/features/listing/listingApi';
import {
  flattenCategories,
  type CategoryOption,
} from '@/features/listing/types';

interface PagedListings {
  content: ListingCardItem[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  last: boolean;
}

interface FilterValues {
  search: string;
  categorySlug: string;
  listingType: string;
  itemCondition: string;
  minPrice: string;
  maxPrice: string;
  city: string;
  sort: string;
}

const EMPTY_FILTERS: FilterValues = {
  search: '',
  categorySlug: '',
  listingType: '',
  itemCondition: '',
  minPrice: '',
  maxPrice: '',
  city: '',
  sort: 'createdAt,DESC',
};

function filtersFromParams(params: URLSearchParams): FilterValues {
  return {
    search: params.get('search') ?? '',
    categorySlug: params.get('categorySlug') ?? params.get('category') ?? '',
    listingType: params.get('listingType') ?? '',
    itemCondition: params.get('itemCondition') ?? '',
    minPrice: params.get('minPrice') ?? '',
    maxPrice: params.get('maxPrice') ?? '',
    city: params.get('city') ?? '',
    sort: `${params.get('sortBy') ?? 'createdAt'},${params.get('sortDirection') ?? 'DESC'}`,
  };
}

export default function ListingsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const paramsKey = searchParams.toString();
  const [filters, setFilters] = useState<FilterValues>(() => filtersFromParams(searchParams));
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [categoriesError, setCategoriesError] = useState(false);
  const [listings, setListings] = useState<ListingCardItem[]>([]);
  const [totalElements, setTotalElements] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);

  const page = Math.max(0, Number(searchParams.get('page')) || 0);

  const availableCategories = useMemo(
    () => flattenCategories(categories),
    [categories],
  );

  useEffect(() => {
    let active = true;

    const loadCategories = async () => {
      try {
        const response = await listingApi.getCategories<CategoryOption[]>();
        if (active) setCategories(response.data ?? []);
      } catch {
        if (active) setCategoriesError(true);
      }
    };

    void loadCategories();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    setFilters(filtersFromParams(new URLSearchParams(paramsKey)));
  }, [paramsKey]);

  useEffect(() => {
    let active = true;

    const loadListings = async () => {
      setLoading(true);
      setError(null);

      const source = new URLSearchParams(paramsKey);
      const requestParams = new URLSearchParams();
      const categorySlug = source.get('categorySlug') ?? source.get('category');
      const allowed = ['search', 'listingType', 'itemCondition', 'minPrice', 'maxPrice', 'city', 'sortBy', 'sortDirection'];
      allowed.forEach((key) => {
        const value = source.get(key);
        if (value) requestParams.set(key, value);
      });
      if (categorySlug) requestParams.set('categorySlug', categorySlug);
      requestParams.set('page', String(Math.max(0, Number(source.get('page')) || 0)));
      requestParams.set('size', '12');

      try {
        const response = await listingApi.getListings<PagedListings>(requestParams);
        if (active) {
          setListings(response.data?.content ?? []);
          setTotalElements(response.data?.totalElements ?? 0);
          setTotalPages(response.data?.totalPages ?? 0);
        }
      } catch (requestError) {
        if (active) {
          setListings([]);
          setTotalElements(0);
          setTotalPages(0);
          setError(requestError instanceof Error ? requestError.message : 'Không thể tải danh sách tin đăng.');
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadListings();
    return () => {
      active = false;
    };
  }, [paramsKey, retryKey]);

  const advancedCount = useMemo(
    () => [filters.listingType, filters.itemCondition, filters.minPrice, filters.maxPrice, filters.city, filters.sort !== 'createdAt,DESC' ? filters.sort : ''].filter(Boolean).length,
    [filters],
  );

  const updateFilter = (key: keyof FilterValues, value: string) => {
    setFilters((current) => ({ ...current, [key]: value }));
  };

  const applyFilters = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const next = new URLSearchParams();
    const values = { ...filters };
    const [sortBy, sortDirection] = values.sort.split(',');

    (['search', 'categorySlug', 'listingType', 'itemCondition', 'minPrice', 'maxPrice', 'city'] as const).forEach((key) => {
      const value = values[key].trim();
      if (value) next.set(key, value);
    });
    if (sortBy !== 'createdAt') next.set('sortBy', sortBy);
    if (sortDirection !== 'DESC') next.set('sortDirection', sortDirection);
    setSearchParams(next);
  };

  const resetFilters = () => {
    setFilters(EMPTY_FILTERS);
    setSearchParams(new URLSearchParams());
  };

  const changePage = (nextPage: number) => {
    const next = new URLSearchParams(searchParams);
    if (nextPage > 0) next.set('page', String(nextPage));
    else next.delete('page');
    setSearchParams(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <form onSubmit={applyFilters} className="mt-4 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
        <div className="grid gap-2.5 md:grid-cols-[minmax(0,1fr)_220px_auto]">
          <div>
            <label htmlFor="listing-search" className="mb-1.5 block text-xs font-medium text-slate-600">Từ khóa</label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="listing-search"
                type="search"
                value={filters.search}
                onChange={(event) => updateFilter('search', event.target.value)}
                placeholder="Ví dụ: RTX 3060, Ryzen 5..."
                className="h-11 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm outline-none focus:border-cyan-400 focus:bg-white"
              />
            </div>
          </div>

          <div>
            <label htmlFor="listing-category" className="mb-1.5 block text-xs font-medium text-slate-600">Danh mục</label>
            <select
              id="listing-category"
              value={filters.categorySlug}
              onChange={(event) => updateFilter('categorySlug', event.target.value)}
              className="h-11 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm outline-none focus:border-cyan-400 focus:bg-white"
            >
              <option value="">Tất cả danh mục</option>
              {availableCategories.map((category) => <option key={category.id} value={category.slug}>{category.name}</option>)}
            </select>
            {categoriesError && <p className="mt-1 text-[11px] text-rose-600">Không thể tải danh mục.</p>}
          </div>

          <button type="submit" className="self-end rounded-lg bg-cyan-600 px-5 py-3 text-sm font-semibold text-white hover:bg-cyan-700">
            Tìm kiếm
          </button>
        </div>

        <details className="mt-3 border-t border-slate-100 pt-3">
          <summary className="flex cursor-pointer list-none items-center gap-2 text-sm font-medium text-slate-600 hover:text-cyan-700">
            <Filter className="h-4 w-4" /> Bộ lọc thêm{advancedCount > 0 ? ` (${advancedCount})` : ''}
          </summary>
          <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            <label className="text-xs font-medium text-slate-600">
              Nhu cầu
              <select value={filters.listingType} onChange={(event) => updateFilter('listingType', event.target.value)} className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-normal text-slate-800 outline-none focus:border-cyan-400">
                <option value="">Tất cả</option>
                <option value="SELL">Cần bán</option>
                <option value="BUY">Cần mua</option>
              </select>
            </label>
            <label className="text-xs font-medium text-slate-600">
              Tình trạng
              <select value={filters.itemCondition} onChange={(event) => updateFilter('itemCondition', event.target.value)} className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-normal text-slate-800 outline-none focus:border-cyan-400">
                <option value="">Tất cả</option>
                <option value="NEW">Mới</option>
                <option value="LIKE_NEW">Như mới</option>
                <option value="GOOD">Tốt</option>
                <option value="FAIR">Khá</option>
              </select>
            </label>
            <label className="text-xs font-medium text-slate-600">
              Khu vực
              <input value={filters.city} onChange={(event) => updateFilter('city', event.target.value)} placeholder="Tỉnh / thành phố" className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-normal text-slate-800 outline-none focus:border-cyan-400" />
            </label>
            <label className="text-xs font-medium text-slate-600">
              Giá từ
              <input type="number" min="0" value={filters.minPrice} onChange={(event) => updateFilter('minPrice', event.target.value)} placeholder="0 ₫" className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-normal text-slate-800 outline-none focus:border-cyan-400" />
            </label>
            <label className="text-xs font-medium text-slate-600">
              Giá đến
              <input type="number" min="0" value={filters.maxPrice} onChange={(event) => updateFilter('maxPrice', event.target.value)} placeholder="Không giới hạn" className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-normal text-slate-800 outline-none focus:border-cyan-400" />
            </label>
            <label className="text-xs font-medium text-slate-600">
              Sắp xếp
              <select value={filters.sort} onChange={(event) => updateFilter('sort', event.target.value)} className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-normal text-slate-800 outline-none focus:border-cyan-400">
                <option value="createdAt,DESC">Mới đăng</option>
                <option value="price,ASC">Giá thấp đến cao</option>
                <option value="price,DESC">Giá cao đến thấp</option>
              </select>
            </label>
          </div>
          <div className="mt-3 flex justify-end gap-2">
            <button type="button" onClick={resetFilters} className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-500 hover:bg-slate-50 hover:text-slate-800">
              <RefreshCw className="h-4 w-4" /> Đặt lại
            </button>
            <button type="submit" className="rounded-lg border border-cyan-200 bg-cyan-50 px-4 py-2 text-sm font-medium text-cyan-700 hover:bg-cyan-100">
              Áp dụng bộ lọc
            </button>
          </div>
        </details>
      </form>

      <div className="mb-4 mt-6 flex items-center justify-between gap-4">
        <h2 className="text-base font-semibold text-slate-900">Kết quả</h2>
        {!loading && !error && <span className="text-xs text-slate-500">{totalElements.toLocaleString('vi-VN')} tin đăng</span>}
      </div>

      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white py-16 text-center text-sm text-slate-500">Đang tải danh sách...</div>
      ) : error ? (
        <div className="rounded-2xl border border-slate-200 bg-white px-5 py-14 text-center">
          <p className="text-sm font-medium text-slate-700">{error}</p>
          <button type="button" onClick={() => setRetryKey((key) => key + 1)} className="mt-3 text-sm font-medium text-cyan-700 hover:text-cyan-800">Thử lại</button>
        </div>
      ) : listings.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white px-5 py-16 text-center">
          <p className="text-sm font-medium text-slate-700">Không tìm thấy tin đăng phù hợp.</p>
          <button type="button" onClick={resetFilters} className="mt-3 text-sm font-medium text-cyan-700 hover:text-cyan-800">Xóa bộ lọc</button>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5 xl:grid-cols-4">
          {listings.map((item) => <ListingCard key={item.id} item={item} />)}
        </div>
      )}

      {totalPages > 1 && (
        <nav aria-label="Phân trang" className="mt-8 flex items-center justify-center gap-3">
          <button type="button" disabled={page === 0} onClick={() => changePage(page - 1)} className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40">
            Trang trước
          </button>
          <span className="text-sm text-slate-500">{page + 1} / {totalPages}</span>
          <button type="button" disabled={page + 1 >= totalPages} onClick={() => changePage(page + 1)} className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40">
            Trang sau
          </button>
        </nav>
      )}
    </div>
  );
}
