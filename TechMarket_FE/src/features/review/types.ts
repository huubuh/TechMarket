export type ReviewTargetScope = 'PERSONAL' | 'SHOP';

export interface SellerRating {
  averageRating: number | null;
  totalReviews: number;
}

export interface ReviewPayload {
  orderId: number;
  rating: number;
  comment: string;
}
