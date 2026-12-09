export type OfferStatus = 'PENDING' | 'COUNTERED' | 'ACCEPTED' | 'REJECTED' | 'EXPIRED' | 'COMPLETED';
export type OfferActor = 'BUYER' | 'SELLER';

export interface Offer {
  id: string;
  price: number;
  status: OfferStatus;
  createdBy: OfferActor;
  expiresAt: string;
}

/** Đề nghị gắn trên thẻ trong chat. */
export interface ChatOffer {
  offerId: string;
  price: number;
  status: OfferStatus;
  createdBy: OfferActor;
  expiresAt: string;
}
