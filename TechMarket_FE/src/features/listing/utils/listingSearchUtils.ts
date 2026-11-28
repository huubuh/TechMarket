import {
  Cpu,
  Headphones,
  Keyboard,
  Laptop,
  Monitor,
  Mouse,
  Package,
  Server,
  Wifi,
} from 'lucide-react';
import { getProvinceCodeFromLocation, type ProvinceOption } from '@/features/address';
import { SPEC_HIGHLIGHTS } from '../config/listingSpecHighlights';
import type { CategorySpecField, FilterValues, ManagedListing } from '../types';

export const UNTITLED_LISTING_TITLE = 'Tin nháp chưa có tiêu đề';

export const toListingSuggestion = (listing: Pick<ManagedListing, 'id' | 'title' | 'primaryImageUrl'>) => ({
  id: listing.id,
  title: listing.title || UNTITLED_LISTING_TITLE,
  imageUrl: listing.primaryImageUrl,
});

export function filtersFromParams(
  params: URLSearchParams,
  provinceOptions: ProvinceOption[] = [],
): FilterValues {
  return {
    search: params.get('search') ?? '',
    categorySlug: params.get('categorySlug') ?? params.get('category') ?? '',
    conditions: params.get('conditions')?.split(',').filter(Boolean) ?? [],
    minPrice: params.get('minPrice') ?? '',
    maxPrice: params.get('maxPrice') ?? '',
    provinceCode: getProvinceCodeFromLocation(params.get('city'), provinceOptions) ?? '',
    listingScope: params.get('listingScope') ?? '',
    specs: specsFromParams(params),
    sort: `${params.get('sortBy') ?? 'createdAt'},${params.get('sortDirection') ?? 'DESC'}`,
  };
}

const SPEC_PARAM = /^specs\[(.+)\]$/;

// Đọc các thông số đang lọc từ đường dẫn.
export function specsFromParams(params: URLSearchParams) {
  const specs: Record<string, string[]> = {};
  params.forEach((value, key) => {
    const match = SPEC_PARAM.exec(key);
    const values = value.split(',').filter(Boolean);
    if (match && values.length) specs[match[1]] = values;
  });
  return specs;
}

// Chữ hiển thị cho một giá trị lọc thông số.
export function formatSpecOption(field: CategorySpecField, value: string) {
  if (field.type === 'boolean') return value === 'true' ? 'Có' : 'Không';
  return field.unit ? `${value}${field.unit}` : value;
}

// Tên ngắn của trường lọc.
export function getSpecFilterLabel(field: CategorySpecField) {
  return field.label.replace(/\s*\([^)]*\)\s*$/, '');
}

// Các giá trị chọn được của một trường lọc.
export function getSpecFilterOptions(field: CategorySpecField) {
  if (field.type === 'boolean') return ['true', 'false'];
  return field.filterOptions ?? field.options ?? [];
}

// Tên ngắn gọn cho chip, bỏ phần diễn giải sau dấu gạch.
export function getCategoryShortName(name: string) {
  return name.split(' - ')[0].trim();
}

export function getCategoryIcon(slug: string) {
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

// Ghép các thông số chính của tin thành một dòng ngắn.
export function getSpecSummary(categorySlug?: string, specifications?: Record<string, unknown>) {
  if (!categorySlug || !specifications) return '';
  return (SPEC_HIGHLIGHTS[categorySlug] ?? [])
    .map(({ key, unit }) => {
      const value = specifications[key];
      if (typeof value === 'number') return unit ? `${value}${unit}` : String(value);
      return typeof value === 'string' ? value.trim() : '';
    })
    .filter(Boolean)
    .join(' · ');
}

export function formatPriceShort(numStr: string) {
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

