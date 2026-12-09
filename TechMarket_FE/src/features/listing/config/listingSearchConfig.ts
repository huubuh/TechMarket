import type { FilterValues } from '../types';

export const EMPTY_FILTERS: FilterValues = {
  search: '',
  categorySlug: '',
  itemCondition: '',
  minPrice: '',
  maxPrice: '',
  provinceCode: '',
  listingScope: '',
  sort: 'createdAt,DESC',
};

export const SCOPE_TABS = [
  { value: '', label: 'Tất cả' },
  { value: 'PERSONAL', label: 'Cá nhân' },
  { value: 'SHOP', label: 'Cửa hàng' },
];

export const PRICE_PRESETS = [
  { id: 'ALL', label: 'Tất cả giá', min: '', max: '' },
  { id: 'UNDER_1M', label: 'Dưới 1 triệu', min: '', max: '1000000' },
  { id: '1M_5M', label: '1 - 5 triệu', min: '1000000', max: '5000000' },
  { id: '5M_10M', label: '5 - 10 triệu', min: '5000000', max: '10000000' },
  { id: '10M_20M', label: '10 - 20 triệu', min: '10000000', max: '20000000' },
  { id: 'ABOVE_20M', label: 'Trên 20 triệu', min: '20000000', max: '' },
];

export const CONDITIONS = [
  { value: '', label: 'Tất cả tình trạng', description: '' },
  { value: 'NEW', label: 'Mới 100%', description: 'Chưa qua sử dụng, còn nguyên hộp.' },
  { value: 'LIKE_NEW', label: 'Như mới (99%)', description: 'Dùng rất ít, không trầy xước, đủ phụ kiện.' },
  { value: 'GOOD', label: 'Tốt (90-95%)', description: 'Có vết dùng nhẹ, hoạt động bình thường.' },
  { value: 'FAIR', label: 'Khá (Đã qua sử dụng)', description: 'Trầy xước rõ hoặc thiếu phụ kiện, vẫn dùng tốt.' },
];

export const CONDITION_LABELS: Record<string, string> = {
  NEW: 'Mới 100%',
  LIKE_NEW: 'Như mới (99%)',
  GOOD: 'Tốt (90-95%)',
  FAIR: 'Khá',
};

export const SORT_OPTIONS = [
  { value: 'createdAt,DESC', label: 'Mới nhất' },
  { value: 'price,ASC', label: 'Giá thấp' },
  { value: 'price,DESC', label: 'Giá cao' },
  { value: 'viewCount,DESC', label: 'Xem nhiều' },
];

