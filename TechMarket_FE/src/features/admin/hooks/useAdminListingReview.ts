import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { ManagedListingDetail } from '@/features/listing/types';
import { adminApi } from '../services/adminApi';

export type AdminListingAction = 'approve' | 'reject' | 'hide';

export function useAdminListingReview(listingId: string) {
  const queryClient = useQueryClient();
  const [staleReview, setStaleReview] = useState(false);
  const detailQuery = useQuery({
    queryKey: ['admin', 'listing-detail', listingId],
    staleTime: 0,
    queryFn: async () => (await adminApi.getListing<ManagedListingDetail>(listingId)).data,
  });
  const mutation = useMutation({
    mutationFn: ({ action, reason, reviewId }: { action: AdminListingAction; reason: string; reviewId?: string | null }) => {
      if (action === 'hide') return adminApi.hideListing<ManagedListingDetail>(listingId, reason.trim());
      if (!reviewId) throw new Error('Yêu cầu duyệt đã thay đổi. Hãy tải lại tin.');
      return action === 'approve' ? adminApi.approveListing<ManagedListingDetail>(listingId, reviewId)
        : adminApi.rejectListing<ManagedListingDetail>(listingId, reviewId, reason.trim());
    },
    onSuccess: async () => {
      await Promise.all(['admin', 'listings', 'seller-dashboard-listings', 'seller-shop-products'].map((key) =>
        queryClient.invalidateQueries({ queryKey: [key] })));
    },
    onError: async (error) => {
      if ('status' in error && error.status === 409) {
        setStaleReview(true);
        await detailQuery.refetch();
      }
    },
  });
  return { detailQuery, mutation, staleReview, acknowledgeReview: () => { setStaleReview(false); mutation.reset(); } };
}
