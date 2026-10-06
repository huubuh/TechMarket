import { useMutation, useQueryClient } from '@tanstack/react-query';
import { listingApi } from '../services/listingApi';
import type { ListingScope, ManagedListingDetail } from '../types';
import type { ApiResponse } from '@/services/axiosClient';

export type OwnerListingAction = 'submit' | 'withdraw' | 'discard' | 'hide' | 'restore' | 'sold' | 'archive';

export function useListingActions(listingId: string, scope: ListingScope) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (action: OwnerListingAction): Promise<ApiResponse<ManagedListingDetail | void>> => {
      switch (action) {
        case 'submit': return listingApi.submitListing<ManagedListingDetail>(listingId, scope);
        case 'withdraw': return listingApi.withdrawListing<ManagedListingDetail>(listingId, scope);
        case 'discard': return listingApi.discardRevision<ManagedListingDetail>(listingId, scope);
        case 'hide': return listingApi.hideListing<ManagedListingDetail>(listingId, scope);
        case 'restore': return listingApi.restoreListing<ManagedListingDetail>(listingId, scope);
        case 'sold': return listingApi.markSold<ManagedListingDetail>(listingId, scope);
        case 'archive': return listingApi.archiveListing(listingId, scope);
      }
    },
    onSuccess: async () => {
      await Promise.all(['listings', 'seller-dashboard-listings', 'seller-shop-products', 'admin'].map((key) =>
        queryClient.invalidateQueries({ queryKey: [key] })));
    },
  });
}
