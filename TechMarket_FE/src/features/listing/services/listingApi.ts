import { apiRequest } from '@/services/axiosClient';
import type { NearbySearch, NearbyShop } from '../types';

type ActorScope = 'PERSONAL' | 'SHOP';

function getViewSessionId() {
  try {
    const key = 'techmarket_view_session_id';
    let sessionId = localStorage.getItem(key);
    if (!sessionId) {
      sessionId = crypto.randomUUID();
      localStorage.setItem(key, sessionId);
    }
    return sessionId;
  } catch {
    // Không lưu được mã phiên thì máy chủ nhận diện người xem theo IP.
    return undefined;
  }
}

export const listingApi = {
  getFacets: <T>(params: URLSearchParams) =>
    apiRequest<T>({
      url: '/listings/facets',
      params,
    }),
  getListings: <T>(params?: URLSearchParams, signal?: AbortSignal) =>
    apiRequest<T>({
      url: '/listings',
      params,
      signal,
    }),
  getMyListings: <T>(params?: URLSearchParams, actorScope?: ActorScope, signal?: AbortSignal) =>
    apiRequest<T>({ url: '/listings/mine', params, actorScope, signal }),
  getMyStatusCounts: <T>(listingScope: ActorScope) =>
    apiRequest<T>({ url: '/listings/mine/status-counts', params: { listingScope }, actorScope: listingScope }),
  getListing: <T>(listingId: string) =>
    apiRequest<T>({ url: `/listings/${listingId}` }),
  trackView: (listingId: string) =>
    apiRequest<void>({ url: `/listings/${listingId}/view`, method: 'POST', data: { sessionId: getViewSessionId() } }),
  getCategories: <T>() => apiRequest<T>({ url: '/categories' }),
  createListing: <T>(payload: unknown, actorScope?: ActorScope) =>
    apiRequest<T>({ url: '/listings', method: 'POST', data: payload, actorScope }),
  updateListing: <T>(listingId: string, payload: unknown, actorScope?: ActorScope) =>
    apiRequest<T>({ url: `/listings/${listingId}`, method: 'PUT', data: payload, actorScope }),
  createDraft: <T>(payload: unknown, actorScope?: ActorScope) =>
    apiRequest<T>({ url: '/listings/drafts', method: 'POST', data: payload, actorScope }),
  saveDraft: <T>(listingId: string, payload: unknown, actorScope?: ActorScope) =>
    apiRequest<T>({ url: `/listings/${listingId}/draft`, method: 'PUT', data: payload, actorScope }),
  submitListing: <T>(listingId: string, actorScope?: ActorScope) =>
    apiRequest<T>({ url: `/listings/${listingId}/submit`, method: 'POST', actorScope }),
  withdrawListing: <T>(listingId: string, actorScope?: ActorScope) =>
    apiRequest<T>({ url: `/listings/${listingId}/withdraw`, method: 'POST', actorScope }),
  hideListing: <T>(listingId: string, actorScope?: ActorScope) =>
    apiRequest<T>({ url: `/listings/${listingId}/hide`, method: 'POST', actorScope }),
  restoreListing: <T>(listingId: string, actorScope?: ActorScope) =>
    apiRequest<T>({ url: `/listings/${listingId}/restore`, method: 'POST', actorScope }),
  markSold: <T>(listingId: string, actorScope?: ActorScope) =>
    apiRequest<T>({ url: `/listings/${listingId}/sold`, method: 'POST', actorScope }),
  archiveListing: (listingId: string, actorScope?: ActorScope) =>
    apiRequest<void>({ url: `/listings/${listingId}`, method: 'DELETE', actorScope }),
  reportListing: (payload: unknown) =>
    apiRequest<void>({ url: '/reports', method: 'POST', data: payload }),
  getNearbyShops: ({ latitude, longitude, radiusKm }: NearbySearch) =>
    apiRequest<NearbyShop[]>({
      url: '/geolocation/nearby-shops',
      params: { lat: latitude, lng: longitude, radiusKm },
    }),
  locateAddress: (addressId: string) =>
    apiRequest<{ latitude: number; longitude: number } | null>({ url: `/geolocation/addresses/${addressId}` }),
};
