import type { ListingCardItem } from './components/ListingCard';

export interface NearbyShop {
  id: string;
  shopName: string;
  avatarUrl?: string;
  address?: string;
  latitude: number;
  longitude: number;
  listings: ListingCardItem[];
}

export interface NearbySearch {
  latitude: number;
  longitude: number;
  radiusKm: number;
}

export interface CategorySpecField {
  key: string;
  label: string;
  type: 'text' | 'number' | 'select' | 'boolean';
  options?: string[];
  placeholder?: string;
  filterable?: boolean;
  unit?: string;
  filterOptions?: string[];
}

export interface CategoryOption {
  id: number;
  name: string;
  slug: string;
  parentId?: number | null;
  iconUrl?: string;
  imageUrl?: string | null;
  sortOrder?: number;
  specTemplate?: { fields?: CategorySpecField[] };
  children?: CategoryOption[];
}

export function flattenCategories(categories: CategoryOption[]): CategoryOption[] {
  return categories.flatMap((category) =>
    category.children?.length
      ? flattenCategories(category.children)
      : [category],
  );
}

export function findCategoryBySlug(
  categories: CategoryOption[],
  slug: string,
): CategoryOption | undefined {
  for (const category of categories) {
    if (category.slug === slug) return category;
    const match = category.children?.length
      ? findCategoryBySlug(category.children, slug)
      : undefined;
    if (match) return match;
  }
  return undefined;
}

// Trả đủ các cấp cha/con để breadcrumb không chỉ hiện danh mục lá.
export function findCategoryPath(categories: CategoryOption[], slug: string): CategoryOption[] {
  for (const category of categories) {
    if (category.slug === slug) return [category];
    const path = findCategoryPath(category.children ?? [], slug);
    if (path.length) return [category, ...path];
  }
  return [];
}

export type ListingSpecifications = Record<
  string,
  string | number | boolean | null | undefined
>;

export interface FilterValues {
  search: string;
  categorySlug: string;
  // Các tình trạng được chọn.
  conditions: string[];
  minPrice: string;
  maxPrice: string;
  provinceCode: string;
  listingScope: string;
  // Lọc theo thông số của danh mục đang chọn, key là mã trường.
  specs: Record<string, string[]>;
  sort: string;
}

export type ListingScope = 'PERSONAL' | 'SHOP';
export type ListingStatus = 'DRAFT' | 'MODERATION' | 'ACTIVE' | 'REJECTED' | 'HIDDEN' | 'ADMIN_HIDDEN' | 'SOLD' | 'ARCHIVED';

export interface ListingImage {
  id?: string;
  url: string;
  publicId?: string;
  isPrimary?: boolean;
  sortOrder?: number;
}

export interface ListingContent {
  categoryId?: number | null;
  title?: string | null;
  description?: string | null;
  itemCondition?: string | null;
  specifications?: Record<string, unknown> | null;
  city?: string | null;
  images?: ListingImage[] | null;
}

export interface ManagedListing {
  id: string;
  title: string | null;
  price: number | null;
  status: ListingStatus;
  listingScope: ListingScope;
  pendingStatus?: ListingStatus | null;
  quantity?: number;
  primaryImageUrl?: string;
  categoryName?: string;
  sellerName?: string;
  city?: string;
  createdAt?: string;
}

export interface ManagedListingDetail extends ListingContent {
  id: string;
  price: number | null;
  quantity: number;
  status: ListingStatus;
  listingScope: ListingScope;
  packageWeightGrams?: number | null;
  packageLengthCm?: number | null;
  packageWidthCm?: number | null;
  packageHeightCm?: number | null;
  category: { id: number; name: string; slug: string } | null;
  seller: { id: string; fullName?: string; phone?: string };
  pendingContent?: ListingContent | null;
  pendingStatus?: ListingStatus | null;
  reviewId?: string | null;
  reviewReason?: string | null;
  reviewedBy?: string | null;
  reviewedAt?: string | null;
  adminRestricted?: boolean;
}

export interface ListingPage<T = ManagedListing> {
  content: T[];
  page: number;
  totalElements: number;
  totalPages: number;
  last: boolean;
}

export type ListingAction = 'DRAFT_SAVED' | 'SUBMITTED' | 'PUBLISHED' | 'WITHDRAWN' | 'UPDATED' | 'APPROVED' | 'REJECTED' | 'HIDDEN' | 'RESTORED' | 'ADMIN_HIDDEN' | 'SOLD' | 'ARCHIVED' | 'AUTO_APPROVED' | 'AUTO_FLAGGED';

export interface ListingHistoryItem {
  id: string;
  actorId?: string;
  actorName?: string;
  action: ListingAction;
  status: ListingStatus;
  pendingStatus?: ListingStatus | null;
  reason?: string;
  content?: ListingContent;
  createdAt: string;
}

export interface PriceBucket {
  from: number;
  to: number;
  count: number;
}

export interface ListingFacets {
  price: { average: number | null; buckets: PriceBucket[] };
  conditionCounts: Partial<Record<string, number>>;
  // Số tin theo từng giá trị của mỗi thông số.
  specs: Record<string, { total: number; counts: Record<string, number> }>;
}
