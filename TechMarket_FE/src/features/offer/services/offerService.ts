import { apiRequest } from '@/services/axiosClient';
import type { Offer } from '../types';

export const offerService = {
  create: (listingId: string, price: number) =>
    apiRequest<Offer>({ url: '/offers', method: 'POST', data: { listingId, price } }),
  getCurrent: (listingId: string) =>
    apiRequest<Offer | null>({ url: '/offers/current', params: { listingId } }),
  accept: (offerId: string) =>
    apiRequest<Offer>({ url: `/offers/${offerId}/accept`, method: 'POST' }),
  reject: (offerId: string) =>
    apiRequest<Offer>({ url: `/offers/${offerId}/reject`, method: 'POST' }),
  counter: (offerId: string, price: number) =>
    apiRequest<Offer>({ url: `/offers/${offerId}/counter`, method: 'POST', data: { price } }),
};
