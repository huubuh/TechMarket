import type { ListingCardItem } from '@/features/listing/components/ListingCard';

export type FavoriteListingStatus =
  | 'DRAFT' | 'ACTIVE' | 'SOLD' | 'MODERATION'
  | 'REJECTED' | 'HIDDEN' | 'ADMIN_HIDDEN' | 'ARCHIVED';

export interface FavoriteListing {
  listing: ListingCardItem & { status: FavoriteListingStatus };
  available: boolean;
  favoritedAt: string;
}

export interface FavoriteCounts {
  total: number;
  available: number;
}

export interface FavoritePage {
  content: FavoriteListing[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  last: boolean;
}
