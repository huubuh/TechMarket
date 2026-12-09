import { Pagination } from '@/components/ui/pagination';
import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { Eye, Loader2, Search } from 'lucide-react';

import { useAuthStore } from '@/features/auth/authStore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import Link from '@/components/ui/Link';
import SearchAutocomplete from '@/components/ui/SearchAutocomplete';
import { SortMenu } from '@/components/ui/sort-menu';
import { listingApi } from '@/features/listing/services/listingApi';
import { LISTING_STATUS_LABELS } from '@/features/listing/config/listingStatusConfig';
import ListingManagementActions from '@/features/listing/components/ListingManagementActions';
import ListingStatusBadge from '@/features/listing/components/ListingStatusBadge';
import type { ListingPage, ListingStatus, ListingStatusCounts, ManagedListing } from '@/features/listing/types';
import { listingQueryKeys } from '@/features/listing/queryKeys';
import { toListingSuggestion, UNTITLED_LISTING_TITLE } from '@/features/listing/utils/listingSearchUtils';
import { useActiveIdentity } from '@/features/identity/useActiveIdentity';
import { useActiveIdentityStore } from "@/features/identity/activeIdentityStore";
import { useScopeResolution } from '@/features/identity/hooks/useScopeResolution';
import { useShopScopeAction } from '@/features/identity/hooks/useShopScopeAction';
import {
  SCOPE_ISSUE_MESSAGES,
} from '@/features/identity/scope';
import { formatPrice } from '@/lib/format';

// Tab trạng thái, tab rỗng là tất cả tin.
const STATUS_TABS: { label: string; statuses: ListingStatus[] }[] = [
  { label: 'Tất cả', statuses: [] },
  { label: LISTING_STATUS_LABELS.ACTIVE, statuses: ['ACTIVE'] },
  { label: LISTING_STATUS_LABELS.MODERATION, statuses: ['MODERATION'] },
  { label: LISTING_STATUS_LABELS.DRAFT, statuses: ['DRAFT'] },
  { label: LISTING_STATUS_LABELS.REJECTED, statuses: ['REJECTED'] },
  { label: 'Đã ẩn', statuses: ['HIDDEN', 'ADMIN_HIDDEN'] },
  { label: LISTING_STATUS_LABELS.SOLD, statuses: ['SOLD'] },
];

const formatDate = (value: string) => new Date(value).toLocaleDateString('vi-VN', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
});

// Mức số lượng được xem là sắp hết hàng.
const LOW_STOCK = 2;

// Một dòng tin trong danh sách quản lý.
function ManagedListingRow({ item, scope }: { item: ManagedListing; scope: 'PERSONAL' | 'SHOP' }) {
  const editHref = `/listings/${item.id}/edit`;
  const meta = [
    item.categoryName || 'Chưa phân loại',
    item.createdAt ? formatDate(item.createdAt) : null,
  ].filter(Boolean).join(' · ');

  return (
    <li className="flex gap-4 py-4">
      <Link href={editHref} className="shrink-0">
        {item.primaryImageUrl
          ? <img src={item.primaryImageUrl} alt="" className="h-20 w-20 rounded-[12px] object-cover" />
          : <div className="h-20 w-20 rounded-[12px] bg-slate-100" />}
      </Link>

      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-4">
          <Link href={editHref} className="line-clamp-1 font-medium text-slate-900 hover:underline">
            {item.title || UNTITLED_LISTING_TITLE}
          </Link>
          <p className="shrink-0 font-semibold text-slate-900">
            {item.price == null ? <span className="font-normal text-slate-400">Chưa nhập giá</span> : formatPrice(item.price)}
          </p>
        </div>
        <p className="mt-1 truncate text-xs leading-4 text-slate-500">{meta}</p>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <ListingStatusBadge status={item.status} />
          {item.pendingStatus && <ListingStatusBadge status={item.pendingStatus} revision />}
          {(item.listingScope ?? scope) === 'SHOP' && item.quantity != null && (
            <span className={item.quantity <= LOW_STOCK
              ? 'rounded-full bg-status-warning-soft px-2 py-0.5 text-xs font-medium text-status-warning-strong'
              : 'text-xs text-slate-500'}>
              Còn bán: {item.quantity.toLocaleString('vi-VN')}{item.quantity <= LOW_STOCK ? ' · sắp hết' : ''}
            </span>
          )}
          {(item.status === 'ACTIVE' || (item.viewCount ?? 0) > 0) && (
            <span className="inline-flex items-center gap-1 text-xs text-slate-500">
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              {(item.viewCount ?? 0).toLocaleString('vi-VN')} lượt xem
            </span>
          )}
        </div>
        <div className="mt-3 flex flex-wrap items-start gap-2">
          {item.status !== 'ARCHIVED' && (
            <Button asChild variant="outline" size="sm"><Link href={editHref}>Sửa tin</Link></Button>
          )}
          <ListingManagementActions id={item.id} status={item.status} pendingStatus={item.pendingStatus} scope={item.listingScope ?? scope} />
        </div>
      </div>
    </li>
  );
}

