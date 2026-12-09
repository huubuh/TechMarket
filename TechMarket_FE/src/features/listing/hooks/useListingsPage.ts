import { type FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import type { ListingCardItem } from '../components/ListingCard';
import { listingApi } from '../services/listingApi';
import { findCategoryBySlug, flattenCategories, type FilterValues } from '../types';
import { listingQueryKeys } from '../queryKeys';
import { useCategoryTree } from './useCategoryTree';
import { getProvinceCodeFromLocation, getProvinceName, useAddressProvinces } from '@/features/address';
import { CONDITION_LABELS, EMPTY_FILTERS, PRICE_PRESETS } from '../config/listingSearchConfig';
import { filtersFromParams, formatPriceShort } from '../utils/listingSearchUtils';

interface PagedListings {
  content: ListingCardItem[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  last: boolean;
}

export function useListingsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    provinceOptions,
    isLoading: provinceOptionsLoading,
    isError: provinceOptionsError,
  } = useAddressProvinces();
  const paramsKey = searchParams.toString();
  const [filters, setFilters] = useState<FilterValues>(() => filtersFromParams(searchParams, provinceOptions));
  const [searchInput, setSearchInput] = useState(filters.search);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const page = Math.max(0, Number(searchParams.get('page')) || 0);

  const categoriesQuery = useCategoryTree();

  const requestParams = useMemo(() => {
    const source = new URLSearchParams(paramsKey);
    const params = new URLSearchParams();
    const categorySlug = source.get('categorySlug') ?? source.get('category');
    const allowed = ['search', 'itemCondition', 'minPrice', 'maxPrice', 'city', 'sortBy', 'sortDirection'];
    allowed.forEach((key) => {
      const value = source.get(key);
      if (value) params.set(key, value);
    });
    if (categorySlug) params.set('categorySlug', categorySlug);
    // Tin cửa hàng lọc theo tỉnh hiện tại của cửa hàng nên gửi kèm mã tỉnh của city.
    const provinceCode = getProvinceCodeFromLocation(source.get('city'), provinceOptions);
    if (provinceCode) params.set('provinceCode', provinceCode);
    params.set('page', String(Math.max(0, Number(source.get('page')) || 0)));
    params.set('size', '12');
    return params;
  }, [paramsKey, provinceOptions]);

  const listingsQuery = useQuery({
    queryKey: listingQueryKeys.list(requestParams.toString()),
    queryFn: async () => {
      const response = await listingApi.getListings<PagedListings>(requestParams);
      return response.data ?? {
        content: [],
        page: 0,
        size: 12,
        totalElements: 0,
        totalPages: 0,
        last: true,
      };
    },
  });

  const categoriesData = categoriesQuery.categories;
  const listings = listingsQuery.data?.content ?? [];
  const totalElements = listingsQuery.data?.totalElements ?? 0;
  const totalPages = listingsQuery.data?.totalPages ?? 0;
  const loading = listingsQuery.isPending;
  const error = listingsQuery.error instanceof Error
    ? listingsQuery.error.message
    : listingsQuery.isError
      ? 'Không thể tải danh sách tin đăng.'
      : null;

  const availableCategories = useMemo(
    () => flattenCategories(categoriesData ?? []),
    [categoriesData],
  );

  useEffect(() => {
    // Cần danh sách tỉnh để đổi tên tỉnh trong URL (city) sang mã tỉnh của ô chọn.
    const current = filtersFromParams(new URLSearchParams(paramsKey), provinceOptions);
    setFilters(current);
    setSearchInput(current.search);
  }, [paramsKey, provinceOptions]);

  // Sync state to URL searchParams
  const applyFilterParams = useCallback((newFilters: FilterValues) => {
    const next = new URLSearchParams();
    const [sortBy, sortDirection] = newFilters.sort.split(',');

    if (newFilters.search.trim()) next.set('search', newFilters.search.trim());
    if (newFilters.categorySlug.trim()) next.set('categorySlug', newFilters.categorySlug.trim());
    if (newFilters.itemCondition.trim()) next.set('itemCondition', newFilters.itemCondition.trim());
    if (newFilters.minPrice.trim()) next.set('minPrice', newFilters.minPrice.trim());
    if (newFilters.maxPrice.trim()) next.set('maxPrice', newFilters.maxPrice.trim());
    const provinceName = getProvinceName(newFilters.provinceCode, provinceOptions);
    if (provinceName) {
      next.set('city', provinceName);
    } else if (provinceOptions.length === 0) {
      // Danh sách tỉnh chưa tải được: giữ nguyên bộ lọc tỉnh đang có trên URL thay vì làm mất.
      const currentCity = searchParams.get('city');
      if (currentCity) next.set('city', currentCity);
    }
    if (sortBy && sortBy !== 'createdAt') next.set('sortBy', sortBy);
    if (sortDirection && sortDirection !== 'DESC') next.set('sortDirection', sortDirection);

    setSearchParams(next);
  }, [setSearchParams, provinceOptions, searchParams]);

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
      const cat = findCategoryBySlug(categoriesData ?? [], filters.categorySlug);
      badges.push({ key: 'categorySlug', label: `Danh mục: ${cat?.name || filters.categorySlug}` });
    }
    if (filters.itemCondition) {
      badges.push({ key: 'itemCondition', label: `Tình trạng: ${CONDITION_LABELS[filters.itemCondition] || filters.itemCondition}` });
    }
    if (filters.minPrice || filters.maxPrice) {
      const minText = filters.minPrice ? formatPriceShort(filters.minPrice) : '0';
      const maxText = filters.maxPrice ? formatPriceShort(filters.maxPrice) : '∞';
      badges.push({ key: 'minPrice', label: `Giá: ${minText} - ${maxText}` });
    }
    if (filters.provinceCode) {
      badges.push({
        key: 'provinceCode',
        label: `Khu vực: ${getProvinceName(filters.provinceCode, provinceOptions) ?? filters.provinceCode}`,
      });
    }

    return badges;
  }, [filters, categoriesData, provinceOptions]);

  const changePage = (nextPage: number) => {
    const next = new URLSearchParams(searchParams);
    if (nextPage > 0) next.set('page', String(nextPage));
    else next.delete('page');
    setSearchParams(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const selectedCategoryName = useMemo(() => {
    if (!filters.categorySlug) return 'Tất cả sản phẩm';
    return findCategoryBySlug(categoriesData ?? [], filters.categorySlug)?.name || 'Linh kiện PC';
  }, [filters.categorySlug, categoriesData]);

  return {
    provinceOptions,
    provinceOptionsLoading,
    provinceOptionsError,
    filters,
    searchInput,
    setSearchInput,
    categoriesError: categoriesQuery.isError,
    listings,
    totalElements,
    totalPages,
    loading,
    error,
    retryListings: () => void listingsQuery.refetch(),
    mobileFilterOpen,
    setMobileFilterOpen,
    page,
    availableCategories,
    updateSingleFilter,
    handlePricePreset,
    activePricePresetId,
    handleSearchSubmit,
    clearSingleFilter,
    resetAllFilters,
    activeFilterBadges,
    changePage,
    selectedCategoryName,
  };
}
