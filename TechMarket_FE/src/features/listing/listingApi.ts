import { apiRequest } from '@/services/axiosClient';
import type { NearbySearch } from './types';

export const listingApi = {
  getListings: <T>(params?: URLSearchParams) =>
    apiRequest<T>({
      url: '/listings',
      params,
    }),
  getListing: <T>(listingId: string) =>
    apiRequest<T>({ url: `/listings/${listingId}` }),
  getCategories: <T>() => apiRequest<T>({ url: '/categories' }),
  createListing: <T>(payload: unknown) =>
    apiRequest<T>({ url: '/listings', method: 'POST', data: payload }),
  updateListing: <T>(listingId: string, payload: unknown) =>
    apiRequest<T>({ url: `/listings/${listingId}`, method: 'PUT', data: payload }),
  deleteListing: (listingId: string) =>
    apiRequest<void>({ url: `/listings/${listingId}`, method: 'DELETE' }),
  reportListing: (payload: unknown) =>
    apiRequest<void>({ url: '/reports', method: 'POST', data: payload }),
  getNearbyListings: <T>({ latitude, longitude, radiusKm }: NearbySearch) =>
    apiRequest<T>({
      url: '/geolocation/nearby',
      params: { lat: latitude, lng: longitude, radiusKm },
    }),
};
