import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AlertCircle, ChevronLeft, ChevronRight, Loader2, RefreshCw, Search, ShoppingBag, X } from 'lucide-react';

import { useAuthStore } from '@/features/auth/authStore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useActiveIdentity } from '@/features/identity/useActiveIdentity';
import { useActiveIdentityStore } from "@/features/identity/activeIdentityStore";
import { useScopeResolution } from '@/features/identity/hooks/useScopeResolution';
import { useShopScopeAction } from '@/features/identity/hooks/useShopScopeAction';
import { SCOPE_ISSUE_MESSAGES } from '@/features/identity/scope';
import Link from '@/components/ui/Link';
import CancelOrderDialog from '@/features/order/components/CancelOrderDialog';
import MeetupDialog from '@/features/order/components/MeetupDialog';
import OrderCard from '@/features/order/components/OrderCard';
import OrderCardSkeleton from '@/features/order/components/OrderCardSkeleton';
import OrderDetailsModal from '@/features/order/components/OrderDetailsModal';
import SellerIncomeSummary from '@/features/order/components/SellerIncomeSummary';
import { useOrderManagement } from '@/features/order/hooks/useOrderManagement';
import {
  ORDER_PAGE_SIZE,
  ORDER_STATUS_LABELS,
  ORDER_STATUS_TABS,
  SHIPPING_METHOD_LABELS,
} from '@/features/order/config/orderStatus';
import type { OrderMode, OrderScope } from '@/features/order/services/orderApi';

