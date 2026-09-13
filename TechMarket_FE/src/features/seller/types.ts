export interface SellerRequestPayload {
  shopName: string;
  identityNumber: string;
  businessAddress: string;
  description: string;
}

export interface ReviewPayload {
  sellerId: string;
  rating: number;
  comment: string;
}
