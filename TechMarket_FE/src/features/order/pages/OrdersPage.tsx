import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AlertCircle, ChevronLeft, ChevronRight, Loader2, RefreshCw, Search, ShoppingBag } from 'lucide-react';

import { useAuthStore } from '@/features/auth/authStore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useActiveIdentity } from '@/features/identity/useActiveIdentity';
import { useActiveIdentityStore } from "@/features/identity/activeIdentityStore";
import { useScopeResolution } from '@/features/identity/hooks/useScopeResolution';
import { useShopScopeAction } from '@/features/identity/hooks/useShopScopeAction';
import { SCOPE_ISSUE_MESSAGES } from '@/features/identity/scope';
import OrderCard from '@/features/order/components/OrderCard';
import OrderDetailsPanel from '@/features/order/components/OrderDetailsPanel';
import { useOrderManagement } from '@/features/order/hooks/useOrderManagement';
import {
  ORDER_STATUS_LABELS,
  ORDER_STATUS_OPTIONS,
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
    detailQuery,
    pendingOrderIds,
    mutationError,
    updateOrder,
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
  const detailOutsidePage = Boolean(selectedOrderId && !rows.some((order) => String(order.id) === selectedOrderId));
  const heading = mode === 'bought' ? 'Đơn mua' : scope === 'SHOP' ? 'Đơn bán cửa hàng' : 'Đơn bán cá nhân';
  const loadingScope = mode === 'sold' && requestedScope === 'SHOP' && !scopeReady;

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

  const toggleDetails = (orderId: number, isExpanded: boolean) => {
    const next = new URLSearchParams(searchParams);
    if (isExpanded) next.delete('orderId');
    else next.set('orderId', String(orderId));
    setSearchParams(next, { replace: true });
  };

  const detailsPanel = selectedOrderId && (rows.length === 0 || detailOutsidePage) ? (
    <OrderDetailsPanel
      orderId={selectedOrderId}
      order={detailQuery.data}
      mode={mode}
      pendingOrderIds={pendingOrderIds}
      isLoading={detailQuery.isPending}
      error={detailQuery.error instanceof Error ? detailQuery.error.message : null}
      onUpdate={updateOrder}
      onClose={closeDetails}
    />
  ) : null;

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

        <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_220px_200px]">
            <form onSubmit={submitSearch} className="flex gap-2">
              <Input value={searchDraft} onChange={(event) => setSearchDraft(event.target.value)} placeholder="Tìm theo mã đơn hàng" aria-label="Tìm theo mã đơn hàng" />
              <Button type="submit" aria-label="Tìm kiếm"><Search className="h-4 w-4" /></Button>
            </form>
            <select aria-label="Lọc trạng thái" value={status} onChange={(event) => updateFilter('status', event.target.value)} className="h-11 rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-cyan-600/20">
              {ORDER_STATUS_OPTIONS.map((item) => <option key={item.value || 'ALL'} value={item.value}>{item.label}</option>)}
            </select>
            <select aria-label="Lọc phương thức giao hàng" value={shippingMethod} onChange={(event) => updateFilter('shippingMethod', event.target.value)} className="h-11 rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-cyan-600/20">
              <option value="">Mọi cách nhận hàng</option>
              {(Object.entries(SHIPPING_METHOD_LABELS) as Array<[keyof typeof SHIPPING_METHOD_LABELS, string]>).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </div>

          {mutationError && <p role="alert" className="rounded-lg bg-status-danger-soft p-3 text-sm text-status-danger-strong">{mutationError}</p>}
          {scopeIssue ? (
            <div className="py-8 text-center text-sm text-slate-500">Không thể tải đơn hàng trong phạm vi cửa hàng.</div>
          ) : loadingScope || (mode === 'sold' && scope === 'SHOP' && identity.shopQuery.isPending) || ordersQuery.isPending ? (
            <div className="flex items-center justify-center gap-2 py-12 text-sm text-slate-500"><Loader2 className="h-5 w-5 animate-spin" />Đang tải đơn hàng...</div>
          ) : ordersQuery.isError ? (
            <div role="alert" className="flex flex-col items-center gap-3 py-12 text-center text-sm text-status-danger-strong"><AlertCircle className="h-6 w-6" /><p>{ordersQuery.error instanceof Error ? ordersQuery.error.message : 'Không tải được đơn hàng.'}</p><Button variant="outline" onClick={() => void ordersQuery.refetch()}><RefreshCw className="h-4 w-4" />Thử lại</Button></div>
          ) : ordersQuery.isFetching ? (
            <div className="flex items-center justify-center gap-2 py-4 text-sm text-slate-500"><Loader2 className="h-4 w-4 animate-spin" />Đang cập nhật...</div>
          ) : rows.length === 0 ? (
            <>
              <div className="flex flex-col items-center gap-2 py-14 text-center text-sm text-slate-500"><ShoppingBag className="h-8 w-8 text-slate-300" /><p>{mode === 'bought' ? 'Bạn chưa có đơn mua.' : 'Chưa có đơn bán trong chế độ này.'}</p></div>
              {detailsPanel}
              {page > 0 && <div className="flex justify-center"><Button variant="outline" size="sm" onClick={() => updateFilter('page', '0')}>Về trang đầu</Button></div>}
            </>
          ) : (
            <>
              <p className="text-sm text-slate-500">{ordersQuery.data?.totalElements ?? rows.length} đơn hàng</p>
              <div className="space-y-3">
                {rows.map((order) => {
                  const isExpanded = selectedOrderId === String(order.id);
                  return (
                    <OrderCard
                      key={order.id}
                      order={order}
                      isSeller={mode === 'sold'}
                      isExpanded={isExpanded}
                      statusLabel={ORDER_STATUS_LABELS[order.status]}
                      pendingOrderIds={pendingOrderIds}
                      detailOrder={detailQuery.data?.id === order.id ? detailQuery.data : undefined}
                      detailIsLoading={detailQuery.isPending}
                      detailError={detailQuery.error instanceof Error ? detailQuery.error.message : null}
                      onUpdate={updateOrder}
                      onToggleDetails={toggleDetails}
                    />
                  );
                })}
              </div>
              {detailsPanel}
              <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 text-sm text-slate-500">
                <span>Trang {(ordersQuery.data?.number ?? page) + 1} / {Math.max(ordersQuery.data?.totalPages ?? 0, 1)} · {ordersQuery.data?.totalElements ?? 0} đơn</span>
                <div className="flex gap-2"><Button variant="outline" size="sm" disabled={page <= 0} onClick={() => updateFilter('page', String(page - 1))}><ChevronLeft className="h-4 w-4" />Trước</Button><Button variant="outline" size="sm" disabled={ordersQuery.data?.last ?? true} onClick={() => updateFilter('page', String(page + 1))}>Sau<ChevronRight className="h-4 w-4" /></Button></div>
              </footer>
            </>
          )}
        </section>
    </>
  );
}