const SORT_OPTIONS = [
  { value: 'createdAt:DESC', label: 'Mới nhất' },
  { value: 'createdAt:ASC', label: 'Cũ nhất' },
  { value: 'price:ASC', label: 'Giá: Thấp đến cao' },
  { value: 'price:DESC', label: 'Giá: Cao đến thấp' },
];

const RESULT_MESSAGES: Record<string, string> = {
  draft: 'Đã lưu bản nháp. Bạn có thể tiếp tục hoàn thiện và gửi đăng.',
  submitted: 'Đã gửi duyệt. Tin sẽ hiển thị sau khi admin duyệt.',
  published: 'Tin đã được đăng và hiển thị.',
  updated: 'Đã lưu thay đổi.',
  revision: 'Đã gửi bản sửa để duyệt. Bản đã duyệt được giữ nguyên.',
};

export default function MyListingsPage() {
  const user = useAuthStore((state) => state.user);
  const identity = useActiveIdentity();
  const activeScope = useActiveIdentityStore((state) => state.scope);
  const setScope = useActiveIdentityStore((state) => state.setScope);
  const [searchParams, setSearchParams] = useSearchParams();
  const [searchDraft, setSearchDraft] = useState(searchParams.get('search') ?? '');
  const activateShop = useShopScopeAction({
    ensureShop: identity.ensureShop,
    setScope,
  });

  const requestedScope = searchParams.get('scope');
  const scope = requestedScope === 'SHOP'
    ? 'SHOP'
    : requestedScope === 'PERSONAL' ? 'PERSONAL' : activeScope;
  const page = Math.max(0, Number(searchParams.get('page') ?? 0) || 0);
  const search = searchParams.get('search')?.trim() ?? '';
  const selectedStatuses = searchParams.get('statuses')?.split(',').filter(Boolean) ?? [];
  const statusesParam = selectedStatuses.join(',');
  const sortBy = searchParams.get('sortBy') ?? 'createdAt';
  const sortDirection = searchParams.get('sortDirection') ?? 'DESC';

  useEffect(() => setSearchDraft(search), [search]);

  const {
    scopeReady,
    scopeIssue,
    setScopeIssue,
  } = useScopeResolution({
    ownerId: user?.id,
    requestedScope,
    currentScope: scope,
    ensureShop: identity.ensureShop,
    setScope,
    setSearchParams,
  });

  useEffect(() => {
    if (scope === 'SHOP' && identity.shopQuery.isError) {
      setScopeIssue('SHOP_UNAVAILABLE');
    }
  }, [identity.shopQuery.isError, scope, setScopeIssue]);

  const filterParams = useMemo(() => {
    const params = new URLSearchParams({
      listingScope: scope,
      page: String(page),
      size: '12',
      sortBy,
      sortDirection,
    });
    if (search) params.set('search', search);
    if (statusesParam) params.set('statuses', statusesParam);
    return params;
  }, [page, scope, search, statusesParam, sortBy, sortDirection]);

  const queryEnabled = Boolean(user?.id) && scopeReady && !scopeIssue && (scope !== 'SHOP' || Boolean(identity.shop));

  const countsQuery = useQuery({
    queryKey: [...listingQueryKeys.mine(user?.id ?? 'anonymous', scope), 'status-counts'],
    enabled: queryEnabled,
    queryFn: async () => (await listingApi.getMyStatusCounts<ListingStatusCounts>(scope)).data,
  });

  const countOf = (statuses: ListingStatus[]) => {
    const data = countsQuery.data;
    if (!data) return undefined;
    return statuses.length ? statuses.reduce((sum, status) => sum + (data.counts[status] ?? 0), 0) : data.total;
  };

  const listingsQuery = useQuery({
    queryKey: [...listingQueryKeys.mine(user?.id ?? 'anonymous', scope), filterParams.toString()],
    enabled: queryEnabled,
    queryFn: async () => {
      const response = await listingApi.getMyListings<ListingPage>(filterParams, scope);
      if (!response.data) throw new Error('Không tải được danh sách tin.');
      return response.data;
    },
  });

  const updateFilter = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.set('page', '0');
    setSearchParams(next);
  };

  const suggestionFilters = new URLSearchParams({ listingScope: scope, sortBy, sortDirection });
  if (statusesParam) suggestionFilters.set('statuses', statusesParam);

  const loadSuggestions = async (term: string, signal: AbortSignal, limit: number) => {
    const params = new URLSearchParams(suggestionFilters);
    params.set('search', term);
    params.set('page', '0');
    params.set('size', String(limit));
    const response = await listingApi.getMyListings<ListingPage>(params, scope, signal);
    return (response.data?.content ?? []).map((listing) => ({
      ...toListingSuggestion(listing),
      href: `/listings/${listing.id}/edit`,
    }));
  };

  const retryShop = async () => {
    const result = await activateShop();
    if (result.status === 'stale') return;
    if (result.status === 'issue') {
      setScopeIssue(result.issue);
      return;
    }
    setScopeIssue(null);
    const next = new URLSearchParams(searchParams);
    next.delete('scope');
    next.set('page', '0');
    setSearchParams(next, { replace: true });
  };

  const listings = listingsQuery.data?.content ?? [];
  const isShop = scope === 'SHOP';
  const title = isShop ? 'Quản lý tin cửa hàng' : 'Quản lý tin';

  return (
    <>
        <h1 className="sr-only">{title}</h1>

        {RESULT_MESSAGES[searchParams.get('result') ?? ''] && <p role="status" className="rounded-xl bg-status-success-soft p-4 text-sm text-status-success-strong">{RESULT_MESSAGES[searchParams.get('result') ?? '']}</p>}
        {searchParams.get('listingId') && <p className="text-sm text-slate-600">Tin vừa cập nhật hoặc có thông báo: <Link href={`/listings/${encodeURIComponent(searchParams.get('listingId')!)}/edit`} className="font-medium text-cyan-700 underline">Xem chi tiết và kết quả duyệt</Link></p>}

        {scopeIssue && (
          <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-status-warning-border bg-status-warning-soft p-4 text-sm text-status-warning-strong">
            <span>{SCOPE_ISSUE_MESSAGES[scopeIssue]}</span>
            <div className="flex gap-2">
              {scopeIssue === 'SHOP_MISSING' && <Button asChild size="sm"><Link href="/seller/register">Đăng ký cửa hàng</Link></Button>}
              <Button type="button" size="sm" variant="outline" onClick={() => void retryShop()}>Thử lại</Button>
            </div>
          </div>
        )}

        <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <nav aria-label="Lọc theo trạng thái" className="-mx-5 -mt-5 overflow-x-auto rounded-t-2xl border-b border-slate-200 px-2">
            <div role="tablist" className="flex min-w-max">
              {STATUS_TABS.map((tab) => {
                const value = tab.statuses.join(',');
                const active = statusesParam === value;
                const count = countOf(tab.statuses);
                return (
                  <button
                    key={tab.label}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => updateFilter('statuses', value)}
                    className={`whitespace-nowrap border-b-2 px-4 py-3.5 text-sm transition-colors ${active ? 'border-cyan-600 font-semibold text-cyan-700' : 'border-transparent text-slate-600 hover:text-slate-900'}`}
                  >
                    {tab.label}
                    {count ? <span className={`ml-1 ${active ? 'text-cyan-700' : 'text-slate-400'}`}>({count})</span> : null}
                  </button>
                );
              })}
            </div>
          </nav>

          <div className="flex items-center justify-between gap-3">
            <SearchAutocomplete
              id="managed-listing-search"
              label="Tìm theo tên tin đăng"
              className="flex min-w-0 max-w-md flex-1 gap-2"
              value={searchDraft}
              onChange={setSearchDraft}
              onSearch={(term) => updateFilter('search', term)}
              enabled={queryEnabled}
              queryKey={[...listingQueryKeys.mine(user?.id ?? 'anonymous', scope), suggestionFilters.toString()]}
              loadSuggestions={loadSuggestions}
              noResultsMessage="Không tìm thấy tin phù hợp."
              renderInput={(props) => <Input {...props} className="pr-10" placeholder="Tìm theo tên tin đăng" />}
              submitButton={<Button type="submit" aria-label="Tìm kiếm"><Search aria-hidden="true" className="size-4" /></Button>}
            />
            <SortMenu
              options={SORT_OPTIONS}
              value={`${sortBy}:${sortDirection}`}
              onChange={(value) => {
                const [nextSort, nextDirection] = value.split(':');
                const next = new URLSearchParams(searchParams);
                next.set('sortBy', nextSort);
                next.set('sortDirection', nextDirection);
                next.set('page', '0');
                setSearchParams(next);
              }}
            />
          </div>

          {scopeIssue ? (
            <p className="py-8 text-center text-sm text-slate-500">Không thể tải danh sách tin trong phạm vi cửa hàng.</p>
          ) : listingsQuery.isPending || !scopeReady ? (
            <div className="flex justify-center py-16"><Loader2 className="h-6 w-6 animate-spin text-cyan-700" /></div>
          ) : listingsQuery.isError ? (
            <div role="alert" className="rounded-xl bg-status-danger-soft p-4 text-sm text-status-danger-strong">
              {listingsQuery.error instanceof Error ? listingsQuery.error.message : 'Không tải được danh sách tin.'}
            </div>
          ) : (
            <>
              {listings.length ? (
                <ul className="-mt-2 divide-y divide-slate-100">
                  {listings.map((item) => <ManagedListingRow key={item.id} item={item} scope={scope} />)}
                </ul>
              ) : <p className="py-10 text-center text-sm text-slate-500">Không tìm thấy tin đăng phù hợp.</p>}
              <Pagination page={page} totalPages={listingsQuery.data?.totalPages ?? 0}
                onPageChange={(nextPage) => updateFilter('page', String(nextPage))}
                disabled={listingsQuery.isFetching} className="border-t border-slate-100 pt-4" />
            </>
          )}
        </section>
    </>
  );
}
