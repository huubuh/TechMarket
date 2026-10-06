import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useSearchParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Loader2, Package, Search } from 'lucide-react';

import { useAuthStore } from '@/features/auth/authStore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import Link from '@/components/ui/Link';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { listingApi } from '@/features/listing/services/listingApi';
import { LISTING_STATUS_LABELS } from '@/features/listing/config/listingStatusConfig';
import ListingManagementActions from '@/features/listing/components/ListingManagementActions';
import ListingStatusBadge from '@/features/listing/components/ListingStatusBadge';
import type { ListingPage, ListingStatus } from '@/features/listing/types';
import { sellerQueryKeys } from '@/features/seller/queryKeys';
import { useActiveIdentity } from '@/features/identity/useActiveIdentity';
import { useActiveIdentityStore } from "@/features/identity/activeIdentityStore";
import { useScopeResolution } from '@/features/identity/hooks/useScopeResolution';
import { useShopScopeAction } from '@/features/identity/hooks/useShopScopeAction';
import {
  SCOPE_ISSUE_MESSAGES,
} from '@/features/identity/scope';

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
  const selectedStatus = searchParams.get('status') ?? 'ALL';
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
    if (selectedStatus !== 'ALL') params.set('status', selectedStatus);
    return params;
  }, [page, scope, search, selectedStatus, sortBy, sortDirection]);

  const listingsQuery = useQuery({
    queryKey: [...sellerQueryKeys.dashboardListings(user?.id ?? 'anonymous', scope), filterParams.toString()],
    enabled: Boolean(user?.id) && scopeReady && !scopeIssue && (scope !== 'SHOP' || Boolean(identity.shop)),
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

  const submitSearch = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    updateFilter('search', searchDraft.trim());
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
          <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_210px_210px]">
            <form onSubmit={submitSearch} className="flex gap-2">
              <Input value={searchDraft} onChange={(event) => setSearchDraft(event.target.value)} placeholder="Tìm theo tên tin đăng" aria-label="Tìm theo tên tin đăng" />
              <Button type="submit" aria-label="Tìm kiếm"><Search className="h-4 w-4" /></Button>
            </form>
            <Select value={selectedStatus} onValueChange={(value) => updateFilter('status', value === 'ALL' ? '' : value)}>
              <SelectTrigger aria-label="Lọc trạng thái tin" className="mt-0 h-10 bg-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Tất cả trạng thái</SelectItem>
                {(Object.keys(LISTING_STATUS_LABELS) as ListingStatus[]).map((status) => (
                  <SelectItem key={status} value={status}>{LISTING_STATUS_LABELS[status]}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={`${sortBy}:${sortDirection}`} onValueChange={(value) => {
              const [nextSort, nextDirection] = value.split(':');
              const next = new URLSearchParams(searchParams);
              next.set('sortBy', nextSort);
              next.set('sortDirection', nextDirection);
              next.set('page', '0');
              setSearchParams(next);
            }}>
              <SelectTrigger aria-label="Sắp xếp tin đăng" className="mt-0 h-10 bg-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="createdAt:DESC">Mới đăng trước</SelectItem>
                <SelectItem value="createdAt:ASC">Cũ trước</SelectItem>
                <SelectItem value="price:ASC">Giá thấp trước</SelectItem>
                <SelectItem value="price:DESC">Giá cao trước</SelectItem>
              </SelectContent>
            </Select>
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
              <h2 className="flex items-center gap-2 text-lg font-semibold"><Package className="h-5 w-5 text-cyan-600" />{listingsQuery.data?.totalElements ?? 0} tin đăng</h2>
              {listings.length ? (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {listings.map((item) => (
                    <article key={item.id} className="rounded-[12px] border border-slate-200 p-3 transition hover:border-cyan-400">
                      <Link href={`/listings/${item.id}/edit`} className="flex gap-3">
                        {item.primaryImageUrl ? <img src={item.primaryImageUrl} alt="" className="h-20 w-20 shrink-0 rounded-lg object-cover" /> : <div className="h-20 w-20 shrink-0 rounded-lg bg-slate-100" />}
                        <div className="min-w-0 flex-1">
                          <p className="line-clamp-2 font-medium">{item.title || 'Tin nháp chưa có tiêu đề'}</p>
                          <p className="mt-1 text-sm font-semibold text-cyan-700">{item.price == null ? 'Chưa nhập giá' : `${new Intl.NumberFormat('vi-VN').format(item.price)} ₫`}</p>
                          <p className="mt-1 truncate text-xs text-slate-500">{item.categoryName ?? 'Chưa phân loại'}{item.city ? ` · ${item.city}` : ''}</p>
                          <div className="mt-2 flex flex-wrap gap-1"><ListingStatusBadge status={item.status} />{item.pendingStatus && <ListingStatusBadge status={item.pendingStatus} revision />}</div>
                        </div>
                      </Link>
                      <div className="mt-3 border-t border-slate-100 pt-3"><ListingManagementActions id={item.id} status={item.status} pendingStatus={item.pendingStatus} scope={item.listingScope ?? scope} /></div>
                    </article>
                  ))}
                </div>
              ) : <p className="py-10 text-center text-sm text-slate-500">Không tìm thấy tin đăng phù hợp.</p>}
              <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 text-sm text-slate-500">
                <span>Trang {(listingsQuery.data?.page ?? page) + 1} / {Math.max(listingsQuery.data?.totalPages ?? 0, 1)}</span>
                <div className="flex gap-2">
                  <Button type="button" variant="outline" size="sm" disabled={page <= 0} onClick={() => updateFilter('page', String(page - 1))}><ChevronLeft className="h-4 w-4" />Trước</Button>
                  <Button type="button" variant="outline" size="sm" disabled={listingsQuery.data?.last ?? true} onClick={() => updateFilter('page', String(page + 1))}>Sau<ChevronRight className="h-4 w-4" /></Button>
                </div>
              </footer>
            </>
          )}
        </section>
    </>
  );
}