export default function OrdersPage({ mode }: { mode: OrderMode }) {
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
  const page = Math.max(0, Number(searchParams.get('page') ?? 0) || 0);
  const status = searchParams.get('status') ?? '';
  const shippingMethod = searchParams.get('shippingMethod') ?? '';
  const search = searchParams.get('search')?.trim() ?? '';
  const selectedOrderId = searchParams.get('orderId');
  const scope: OrderScope = mode === 'bought'
    ? 'PERSONAL'
    : requestedScope === 'SHOP' ? 'SHOP'
      : requestedScope === 'PERSONAL' ? 'PERSONAL' : activeScope;

  useEffect(() => setSearchDraft(search), [search]);

  const {
    scopeReady,
    scopeIssue,
    setScopeIssue,
  } = useScopeResolution({
    ownerId: user?.id,
    requestedScope,
    currentScope: scope,
    forcePersonal: mode === 'bought',
    allowSuspendedShop: mode === 'sold',
    ensureShop: identity.ensureShop,
    setScope,
    setSearchParams,
  });

  useEffect(() => {
    if (mode === 'sold' && scope === 'SHOP' && identity.shopQuery.isError) {
      setScopeIssue('SHOP_UNAVAILABLE');
    }
  }, [identity.shopQuery.isError, mode, scope, setScopeIssue]);

  const {
    ordersQuery,
    countsQuery,
    detailQuery,
    pendingOrderIds,
    mutationError,
    updateOrder,
    prefetchDetail,
    cancelTarget,
    closeCancel,
    submitCancel,
    meetupTarget,
    closeMeetup,
    submitMeetup,
  } = useOrderManagement({
    mode,
    scope,
    scopeReady,
    scopeIssue,
    shopAvailable: Boolean(identity.shop),
    selectedOrderId,
    page,
    search,
    status,
    shippingMethod,
  });

  const rows = ordersQuery.data?.content ?? [];
  const statusCounts = countsQuery.data;
  const countOf = (statuses: readonly string[]) => (statusCounts
    ? (statuses.length ? statuses : Object.keys(statusCounts))
      .reduce((sum, value) => sum + (statusCounts[value as keyof typeof statusCounts] ?? 0), 0)
    : undefined);
  const heading = mode === 'bought' ? 'Đơn mua' : scope === 'SHOP' ? 'Đơn bán cửa hàng' : 'Đơn bán cá nhân';
  const loadingScope = mode === 'sold' && requestedScope === 'SHOP' && !scopeReady;
  const filtered = Boolean(status || shippingMethod || search);
  const totalElements = ordersQuery.data?.totalElements ?? rows.length;
  const firstIndex = (ordersQuery.data?.number ?? page) * ORDER_PAGE_SIZE + 1;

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

  const clearSearch = () => {
    setSearchDraft('');
    updateFilter('search', '');
  };

  const clearFilters = () => {
    const next = new URLSearchParams(searchParams);
    ['status', 'shippingMethod', 'search'].forEach((key) => next.delete(key));
    next.set('page', '0');
    setSearchDraft('');
    setSearchParams(next);
  };

  const closeDetails = () => {
    const next = new URLSearchParams(searchParams);
    next.delete('orderId');
    setSearchParams(next, { replace: true });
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

  const openDetails = (orderId: number) => {
    const next = new URLSearchParams(searchParams);
    next.set('orderId', String(orderId));
    setSearchParams(next, { replace: true });
  };

  return (
    <>
        <h1 className="sr-only">{heading}</h1>

        {scopeIssue && (
          <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-status-warning-border bg-status-warning-soft p-4 text-sm text-status-warning-strong">
            <span>{SCOPE_ISSUE_MESSAGES[scopeIssue]}</span>
            <div className="flex gap-2">
              {mode === 'sold' && <Button size="sm" variant="outline" onClick={() => void retryShop()}>Thử lại</Button>}
            </div>
          </div>
        )}

        {mode === 'sold' && scope === 'SHOP' && identity.shop?.status === 'SUSPENDED' && (
          <p role="status" className="rounded-xl border border-status-warning-border bg-status-warning-soft p-4 text-sm text-status-warning-strong">
            Cửa hàng đang bị đình chỉ. Bạn vẫn có thể xử lý các đơn đã nhận.
          </p>
        )}

        {mode === 'sold' && scopeReady && !scopeIssue && !loadingScope && <SellerIncomeSummary scope={scope} />}

        <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <nav aria-label="Lọc theo trạng thái" className="-mx-5 -mt-5 overflow-x-auto rounded-t-2xl border-b border-slate-200 px-2">
            <div role="tablist" className="flex min-w-max">
              {ORDER_STATUS_TABS.map((tab) => {
                const value = tab.statuses.join(',');
                const active = status === value;
                const count = countOf(tab.statuses);
                return (
                  <button
                    key={tab.label}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => updateFilter('status', value)}
                    className={`whitespace-nowrap border-b-2 px-4 py-3.5 text-sm transition-colors ${active ? 'border-cyan-600 font-semibold text-cyan-700' : 'border-transparent text-slate-600 hover:text-slate-900'}`}
                  >
                    {tab.label}
                    {count ? <span className={`ml-1 ${active ? 'text-cyan-700' : 'text-slate-400'}`}>({count})</span> : null}
                  </button>
                );
              })}
            </div>
          </nav>

          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <form onSubmit={submitSearch} className="flex flex-1 gap-2 md:max-w-md">
              <div className="relative flex-1">
                <Input
                  value={searchDraft}
                  onChange={(event) => setSearchDraft(event.target.value)}
                  placeholder="Tìm theo mã đơn hàng"
                  aria-label="Tìm theo mã đơn hàng"
                  className="pr-9"
                />
                {searchDraft && (
                  <button
                    type="button"
                    aria-label="Xóa tìm kiếm"
                    onClick={clearSearch}
                    className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-700"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
              <Button type="submit" aria-label="Tìm kiếm"><Search className="h-4 w-4" /></Button>
            </form>
            <div role="group" aria-label="Lọc cách nhận hàng" className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1 text-sm">
              {([['', 'Tất cả'], ...Object.entries(SHIPPING_METHOD_LABELS)] as Array<[string, string]>).map(([value, label]) => (
                <button
                  key={value || 'ALL'}
                  type="button"
                  aria-pressed={shippingMethod === value}
                  onClick={() => updateFilter('shippingMethod', value)}
                  className={`rounded-md px-3 py-1.5 transition-colors ${shippingMethod === value ? 'bg-white font-semibold text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {mutationError && <p role="alert" className="rounded-lg bg-status-danger-soft p-3 text-sm text-status-danger-strong">{mutationError}</p>}
          {scopeIssue ? (
            <div className="py-8 text-center text-sm text-slate-500">Không thể tải đơn hàng trong phạm vi cửa hàng.</div>
          ) : loadingScope || (mode === 'sold' && scope === 'SHOP' && identity.shopQuery.isPending) || ordersQuery.isPending ? (
            <div className="space-y-3" aria-busy="true" aria-label="Đang tải đơn hàng">
              {[0, 1, 2].map((item) => <OrderCardSkeleton key={item} />)}
            </div>
          ) : ordersQuery.isError ? (
            <div role="alert" className="flex flex-col items-center gap-3 py-12 text-center text-sm text-status-danger-strong"><AlertCircle className="h-6 w-6" /><p>{ordersQuery.error instanceof Error ? ordersQuery.error.message : 'Không tải được đơn hàng.'}</p><Button variant="outline" onClick={() => void ordersQuery.refetch()}><RefreshCw className="h-4 w-4" />Thử lại</Button></div>
          ) : rows.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-14 text-center text-sm text-slate-500">
              <ShoppingBag className="h-10 w-10 text-slate-300" />
              {filtered ? (
                <>
                  <p>Không có đơn hàng phù hợp với bộ lọc.</p>
                  <Button variant="outline" size="sm" onClick={clearFilters}>Xem tất cả đơn</Button>
                </>
              ) : mode === 'bought' ? (
                <>
                  <p>Bạn chưa có đơn mua nào.</p>
                  <Link href="/listings" className="font-semibold text-cyan-700 hover:underline">Khám phá sản phẩm</Link>
                </>
              ) : (
                <>
                  <p>Chưa có đơn bán trong chế độ này.</p>
                  <Link href="/listings/create" className="font-semibold text-cyan-700 hover:underline">Đăng tin bán hàng</Link>
                </>
              )}
              {page > 0 && <Button variant="outline" size="sm" onClick={() => updateFilter('page', '0')}>Về trang đầu</Button>}
            </div>
          ) : (
            <>
              <p className="flex items-center gap-2 text-sm text-slate-500">
                {totalElements} đơn hàng
                {/* Đang tải lại ngầm thì vẫn giữ danh sách cũ. */}
                {ordersQuery.isFetching && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-label="Đang cập nhật" />}
              </p>
              <div className="space-y-3">
                {rows.map((order) => (
                  <OrderCard
                    key={order.id}
                    order={order}
                    isSeller={mode === 'sold'}
                    statusLabel={ORDER_STATUS_LABELS[order.status]}
                    pendingOrderIds={pendingOrderIds}
                    onUpdate={updateOrder}
                    onOpenDetails={openDetails}
                    onPrefetch={prefetchDetail}
                  />
                ))}
              </div>
              <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 text-sm text-slate-500">
                <span>Hiển thị {firstIndex}–{firstIndex + rows.length - 1} trên {totalElements} đơn</span>
                <div className="flex gap-2"><Button variant="outline" size="sm" disabled={page <= 0} onClick={() => updateFilter('page', String(page - 1))}><ChevronLeft className="h-4 w-4" />Trước</Button><Button variant="outline" size="sm" disabled={ordersQuery.data?.last ?? true} onClick={() => updateFilter('page', String(page + 1))}>Sau<ChevronRight className="h-4 w-4" /></Button></div>
              </footer>
            </>
          )}
        </section>

        <CancelOrderDialog
          order={cancelTarget}
          isSeller={mode === 'sold'}
          onClose={closeCancel}
          onSubmit={(reason) => void submitCancel(reason)}
        />

        <MeetupDialog
          order={meetupTarget}
          onClose={closeMeetup}
          onSubmit={(meetup) => void submitMeetup(meetup)}
        />

        {selectedOrderId && (
          <OrderDetailsModal
            order={detailQuery.data}
            mode={mode}
            pendingOrderIds={pendingOrderIds}
            isLoading={detailQuery.isPending}
            error={detailQuery.error instanceof Error ? detailQuery.error.message : null}
            onUpdate={updateOrder}
            onClose={closeDetails}
          />
        )}
    </>
  );
}
