import type { FilterValues } from '../types';

export const EMPTY_FILTERS: FilterValues = {
  search: '',
  categorySlug: '',
  itemCondition: '',
  minPrice: '',
  maxPrice: '',
  provinceCode: '',
  sort: 'createdAt,DESC',
};

export const PRICE_PRESETS = [
  { id: 'ALL', label: 'Tất cả giá', min: '', max: '' },
  { id: 'UNDER_1M', label: 'Dưới 1 triệu', min: '', max: '1000000' },
  { id: '1M_5M', label: '1 - 5 triệu', min: '1000000', max: '5000000' },
  { id: '5M_10M', label: '5 - 10 triệu', min: '5000000', max: '10000000' },
  { id: '10M_20M', label: '10 - 20 triệu', min: '10000000', max: '20000000' },
  { id: 'ABOVE_20M', label: 'Trên 20 triệu', min: '20000000', max: '' },
];

export const CONDITIONS = [
  { value: '', label: 'Tất cả tình trạng' },
  { value: 'NEW', label: 'Mới 100%' },
  { value: 'LIKE_NEW', label: 'Như mới (99%)' },
  { value: 'GOOD', label: 'Tốt (90-95%)' },
  { value: 'FAIR', label: 'Khá (Đã qua sử dụng)' },
];

export const CONDITION_LABELS: Record<string, string> = {
  NEW: 'Mới 100%',
  LIKE_NEW: 'Như mới (99%)',
  GOOD: 'Tốt (90-95%)',
  FAIR: 'Khá',
};

export const SORT_OPTIONS = [
  { value: 'createdAt,DESC', label: 'Mới đăng nhất' },
  { value: 'price,ASC', label: 'Giá: Thấp đến cao' },
  { value: 'price,DESC', label: 'Giá: Cao đến thấp' },
  { value: 'viewCount,DESC', label: 'Xem nhiều nhất' },
];

