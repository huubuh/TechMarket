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
import type { FilterValues } from '../types';

export function filtersFromParams(
  params: URLSearchParams,
  provinceOptions: ProvinceOption[] = [],
): FilterValues {
  return {
    search: params.get('search') ?? '',
    categorySlug: params.get('categorySlug') ?? params.get('category') ?? '',
    itemCondition: params.get('itemCondition') ?? '',
    minPrice: params.get('minPrice') ?? '',
    maxPrice: params.get('maxPrice') ?? '',
    provinceCode: getProvinceCodeFromLocation(params.get('city'), provinceOptions) ?? '',
    listingScope: params.get('listingScope') ?? '',
    sort: `${params.get('sortBy') ?? 'createdAt'},${params.get('sortDirection') ?? 'DESC'}`,
  };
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

// Danh sách số trang cần hiện, chỗ bị lược bỏ là null.
export function getPageItems(current: number, total: number): Array<number | null> {
  if (total <= 7) return Array.from({ length: total }, (_, index) => index);
  const pages = new Set([0, total - 1, current - 1, current, current + 1]);
  const sorted = [...pages].filter((page) => page >= 0 && page < total).sort((a, b) => a - b);
  return sorted.flatMap((page, index) => (index > 0 && page - sorted[index - 1] > 1 ? [null, page] : [page]));
}

// Hiện số tiền có dấu chấm ngăn cách hàng nghìn.
export function formatPriceInput(digits: string) {
  return digits ? Number(digits).toLocaleString('vi-VN') : '';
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

