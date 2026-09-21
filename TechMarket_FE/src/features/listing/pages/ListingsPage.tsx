import { type FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Check,
  Cpu,
  Filter,
  Grid,
  Headphones,
  Keyboard,
  Laptop,
  MapPin,
  Monitor,
  Mouse,
  Package,
  RotateCcw,
  Search,
  Server,
  SlidersHorizontal,
  Tag,
  Wifi,
  X,
} from 'lucide-react';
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

const PRICE_PRESETS = [
  { id: 'ALL', label: 'Tất cả giá', min: '', max: '' },
  { id: 'UNDER_1M', label: 'Dưới 1 triệu', min: '', max: '1000000' },
  { id: '1M_5M', label: '1 - 5 triệu', min: '1000000', max: '5000000' },
  { id: '5M_10M', label: '5 - 10 triệu', min: '5000000', max: '10000000' },
  { id: '10M_20M', label: '10 - 20 triệu', min: '10000000', max: '20000000' },
  { id: 'ABOVE_20M', label: 'Trên 20 triệu', min: '20000000', max: '' },
];

const CONDITIONS = [
  { value: '', label: 'Tất cả tình trạng' },
  { value: 'NEW', label: 'Mới 100%' },
  { value: 'LIKE_NEW', label: 'Như mới (99%)' },
  { value: 'GOOD', label: 'Tốt (90-95%)' },
  { value: 'FAIR', label: 'Khá (Đã qua sử dụng)' },
];

const CONDITION_LABELS: Record<string, string> = {
  NEW: 'Mới 100%',
  LIKE_NEW: 'Như mới (99%)',
  GOOD: 'Tốt (90-95%)',
  FAIR: 'Khá',
};

const TYPES = [
  { value: '', label: 'Tất cả nhu cầu' },
  { value: 'SELL', label: 'Cần bán' },
  { value: 'BUY', label: 'Cần mua' },
];

const SORT_OPTIONS = [
  { value: 'createdAt,DESC', label: 'Mới đăng nhất' },
  { value: 'price,ASC', label: 'Giá: Thấp đến cao' },
  { value: 'price,DESC', label: 'Giá: Cao đến thấp' },
  { value: 'viewCount,DESC', label: 'Xem nhiều nhất' },
];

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

function getCategoryIcon(slug: string) {
  const s = slug.toLowerCase();
  if (s.includes('laptop')) return Laptop;
  if (s.includes('vga') || s.includes('card')) return Cpu;
  if (s.includes('man-hinh') || s.includes('monitor')) return Monitor;
  if (s.includes('ban-phim') || s.includes('keyboard')) return Keyboard;
  if (s.includes('chuot') || s.includes('mouse')) return Mouse;
  if (s.includes('tai-nghe') || s.includes('headphone')) return Headphones;
  if (s.includes('pc') || s.includes('may-tinh')) return Server;
  if (s.includes('mang') || s.includes('wifi')) return Wifi;
  return Package;
}

function formatPriceShort(numStr: string) {
  const num = Number(numStr);
  if (!numStr || isNaN(num)) return '';
  if (num >= 1000000) {
    const m = num / 1000000;
    return `${m % 1 === 0 ? m : m.toFixed(1)} tr`;
  }
  if (num >= 1000) {
    return `${(num / 1000).toFixed(0)}k`;
  }
  return `${num} ₫`;
}

