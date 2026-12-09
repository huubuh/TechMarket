import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { ListingCardItem } from '../components/ListingCard';
import { findCategoryBySlug, flattenCategories, type FilterValues, type NearbyShop, type ListingFacets } from '../types';
import { useCategoryTree } from './useCategoryTree';

export type NearbyFilters = Omit<FilterValues, 'provinceCode' | 'listingScope' | 'sort'>;
export const EMPTY_NEARBY_FILTERS: NearbyFilters = {
  search: '', categorySlug: '', conditions: [], minPrice: '', maxPrice: '', specs: {},
};
const normalize = (value: string) => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLocaleLowerCase();
const specValues = (listing: ListingCardItem, key: string) => {
  const value = listing.specifications?.[key];
  return (Array.isArray(value) ? value : [value]).filter((item) => item != null).map((item) => String(item).trim().toLowerCase());
};

export function useNearbyListingFilters(nearby: NearbyShop[]) {
  const [localFilters, setFilters] = useState<NearbyFilters>(EMPTY_NEARBY_FILTERS);
  const [searchParams, setSearchParams] = useSearchParams();
  const search = searchParams.get('search') ?? '';
  const filters = useMemo(() => ({ ...localFilters, search }), [localFilters, search]);
  const categoryTree = useCategoryTree();
  const availableCategories = useMemo(() => flattenCategories(categoryTree.categories), [categoryTree.categories]);
  const category = findCategoryBySlug(categoryTree.categories, filters.categorySlug);
  const specFilterFields = useMemo(() => (category?.specTemplate?.fields ?? []).filter((field) => field.filterable), [category]);

  const result = useMemo(() => {
    const query = normalize(filters.search.trim());
    const slugs = category ? flattenCategories([category]).map((item) => item.slug) : [filters.categorySlug];
    const matches = (listing: ListingCardItem, shop: NearbyShop, omit?: string) => {
      if (query && !normalize(`${shop.shopName} ${listing.title}`).includes(query)) return false;
      if (filters.categorySlug && !slugs.includes(listing.categorySlug ?? '')) return false;
      if (omit !== 'price' && ((filters.minPrice && listing.price < Number(filters.minPrice)) || (filters.maxPrice && listing.price > Number(filters.maxPrice)))) return false;
      if (omit !== 'condition' && filters.conditions.length && !filters.conditions.includes(listing.itemCondition ?? '')) return false;
      return Object.entries(filters.specs).every(([key, values]) => omit === `spec:${key}` || !values.length || values.some((value) => specValues(listing, key).includes(value.trim().toLowerCase())));
    };
    const rows = nearby.flatMap((shop) => shop.listings.map((listing) => ({ listing, shop })));
    const shops = nearby.flatMap((shop) => {
      const listings = shop.listings.filter((listing) => matches(listing, shop));
      return listings.length ? [{ ...shop, listings }] : [];
    });
    const prices = rows.filter(({ listing, shop }) => matches(listing, shop, 'price')).map(({ listing }) => listing.price);
    const width = Math.max(1, Math.ceil(Math.max(...prices, 1) / 12));
    const buckets = prices.length ? Array.from({ length: 12 }, (_, index) => ({ from: index * width, to: (index + 1) * width, count: 0 })) : [];
    prices.forEach((price) => { buckets[Math.min(11, Math.floor(price / width))].count++; });
    const conditionCounts: Record<string, number> = {};
    rows.filter(({ listing, shop }) => matches(listing, shop, 'condition')).forEach(({ listing }) => {
      if (listing.itemCondition) conditionCounts[listing.itemCondition] = (conditionCounts[listing.itemCondition] ?? 0) + 1;
    });
    const specs: ListingFacets['specs'] = {};
    specFilterFields.forEach((field) => {
      const candidates = rows.filter(({ listing, shop }) => matches(listing, shop, `spec:${field.key}`));
      const counts: Record<string, number> = {};
      candidates.forEach(({ listing }) => specValues(listing, field.key).forEach((value) => { counts[value] = (counts[value] ?? 0) + 1; }));
      specs[field.key] = { total: candidates.length, counts };
    });
    return {
      shops,
      facets: { price: { buckets, average: prices.length ? prices.reduce((sum, price) => sum + price, 0) / prices.length : null }, conditionCounts, specs },
    };
  }, [nearby, filters, category, specFilterFields]);

  const updateFilters = (patch: Partial<NearbyFilters>) => {
    if (patch.search !== undefined) {
      const next = new URLSearchParams(searchParams);
      if (patch.search.trim()) next.set('search', patch.search.trim());
      else next.delete('search');
      setSearchParams(next);
    }
    setFilters((current) => ({
      ...current, ...patch, specs: patch.categorySlug !== undefined ? {} : patch.specs ?? current.specs,
    }));
  };

  const hasFilters = Boolean(filters.search || filters.categorySlug || filters.conditions.length || filters.minPrice || filters.maxPrice || Object.keys(filters.specs).length);
  return { ...result, filters, hasFilters, updateFilters, availableCategories, specFilterFields, categoriesError: categoryTree.isError };
}
