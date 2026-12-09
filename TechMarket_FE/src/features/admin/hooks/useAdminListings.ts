import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import type { FormEvent } from 'react';
import type { ListingPage } from '@/features/listing/types';
import { adminApi } from '../services/adminApi';
import { getErrorMessage } from '../utils/adminError';

export function useAdminListings() {
  const [searchParams, setSearchParams] = useSearchParams();
  const search = searchParams.get('search') ?? '';
  const status = searchParams.get('status') ?? 'MODERATION';
  const scope = searchParams.get('scope') ?? 'ALL';
  const page = Math.max(0, Number(searchParams.get('page')) || 0);
  const pageSize = 20;
  const requestParams = new URLSearchParams({ page: String(page), size: String(pageSize), sortBy: 'createdAt', sortDirection: 'DESC' });
  if (search) requestParams.set('search', search);
  if (status === 'ALL') requestParams.set('allStatuses', 'true');
  else requestParams.set('status', status);
  if (scope !== 'ALL') requestParams.set('listingScope', scope);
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
  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    updateFilter('search', String(new FormData(event.currentTarget).get('search') ?? '').trim());
  };
  const changePage = (nextPage: number) => {
    const next = new URLSearchParams(searchParams);
    if (nextPage > 1) next.set('page', String(nextPage - 1)); else next.delete('page');
    setSearchParams(next);
  };
  return {
    listings: query.data?.content ?? [], totalElements: query.data?.totalElements ?? 0,
    loading: query.isPending, error: query.isError ? getErrorMessage(query.error, 'Không thể tải danh sách tin đăng.') : null,
    retry: query.refetch, search, status, scope, page, pageSize, handleSearch, changePage, updateFilter,
  };
}