export default function ListingsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const paramsKey = searchParams.toString();
  const [filters, setFilters] = useState<FilterValues>(() => filtersFromParams(searchParams));
  const [searchInput, setSearchInput] = useState(filters.search);
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [categoriesError, setCategoriesError] = useState(false);
  const [listings, setListings] = useState<ListingCardItem[]>([]);
  const [totalElements, setTotalElements] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryKey, setRetryKey] = useState(0);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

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
    const current = filtersFromParams(new URLSearchParams(paramsKey));
    setFilters(current);
    setSearchInput(current.search);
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

  // Sync state to URL searchParams
  const applyFilterParams = useCallback((newFilters: FilterValues) => {
    const next = new URLSearchParams();
    const [sortBy, sortDirection] = newFilters.sort.split(',');

    if (newFilters.search.trim()) next.set('search', newFilters.search.trim());
    if (newFilters.categorySlug.trim()) next.set('categorySlug', newFilters.categorySlug.trim());
    if (newFilters.listingType.trim()) next.set('listingType', newFilters.listingType.trim());
    if (newFilters.itemCondition.trim()) next.set('itemCondition', newFilters.itemCondition.trim());
    if (newFilters.minPrice.trim()) next.set('minPrice', newFilters.minPrice.trim());
    if (newFilters.maxPrice.trim()) next.set('maxPrice', newFilters.maxPrice.trim());
    if (newFilters.city.trim()) next.set('city', newFilters.city.trim());
    if (sortBy && sortBy !== 'createdAt') next.set('sortBy', sortBy);
    if (sortDirection && sortDirection !== 'DESC') next.set('sortDirection', sortDirection);

    setSearchParams(next);
  }, [setSearchParams]);

  const updateSingleFilter = (key: keyof FilterValues, value: string) => {
    const updated = { ...filters, [key]: value };
    setFilters(updated);
    applyFilterParams(updated);
  };

  const handlePricePreset = (min: string, max: string) => {
    const updated = { ...filters, minPrice: min, maxPrice: max };
    setFilters(updated);
    applyFilterParams(updated);
  };

  const activePricePresetId = useMemo(() => {
    const preset = PRICE_PRESETS.find(
      (p) => p.min === filters.minPrice && p.max === filters.maxPrice,
    );
    return preset ? preset.id : 'CUSTOM';
  }, [filters.minPrice, filters.maxPrice]);

  const handleSearchSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    updateSingleFilter('search', searchInput);
  };

  const clearSingleFilter = (key: keyof FilterValues) => {
    const updated = { ...filters, [key]: key === 'sort' ? 'createdAt,DESC' : '' };
    if (key === 'minPrice' || key === 'maxPrice') {
      updated.minPrice = '';
      updated.maxPrice = '';
    }
    if (key === 'search') setSearchInput('');
    setFilters(updated);
    applyFilterParams(updated);
  };

  const resetAllFilters = () => {
    setFilters(EMPTY_FILTERS);
    setSearchInput('');
    setSearchParams(new URLSearchParams());
  };

  const activeFilterBadges = useMemo(() => {
    const badges: Array<{ key: keyof FilterValues; label: string }> = [];

    if (filters.search) {
      badges.push({ key: 'search', label: `Từ khóa: "${filters.search}"` });
    }
    if (filters.categorySlug) {
      const cat = availableCategories.find((c) => c.slug === filters.categorySlug);
      badges.push({ key: 'categorySlug', label: `Danh mục: ${cat?.name || filters.categorySlug}` });
    }
    if (filters.listingType) {
      badges.push({ key: 'listingType', label: `Nhu cầu: ${filters.listingType === 'BUY' ? 'Cần mua' : 'Cần bán'}` });
    }
    if (filters.itemCondition) {
      badges.push({ key: 'itemCondition', label: `Tình trạng: ${CONDITION_LABELS[filters.itemCondition] || filters.itemCondition}` });
    }
    if (filters.minPrice || filters.maxPrice) {
      const minText = filters.minPrice ? formatPriceShort(filters.minPrice) : '0';
      const maxText = filters.maxPrice ? formatPriceShort(filters.maxPrice) : '∞';
      badges.push({ key: 'minPrice', label: `Giá: ${minText} - ${maxText}` });
    }
    if (filters.city) {
      badges.push({ key: 'city', label: `Khu vực: ${filters.city}` });
    }

    return badges;
  }, [filters, availableCategories]);

  const changePage = (nextPage: number) => {
    const next = new URLSearchParams(searchParams);
    if (nextPage > 0) next.set('page', String(nextPage));
    else next.delete('page');
    setSearchParams(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const selectedCategoryName = useMemo(() => {
    if (!filters.categorySlug) return 'Tất cả sản phẩm';
    return availableCategories.find((c) => c.slug === filters.categorySlug)?.name || 'Linh kiện PC';
  }, [filters.categorySlug, availableCategories]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      {/* Header Search & Category Pills Bar */}
      <div className="rounded-3xl border border-slate-200/80 bg-gradient-to-b from-white to-slate-50/60 p-5 shadow-sm sm:p-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
              Chợ mua bán linh kiện & PC
            </h1>
            <p className="mt-1 text-xs text-slate-500 sm:text-sm">
              Tìm kiếm linh kiện máy tính, VGA, CPU, Laptop giá tốt từ các shop uy tín.
            </p>
          </div>

          <form onSubmit={handleSearchSubmit} className="relative w-full md:max-w-md">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Tìm theo tên sản phẩm, mã linh kiện, VGA..."
              className="h-11 w-full rounded-full border border-slate-200 bg-white pl-10 pr-24 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/10"
            />
            <button
              type="submit"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-full bg-cyan-600 px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-cyan-700"
            >
              Tìm kiếm
            </button>
          </form>
        </div>

        {/* Horizontal Category Scroll Bar */}
        <div className="mt-5 border-t border-slate-100 pt-4">
          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-thin scrollbar-thumb-slate-200">
            <button
              type="button"
              onClick={() => updateSingleFilter('categorySlug', '')}
              className={`flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-medium transition ${
                !filters.categorySlug
                  ? 'bg-cyan-600 text-white shadow-sm shadow-cyan-600/20'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <Grid className="h-4 w-4" />
              <span>Tất cả</span>
            </button>

            {availableCategories.map((category) => {
              const Icon = getCategoryIcon(category.slug);
              const isActive = filters.categorySlug === category.slug;
              return (
                <button
                  key={category.id}
                  type="button"
                  onClick={() => updateSingleFilter('categorySlug', category.slug)}
                  className={`flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-medium transition ${
                    isActive
                      ? 'bg-cyan-600 text-white shadow-sm shadow-cyan-600/20'
                      : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{category.name}</span>
                </button>
              );
            })}
          </div>
          {categoriesError && (
            <p className="mt-2 text-xs text-rose-600">Không thể tải danh sách danh mục.</p>
          )}
        </div>
      </div>

      {/* Main Grid: Sidebar Filters (Desktop) + Products List */}
      <div className="mt-6 lg:grid lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-8 lg:items-start">
        {/* Desktop Sidebar Filter Panel */}
        <aside className="hidden space-y-6 rounded-2xl border border-slate-200 bg-white p-5 lg:block lg:sticky lg:top-24">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <SlidersHorizontal className="h-4 w-4 text-cyan-600" /> Bộ lọc sản phẩm
            </h2>
            {activeFilterBadges.length > 0 && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-cyan-700"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Đặt lại
              </button>
            )}
          </div>

          {/* Filter Group: Nhu cầu */}
          <div>
            <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
              Nhu cầu
            </h3>
            <div className="space-y-1">
              {TYPES.map((type) => (
                <button
                  key={type.value}
                  type="button"
                  onClick={() => updateSingleFilter('listingType', type.value)}
                  className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-xs font-medium transition ${
                    filters.listingType === type.value
                      ? 'bg-cyan-50 text-cyan-800 font-semibold'
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <span>{type.label}</span>
                  {filters.listingType === type.value && <Check className="h-3.5 w-3.5 text-cyan-600" />}
                </button>
              ))}
            </div>
          </div>

          {/* Filter Group: Mức giá (Presets & Custom) */}
          <div className="border-t border-slate-100 pt-5">
            <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
              Khoảng giá
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {PRICE_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handlePricePreset(preset.min, preset.max)}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                    activePricePresetId === preset.id
                      ? 'bg-cyan-600 text-white font-semibold'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2">
              <input
                type="number"
                min="0"
                value={filters.minPrice}
                onChange={(e) => updateSingleFilter('minPrice', e.target.value)}
                placeholder="Giá từ (₫)"
                className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs outline-none focus:border-cyan-400 focus:bg-white"
              />
              <input
                type="number"
                min="0"
                value={filters.maxPrice}
                onChange={(e) => updateSingleFilter('maxPrice', e.target.value)}
                placeholder="Đến (₫)"
                className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs outline-none focus:border-cyan-400 focus:bg-white"
              />
            </div>
          </div>

          {/* Filter Group: Tình trạng */}
          <div className="border-t border-slate-100 pt-5">
            <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
              Tình trạng
            </h3>
            <div className="space-y-1">
              {CONDITIONS.map((cond) => (
                <button
                  key={cond.value}
                  type="button"
                  onClick={() => updateSingleFilter('itemCondition', cond.value)}
                  className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-xs font-medium transition ${
                    filters.itemCondition === cond.value
                      ? 'bg-cyan-50 text-cyan-800 font-semibold'
                      : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <span>{cond.label}</span>
                  {filters.itemCondition === cond.value && <Check className="h-3.5 w-3.5 text-cyan-600" />}
                </button>
              ))}
            </div>
          </div>

          {/* Filter Group: Khu vực */}
          <div className="border-t border-slate-100 pt-5">
            <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
              Khu vực
            </h3>
            <div className="relative">
              <MapPin className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={filters.city}
                onChange={(e) => updateSingleFilter('city', e.target.value)}
                placeholder="Tỉnh / thành phố..."
                className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-2.5 text-xs outline-none focus:border-cyan-400 focus:bg-white"
              />
            </div>
          </div>
        </aside>

        {/* Right Product Grid Area */}
        <main className="min-w-0">
          {/* Top Control Bar: Active Filter Badges & Sort Dropdown & Mobile Filter Toggle */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200 pb-4">
            <div className="flex items-center justify-between gap-3 sm:justify-start">
              <button
                type="button"
                onClick={() => setMobileFilterOpen(true)}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50 lg:hidden"
              >
                <SlidersHorizontal className="h-4 w-4 text-cyan-600" />
                <span>Bộ lọc</span>
                {activeFilterBadges.length > 0 && (
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-cyan-600 text-[10px] font-bold text-white">
                    {activeFilterBadges.length}
                  </span>
                )}
              </button>

              <div className="text-sm font-semibold text-slate-900">
                {selectedCategoryName}
                {!loading && !error && (
                  <span className="ml-2 text-xs font-normal text-slate-500">
                    ({totalElements.toLocaleString('vi-VN')} kết quả)
                  </span>
                )}
              </div>
            </div>

            {/* Sort Dropdown */}
            <div className="flex items-center gap-2 self-end sm:self-auto">
              <ArrowUpDown className="h-4 w-4 text-slate-400" />
              <span className="text-xs text-slate-500 hidden sm:inline">Sắp xếp:</span>
              <select
                value={filters.sort}
                onChange={(e) => updateSingleFilter('sort', e.target.value)}
                className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 outline-none hover:border-slate-300 focus:border-cyan-500"
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Active Filter Tags Bar */}
          {activeFilterBadges.length > 0 && (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="text-xs text-slate-400 font-medium flex items-center gap-1">
                <Tag className="h-3 w-3" /> Đang lọc:
              </span>
              {activeFilterBadges.map((badge) => (
                <span
                  key={badge.key}
                  className="inline-flex items-center gap-1.5 rounded-full bg-cyan-50 px-3 py-1 text-xs font-medium text-cyan-800 border border-cyan-200/60"
                >
                  {badge.label}
                  <button
                    type="button"
                    onClick={() => clearSingleFilter(badge.key)}
                    aria-label={`Xóa bộ lọc ${badge.label}`}
                    className="rounded-full p-0.5 text-cyan-600 hover:bg-cyan-200 hover:text-cyan-900"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </span>
              ))}

              <button
                type="button"
                onClick={resetAllFilters}
                className="text-xs font-semibold text-rose-600 hover:underline ml-1"
              >
                Xóa tất cả
              </button>
            </div>
          )}

          {/* Products Grid / Status */}
          <div className="mt-5">
            {loading ? (
              <div className="rounded-3xl border border-slate-200 bg-white p-16 text-center text-sm text-slate-500 shadow-sm">
                <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-slate-200 border-t-cyan-600" />
                <p className="mt-3 font-medium">Đang tải danh sách sản phẩm...</p>
              </div>
            ) : error ? (
              <div className="rounded-3xl border border-slate-200 bg-white p-12 text-center shadow-sm">
                <p className="text-sm font-medium text-slate-700">{error}</p>
                <button
                  type="button"
                  onClick={() => setRetryKey((key) => key + 1)}
                  className="mt-4 rounded-xl bg-cyan-600 px-4 py-2 text-xs font-semibold text-white hover:bg-cyan-700"
                >
                  Thử lại
                </button>
              </div>
            ) : listings.length === 0 ? (
              <div className="rounded-3xl border border-slate-200 bg-white p-16 text-center shadow-sm">
                <Package className="mx-auto h-12 w-12 text-slate-300" strokeWidth={1.3} />
                <h3 className="mt-3 text-base font-semibold text-slate-800">
                  Không tìm thấy tin đăng phù hợp
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  Hãy thử thay đổi từ khóa tìm kiếm hoặc bỏ bớt điều kiện bộ lọc.
                </p>
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="mt-5 inline-flex items-center gap-1.5 rounded-xl border border-cyan-200 bg-cyan-50 px-4 py-2 text-xs font-semibold text-cyan-700 hover:bg-cyan-100"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Xóa bộ lọc
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3.5 md:grid-cols-3 xl:grid-cols-4 sm:gap-5">
                {listings.map((item) => (
                  <ListingCard key={item.id} item={item} />
                ))}
              </div>
            )}

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <nav aria-label="Phân trang" className="mt-10 flex items-center justify-center gap-3">
                <button
                  type="button"
                  disabled={page === 0}
                  onClick={() => changePage(page - 1)}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Trang trước
                </button>
                <span className="text-xs font-medium text-slate-500">
                  Trang <strong className="text-slate-800">{page + 1}</strong> / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={page + 1 >= totalPages}
                  onClick={() => changePage(page + 1)}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Trang sau
                </button>
              </nav>
            )}
          </div>
        </main>
      </div>

      {/* Mobile Drawer Filter Modal */}
      {mobileFilterOpen && (
        <div
          className="fixed inset-0 z-[60] flex justify-end bg-slate-900/40 backdrop-blur-xs lg:hidden"
          onMouseDown={(e) => e.target === e.currentTarget && setMobileFilterOpen(false)}
        >
          <div className="flex h-full w-full max-w-xs flex-col bg-white p-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                <Filter className="h-5 w-5 text-cyan-600" /> Bộ lọc tìm kiếm
              </h2>
              <button
                type="button"
                onClick={() => setMobileFilterOpen(false)}
                aria-label="Đóng"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-6 py-4 pr-1">
              {/* Nhu cầu */}
              <div>
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Nhu cầu
                </h3>
                <div className="space-y-1">
                  {TYPES.map((type) => (
                    <button
                      key={type.value}
                      type="button"
                      onClick={() => updateSingleFilter('listingType', type.value)}
                      className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-xs font-medium ${
                        filters.listingType === type.value
                          ? 'bg-cyan-50 text-cyan-800 font-semibold'
                          : 'text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <span>{type.label}</span>
                      {filters.listingType === type.value && <Check className="h-4 w-4 text-cyan-600" />}
                    </button>
                  ))}
                </div>
              </div>

              {/* Mức giá */}
              <div className="border-t border-slate-100 pt-4">
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Khoảng giá
                </h3>
                <div className="flex flex-wrap gap-1.5">
                  {PRICE_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handlePricePreset(preset.min, preset.max)}
                      className={`rounded-lg px-2.5 py-1.5 text-xs font-medium ${
                        activePricePresetId === preset.id
                          ? 'bg-cyan-600 text-white font-semibold'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    min="0"
                    value={filters.minPrice}
                    onChange={(e) => updateSingleFilter('minPrice', e.target.value)}
                    placeholder="Giá từ (₫)"
                    className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs outline-none"
                  />
                  <input
                    type="number"
                    min="0"
                    value={filters.maxPrice}
                    onChange={(e) => updateSingleFilter('maxPrice', e.target.value)}
                    placeholder="Đến (₫)"
                    className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs outline-none"
                  />
                </div>
              </div>

              {/* Tình trạng */}
              <div className="border-t border-slate-100 pt-4">
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Tình trạng
                </h3>
                <div className="space-y-1">
                  {CONDITIONS.map((cond) => (
                    <button
                      key={cond.value}
                      type="button"
                      onClick={() => updateSingleFilter('itemCondition', cond.value)}
                      className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-xs font-medium ${
                        filters.itemCondition === cond.value
                          ? 'bg-cyan-50 text-cyan-800 font-semibold'
                          : 'text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <span>{cond.label}</span>
                      {filters.itemCondition === cond.value && <Check className="h-4 w-4 text-cyan-600" />}
                    </button>
                  ))}
                </div>
              </div>

              {/* Khu vực */}
              <div className="border-t border-slate-100 pt-4">
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Khu vực
                </h3>
                <input
                  type="text"
                  value={filters.city}
                  onChange={(e) => updateSingleFilter('city', e.target.value)}
                  placeholder="Tỉnh / thành phố..."
                  className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs outline-none"
                />
              </div>
            </div>

            <div className="mt-auto border-t border-slate-100 pt-4 flex gap-2">
              <button
                type="button"
                onClick={resetAllFilters}
                className="flex-1 rounded-xl border border-slate-200 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                Đặt lại
              </button>
              <button
                type="button"
                onClick={() => setMobileFilterOpen(false)}
                className="flex-1 rounded-xl bg-cyan-600 py-2.5 text-xs font-semibold text-white hover:bg-cyan-700"
              >
                Xem kết quả
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
