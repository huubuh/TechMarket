import type { ListingCardItem } from '@/features/listing/components/ListingCard';

export type FavoriteListingStatus =
  | 'DRAFT' | 'ACTIVE' | 'SOLD' | 'EXPIRED' | 'MODERATION'
  | 'REJECTED' | 'HIDDEN' | 'ADMIN_HIDDEN' | 'ARCHIVED';

export interface FavoriteListing {
  listing: ListingCardItem & { status: FavoriteListingStatus };
  available: boolean;
  favoritedAt: string;
}

export interface FavoritePage {
  content: FavoriteListing[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  last: boolean;
}
