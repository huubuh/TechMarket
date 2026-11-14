import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import type { ListingCardItem } from '../components/ListingCard';
import { listingApi } from '../services/listingApi';
import { findCategoryBySlug, flattenCategories, type FilterValues, type ListingFacets } from '../types';
import { listingQueryKeys } from '../queryKeys';
import { useCategoryTree } from './useCategoryTree';
import { getProvinceCodeFromLocation, getProvinceName, useAddressProvinces } from '@/features/address';
import { EMPTY_FILTERS } from '../config/listingSearchConfig';
import { filtersFromParams, specsFromParams } from '../utils/listingSearchUtils';

interface PagedListings {
  content: ListingCardItem[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  last: boolean;
}

// Số tin mỗi trang, chia hết cho 2, 3 và 4 cột.
const PAGE_SIZE = 24;

// Đưa người dùng về đầu trang để thấy kết quả mới.
function scrollToTop() {
  if (window.scrollY > 0) window.scrollTo({ top: 0, behavior: 'smooth' });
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
  const [filterOpen, setFilterOpen] = useState(false);
  const page = Math.max(0, Number(searchParams.get('page')) || 0);

  const categoriesQuery = useCategoryTree();

  const requestParams = useMemo(() => {
    const source = new URLSearchParams(paramsKey);
    const params = new URLSearchParams();
    const categorySlug = source.get('categorySlug') ?? source.get('category');
    const allowed = ['search', 'conditions', 'minPrice', 'maxPrice', 'city', 'listingScope', 'sortBy', 'sortDirection'];
    allowed.forEach((key) => {
      const value = source.get(key);
      if (value) params.set(key, value);
    });
    if (categorySlug) params.set('categorySlug', categorySlug);
    Object.entries(specsFromParams(source)).forEach(([key, values]) => params.set(`specs[${key}]`, values.join(',')));
    // Tin cửa hàng lọc theo tỉnh hiện tại của cửa hàng nên gửi kèm mã tỉnh của city.
    const provinceCode = getProvinceCodeFromLocation(source.get('city'), provinceOptions);
    if (provinceCode) params.set('provinceCode', provinceCode);
    params.set('page', String(Math.max(0, Number(source.get('page')) || 0)));
    params.set('size', String(PAGE_SIZE));
    return params;
  }, [paramsKey, provinceOptions]);

  const listingsQuery = useQuery({
    queryKey: listingQueryKeys.list(requestParams.toString()),
    queryFn: async () => {
      const response = await listingApi.getListings<PagedListings>(requestParams);
      return response.data ?? {
        content: [],
        page: 0,
        size: PAGE_SIZE,
        totalElements: 0,
        totalPages: 0,
        last: true,
      };
    },
  });

  // Thống kê giá và tình trạng theo cùng bộ lọc, không phụ thuộc trang hay cách sắp xếp.
  const facetParams = useMemo(() => {
    const params = new URLSearchParams(requestParams);
    ['page', 'size', 'sortBy', 'sortDirection'].forEach((key) => params.delete(key));
    return params;
  }, [requestParams]);

  const facetsQuery = useQuery({
    queryKey: listingQueryKeys.facets(facetParams.toString()),
    queryFn: async () => (await listingApi.getFacets<ListingFacets>(facetParams)).data ?? null,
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
  }, [paramsKey, provinceOptions]);

  // Sync state to URL searchParams
  const applyFilterParams = useCallback((newFilters: FilterValues) => {
    const next = new URLSearchParams();
    const [sortBy, sortDirection] = newFilters.sort.split(',');

    if (newFilters.search.trim()) next.set('search', newFilters.search.trim());
    if (newFilters.categorySlug.trim()) next.set('categorySlug', newFilters.categorySlug.trim());
    if (newFilters.conditions.length) next.set('conditions', newFilters.conditions.join(','));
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
    if (newFilters.listingScope) next.set('listingScope', newFilters.listingScope);
    Object.entries(newFilters.specs).forEach(([key, values]) => {
      if (values.length) next.set(`specs[${key}]`, values.join(','));
    });
    if (sortBy && sortBy !== 'createdAt') next.set('sortBy', sortBy);
    if (sortDirection && sortDirection !== 'DESC') next.set('sortDirection', sortDirection);

    setSearchParams(next);
    scrollToTop();
  }, [setSearchParams, provinceOptions, searchParams]);

  const updateSingleFilter = (key: Exclude<keyof FilterValues, 'specs' | 'conditions'>, value: string) => {
    const updated = { ...filters, [key]: value };
    // Thông số thuộc về danh mục, đổi danh mục thì bỏ lọc thông số.
    if (key === 'categorySlug') updated.specs = {};
    setFilters(updated);
    applyFilterParams(updated);
  };

  const updatePriceRange = (min: string, max: string) => {
    const updated = { ...filters, minPrice: min, maxPrice: max };
    setFilters(updated);
    applyFilterParams(updated);
  };

  const updateSpecFilter = (key: string, values: string[]) => {
    const specs = { ...filters.specs };
    if (values.length) specs[key] = values;
    else delete specs[key];
    const updated = { ...filters, specs };
    setFilters(updated);
    applyFilterParams(updated);
  };

  // Các trường thông số dùng để lọc của danh mục đang chọn.
  const specFilterFields = useMemo(() => {
    if (!filters.categorySlug) return [];
    const category = findCategoryBySlug(categoriesData ?? [], filters.categorySlug);
    return (category?.specTemplate?.fields ?? []).filter((field) => field.filterable);
  }, [filters.categorySlug, categoriesData]);

  const updateConditions = (conditions: string[]) => {
    const updated = { ...filters, conditions };
    setFilters(updated);
    applyFilterParams(updated);
  };

  const clearSingleFilter = (key: Exclude<keyof FilterValues, 'specs' | 'conditions'>) => {
    const updated = { ...filters, [key]: key === 'sort' ? 'createdAt,DESC' : '' };
    if (key === 'minPrice' || key === 'maxPrice') {
      updated.minPrice = '';
      updated.maxPrice = '';
    }
    setFilters(updated);
    applyFilterParams(updated);
  };

  const resetAllFilters = () => {
    setFilters(EMPTY_FILTERS);
    setSearchParams(new URLSearchParams());
    scrollToTop();
  };

  // Số bộ lọc đang bật, hiện trên nút Bộ lọc.
  const activeFilterCount = [
    filters.search,
    filters.categorySlug,
    filters.conditions.length > 0,
    filters.minPrice || filters.maxPrice,
    filters.provinceCode,
  ].filter(Boolean).length + Object.values(filters.specs).filter((values) => values.length).length;

  const changePage = (nextPage: number) => {
    const next = new URLSearchParams(searchParams);
    if (nextPage > 0) next.set('page', String(nextPage));
    else next.delete('page');
    setSearchParams(next);
    scrollToTop();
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
    categoriesError: categoriesQuery.isError,
    listings,
    totalElements,
    totalPages,
    loading,
    error,
    retryListings: () => void listingsQuery.refetch(),
    filterOpen,
    setFilterOpen,
    page,
    availableCategories,
    updateSingleFilter,
    updatePriceRange,
    updateConditions,
    clearSingleFilter,
    resetAllFilters,
    activeFilterCount,
    facets: facetsQuery.data ?? null,
    updateSpecFilter,
    specFilterFields,
    changePage,
    selectedCategoryName,
  };
}
