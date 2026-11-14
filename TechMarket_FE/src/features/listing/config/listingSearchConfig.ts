import type { FilterValues } from '../types';

export const EMPTY_FILTERS: FilterValues = {
  search: '',
  categorySlug: '',
  conditions: [],
  minPrice: '',
  maxPrice: '',
  provinceCode: '',
  listingScope: '',
  specs: {},
  sort: 'createdAt,DESC',
};

export const SCOPE_TABS = [
  { value: '', label: 'Tất cả' },
  { value: 'PERSONAL', label: 'Cá nhân' },
  { value: 'SHOP', label: 'Cửa hàng' },
];

// Các tình trạng từ mới nhất tới cũ nhất.
export const CONDITION_OPTIONS = [
  { value: 'NEW', label: 'Mới' },
  { value: 'LIKE_NEW', label: 'Như mới' },
  { value: 'GOOD', label: 'Tốt' },
  { value: 'FAIR', label: 'Khá' },
];

export const SORT_OPTIONS = [
  { value: 'createdAt,DESC', label: 'Mới nhất' },
  { value: 'price,ASC', label: 'Giá thấp' },
  { value: 'price,DESC', label: 'Giá cao' },
];

