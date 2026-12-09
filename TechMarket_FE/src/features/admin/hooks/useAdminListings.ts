import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { LISTING_STATUS_LABELS } from '@/features/listing/config/listingStatusConfig';
import type { ListingPage } from '@/features/listing/types';
import { toListingSuggestion } from '@/features/listing/utils/listingSearchUtils';
import { adminApi } from '../services/adminApi';
import { getErrorMessage } from '../utils/adminError';

export function useAdminListings() {
  const [searchParams, setSearchParams] = useSearchParams();
  const search = searchParams.get('search') ?? '';
  const status = searchParams.get('status') ?? 'MODERATION';
  const scope = searchParams.get('scope') ?? 'ALL';
  const page = Math.max(0, Number(searchParams.get('page')) || 0);
  const pageSize = 20;
  const getRequestParams = (term: string, pageIndex: number, size: number) => {
    const params = new URLSearchParams({ page: String(pageIndex), size: String(size), sortBy: 'createdAt', sortDirection: 'DESC' });
    if (term) params.set('search', term);
    if (status === 'ALL') params.set('allStatuses', 'true');
    else params.set('status', status);
    if (scope !== 'ALL') params.set('listingScope', scope);
    return params;
  };
  const requestParams = getRequestParams(search, page, pageSize);
  const query = useQuery({
    queryKey: ['admin', 'listings', requestParams.toString()],
    queryFn: async () => (await adminApi.getListings<ListingPage>(requestParams)).data,
  });
  const updateFilter = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value); else next.delete(key);
    next.delete('page');
    setSearchParams(next);
  };
  const loadSuggestions = async (term: string, signal: AbortSignal, limit: number) => {
    const params = getRequestParams(term, 0, limit);
    const response = await adminApi.getListings<ListingPage>(params, signal);
    return (response.data?.content ?? []).map((listing) => ({
      ...toListingSuggestion(listing),
      subtitle: listing.pendingStatus
        ? `Bản sửa: ${LISTING_STATUS_LABELS[listing.pendingStatus]}`
        : LISTING_STATUS_LABELS[listing.status],
    }));
  };
  const changePage = (nextPage: number) => {
    const next = new URLSearchParams(searchParams);
    if (nextPage > 1) next.set('page', String(nextPage - 1)); else next.delete('page');
    setSearchParams(next);
  };
  return {
    listings: query.data?.content ?? [], totalElements: query.data?.totalElements ?? 0,
    loading: query.isPending, error: query.isError ? getErrorMessage(query.error, 'Không thể tải danh sách tin đăng.') : null,
    retry: query.refetch, search, status, scope, page, pageSize, changePage, updateFilter,
    loadSuggestions, suggestionQueryKey: ['admin', 'listings', status, scope],
  };
}
