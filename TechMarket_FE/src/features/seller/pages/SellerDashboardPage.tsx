import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  CheckCircle2,
  Clock,
  Edit3,
  Eye,
  Filter,
  Loader2,
  Package,
  Plus,
  Search,
  ShoppingBag,
  Store,
  Trash2,
  Truck,
  XCircle,
} from 'lucide-react';
import { useAuth } from '@/app/hooks';
import Link from '@/components/ui/Link';
import PageHeader from '@/components/ui/PageHeader';
import { listingApi } from '@/features/listing/listingApi';
import { orderApi, type OrderItemData } from '@/features/order/orderApi';

interface SellerListing {
  id: string;
  title: string;
  price: number;
  itemCondition?: string;
  status?: string;
  viewCount?: number;
  createdAt?: string;
  primaryImageUrl?: string;
  images?: Array<{ url: string; isPrimary?: boolean }>;
}

interface ListingPageResponse {
  content?: SellerListing[];
  totalElements?: number;
}

type StatusFilter = 'ALL' | 'ACTIVE' | 'SOLD' | 'HIDDEN' | 'DRAFT' | 'EXPIRED' | 'MODERATION';

const STATUS_LABELS: Record<string, string> = {
  ACTIVE: 'Đang bán',
  SOLD: 'Đã bán',
  HIDDEN: 'Đã ẩn',
  DRAFT: 'Bản nháp',
  EXPIRED: 'Hết hạn',
  MODERATION: 'Đang duyệt',
};

const STATUS_STYLES: Record<string, string> = {
  ACTIVE: 'bg-emerald-50 text-emerald-700',
  SOLD: 'bg-slate-100 text-slate-600',
  HIDDEN: 'bg-amber-50 text-amber-700',
  DRAFT: 'bg-slate-100 text-slate-600',
  EXPIRED: 'bg-rose-50 text-rose-700',
  MODERATION: 'bg-blue-50 text-blue-700',
};

const CONDITION_LABELS: Record<string, string> = {
  NEW: 'Mới',
  LIKE_NEW: 'Như mới',
  GOOD: 'Tốt',
  FAIR: 'Khá',
};

function formatPrice(value: number) {
  return new Intl.NumberFormat('vi-VN').format(Number(value) || 0) + ' ₫';
}

export default function SellerDashboardPage() {
  const { user } = useAuth();
  const [activeDashboardTab, setActiveDashboardTab] = useState<'listings' | 'orders'>('listings');
  const [listings, setListings] = useState<SellerListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [actionId, setActionId] = useState<string | null>(null);

  // Orders tab state
  const [soldOrders, setSoldOrders] = useState<OrderItemData[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [orderStatusFilter, setOrderStatusFilter] = useState<'ALL' | OrderItemData['status']>('ALL');
  const [updatingOrderId, setUpdatingOrderId] = useState<number | string | null>(null);

  const fetchListings = useCallback(async () => {
    if (!user?.id) return;
    setLoading(true);
    setError(null);
    try {
      const statuses = ['ACTIVE', 'SOLD', 'DRAFT', 'EXPIRED', 'MODERATION'];
      const responses = await Promise.all(statuses.map((status) => {
        const params = new URLSearchParams({ sellerId: user.id, size: '100', status });
        return listingApi.getListings<ListingPageResponse | SellerListing[]>(params);
      }));
      const merged = responses.flatMap((response) => {
        const data = response.data;
        return Array.isArray(data) ? data as SellerListing[] : (data as ListingPageResponse | undefined)?.content ?? [];
      });
      setListings(Array.from(new Map(merged.map((item) => [item.id, item])).values()));
    } catch (requestError) {
      setListings([]);
      setError(requestError instanceof Error ? requestError.message : 'Không thể tải tin đăng của bạn.');
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  const fetchSoldOrders = useCallback(async () => {
    if (!user?.id) return;
    setLoadingOrders(true);
    try {
      const response = await orderApi.getSoldOrders<{ content?: OrderItemData[] } | OrderItemData[]>({ page: '0', size: '50' });
      const data = response.data;
      setSoldOrders(Array.isArray(data) ? data : data?.content ?? []);
    } catch {
      setSoldOrders([]);
    } finally {
      setLoadingOrders(false);
    }
  }, [user?.id]);

  useEffect(() => {
    void fetchListings();
  }, [fetchListings]);

  useEffect(() => {
    if (activeDashboardTab === 'orders') {
      void fetchSoldOrders();
    }
  }, [activeDashboardTab, fetchSoldOrders]);

  const handleUpdateOrderStatus = async (orderId: number | string, status: string) => {
    setUpdatingOrderId(orderId);
    try {
      const res = await orderApi.updateOrderStatus(orderId, status);
      if (res.success) {
        await fetchSoldOrders();
      } else {
        alert(res.message || 'Không thể cập nhật trạng thái đơn hàng.');
      }
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Có lỗi xảy ra khi cập nhật đơn.');
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const filteredListings = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    return listings.filter((listing) => {
      const matchesSearch = !keyword || listing.title.toLowerCase().includes(keyword);
      const matchesStatus = statusFilter === 'ALL' || (listing.status ?? 'ACTIVE') === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [listings, search, statusFilter]);

  const stats = useMemo(() => {
    const active = listings.filter((item) => item.status === 'ACTIVE' || !item.status).length;
    const sold = listings.filter((item) => item.status === 'SOLD').length;
    const views = listings.reduce((sum, item) => sum + Number(item.viewCount || 0), 0);
    const revenue = listings
      .filter((item) => item.status === 'SOLD')
      .reduce((sum, item) => sum + Number(item.price || 0), 0);
    return { total: listings.length, active, sold, views, revenue };
  }, [listings]);

  const changeStatus = async (listing: SellerListing) => {
    const nextStatus = listing.status === 'SOLD' ? 'ACTIVE' : 'SOLD';
    setActionId(listing.id);
    setError(null);
    try {
      await listingApi.updateListing(listing.id, { status: nextStatus });
      setListings((current) => current.map((item) => item.id === listing.id ? { ...item, status: nextStatus } : item));
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Không thể cập nhật trạng thái.');
    } finally {
      setActionId(null);
    }
  };

  const deleteListing = async (listing: SellerListing) => {
    if (!window.confirm(`Xóa tin “${listing.title}”?`)) return;
    setActionId(listing.id);
    setError(null);
    try {
      await listingApi.deleteListing(listing.id);
      setListings((current) => current.filter((item) => item.id !== listing.id));
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Không thể xóa tin đăng.');
    } finally {
      setActionId(null);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader
        title="Quản lý tin đăng"
        description="Theo dõi, chỉnh sửa và cập nhật trạng thái các sản phẩm bạn đăng bán."
        actions={(
          <div className="flex flex-wrap gap-2">
            <Link href={`/shops/${user?.id ?? ''}`} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">
              <Store className="h-4 w-4" /> Gian hàng
            </Link>
            <Link href="/listings/create" className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-600 px-3.5 py-2.5 text-sm font-semibold text-white hover:bg-cyan-700">
              <Plus className="h-4 w-4" /> Đăng tin mới
            </Link>
          </div>
        )}
      />

      {/* Dashboard Tab Bar */}
      <div className="mt-6 flex border-b border-slate-200">
        <button
          type="button"
          onClick={() => setActiveDashboardTab('listings')}
          className={`flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition ${
            activeDashboardTab === 'listings'
              ? 'border-cyan-600 text-cyan-600'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          <Package className="h-4 w-4" /> Tin đăng của tôi ({listings.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveDashboardTab('orders')}
          className={`flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition ${
            activeDashboardTab === 'orders'
              ? 'border-cyan-600 text-cyan-600'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          <ShoppingBag className="h-4 w-4" /> Đơn hàng nhận được ({soldOrders.length})
        </button>
      </div>

      {activeDashboardTab === 'listings' ? (
        <>
          <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: 'Tổng tin đăng', value: stats.total, icon: Package, color: 'text-cyan-700 bg-cyan-50' },
              { label: 'Đang bán', value: stats.active, icon: CheckCircle2, color: 'text-emerald-700 bg-emerald-50' },
              { label: 'Đã bán', value: stats.sold, icon: BarChart3, color: 'text-indigo-700 bg-indigo-50' },
              { label: 'Lượt xem', value: stats.views.toLocaleString('vi-VN'), icon: Eye, color: 'text-amber-700 bg-amber-50' },
            ].map((stat) => {
              const Icon = stat.icon;
              return (
                <div key={stat.label} className="rounded-2xl border border-slate-200 bg-white p-4">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm text-slate-500">{stat.label}</span>
                    <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${stat.color}`}><Icon className="h-4 w-4" /></span>
                  </div>
                  <p className="mt-3 text-2xl font-semibold text-slate-900">{stat.value}</p>
                </div>
              );
            })}
          </div>

          <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div className="relative flex-1 md:max-w-md">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Tìm theo tên sản phẩm..." className="h-11 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm outline-none focus:border-cyan-400 focus:bg-white" />
              </div>
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <Filter className="h-4 w-4 text-slate-400" />
                {(['ALL', 'ACTIVE', 'SOLD', 'HIDDEN', 'DRAFT', 'EXPIRED', 'MODERATION'] as StatusFilter[]).map((status) => (
                  <button key={status} type="button" onClick={() => setStatusFilter(status)} className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${statusFilter === status ? 'bg-cyan-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
                    {status === 'ALL' ? 'Tất cả' : STATUS_LABELS[status]}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {error && <div role="alert" className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</div>}

          <div className="mt-5 overflow-hidden rounded-2xl border border-slate-200 bg-white">
            {loading ? (
              <div className="flex min-h-48 items-center justify-center gap-2 text-sm text-slate-500"><Loader2 className="h-5 w-5 animate-spin" /> Đang tải tin đăng...</div>
            ) : filteredListings.length === 0 ? (
              <div className="px-5 py-16 text-center text-sm text-slate-500">Chưa có tin đăng phù hợp.</div>
            ) : (
              <div className="divide-y divide-slate-100">
                {filteredListings.map((listing) => {
                  const image = listing.primaryImageUrl ?? listing.images?.find((item) => item.isPrimary)?.url ?? listing.images?.[0]?.url;
                  const status = listing.status ?? 'ACTIVE';
                  return (
                    <div key={listing.id} className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:p-5">
                      <Link href={`/listings/${listing.id}`} className="flex min-w-0 flex-1 items-center gap-3">
                        <div className="flex h-16 w-20 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-slate-100 text-slate-400">
                          {image ? <img src={image} alt="" className="h-full w-full object-cover" /> : <Package className="h-6 w-6" />}
                        </div>
                        <div className="min-w-0">
                          <h2 className="line-clamp-2 text-sm font-semibold text-slate-900">{listing.title}</h2>
                          <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-500">
                            <span className="font-semibold text-rose-600">{formatPrice(listing.price)}</span>
                            <span>{CONDITION_LABELS[listing.itemCondition ?? ''] ?? listing.itemCondition ?? '—'}</span>
                            <span className="inline-flex items-center gap-1"><Eye className="h-3.5 w-3.5" /> {listing.viewCount ?? 0}</span>
                          </div>
                        </div>
                      </Link>
                      <span className={`w-fit rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_STYLES[status] ?? 'bg-slate-100 text-slate-600'}`}>{STATUS_LABELS[status] ?? status}</span>
                      <div className="flex flex-wrap gap-2 sm:justify-end">
                        <Link href={`/listings/${listing.id}/edit`} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"><Edit3 className="h-3.5 w-3.5" /> Sửa</Link>
                        <button type="button" disabled={actionId === listing.id} onClick={() => void changeStatus(listing)} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">{status === 'SOLD' ? 'Mở bán lại' : 'Đánh dấu đã bán'}</button>
                        <button type="button" disabled={actionId === listing.id} onClick={() => void deleteListing(listing)} aria-label="Xóa tin đăng" className="inline-flex items-center justify-center rounded-lg border border-rose-200 p-2 text-rose-600 hover:bg-rose-50 disabled:opacity-50"><Trash2 className="h-4 w-4" /></button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="mt-4 text-right text-sm text-slate-500">Doanh thu ước tính từ tin đã bán: <span className="font-semibold text-slate-800">{formatPrice(stats.revenue)}</span></div>
        </>
      ) : (
        /* ORDERS TAB CONTENT */
        <div className="mt-6 space-y-4">
          {/* Order Filter Pills */}
          <div className="flex flex-wrap gap-1.5 rounded-2xl border border-slate-200 bg-white p-4">
            {(
              ['ALL', 'PENDING', 'CONFIRMED', 'SHIPPING', 'COMPLETED', 'CANCELLED'] as const
            ).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setOrderStatusFilter(st)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  orderStatusFilter === st ? 'bg-cyan-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {st === 'ALL'
                  ? 'Tất cả đơn'
                  : st === 'PENDING'
                  ? 'Chờ xác nhận'
                  : st === 'CONFIRMED'
                  ? 'Đã xác nhận'
                  : st === 'SHIPPING'
                  ? 'Đang giao'
                  : st === 'COMPLETED'
                  ? 'Hoàn tất'
                  : 'Đã hủy'}
              </button>
            ))}
          </div>

          {loadingOrders ? (
            <div className="flex min-h-48 items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white p-8 text-sm text-slate-500">
              <Loader2 className="h-5 w-5 animate-spin text-cyan-600" /> Đang tải đơn hàng nhận được...
            </div>
          ) : soldOrders.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white px-5 py-16 text-center text-sm text-slate-500">
              Bạn chưa nhận được đơn hàng nào.
            </div>
          ) : (
            <div className="space-y-4">
              {soldOrders
                .filter((o) => orderStatusFilter === 'ALL' || o.status === orderStatusFilter)
                .map((order) => (
                  <div
                    key={order.id}
                    className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-slate-300"
                  >
                    {/* Header */}
                    <div className="flex flex-wrap items-center justify-between border-b border-slate-100 pb-3 gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-slate-800 bg-slate-100 px-2.5 py-1 rounded-md">
                          {order.orderCode}
                        </span>
                        <span className="text-xs text-slate-500">
                          Khách hàng: <strong className="text-slate-800">{order.buyer?.fullName || order.receiverName}</strong> ({order.receiverPhone})
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="text-xs text-slate-400">
                          {new Date(order.createdAt).toLocaleDateString('vi-VN')}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            order.status === 'COMPLETED'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : order.status === 'CANCELLED'
                              ? 'bg-rose-50 text-rose-700 border border-rose-200'
                              : order.status === 'SHIPPING'
                              ? 'bg-blue-50 text-blue-700 border border-blue-200'
                              : order.status === 'CONFIRMED'
                              ? 'bg-cyan-50 text-cyan-700 border border-cyan-200'
                              : 'bg-amber-50 text-amber-700 border border-amber-200'
                          }`}
                        >
                          {order.status === 'COMPLETED' ? (
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          ) : order.status === 'SHIPPING' ? (
                            <Truck className="h-3.5 w-3.5" />
                          ) : order.status === 'CANCELLED' ? (
                            <XCircle className="h-3.5 w-3.5" />
                          ) : (
                            <Clock className="h-3.5 w-3.5" />
                          )}
                          {order.status === 'PENDING'
                            ? 'Chờ xác nhận'
                            : order.status === 'CONFIRMED'
                            ? 'Đã xác nhận'
                            : order.status === 'SHIPPING'
                            ? 'Đang giao'
                            : order.status === 'COMPLETED'
                            ? 'Hoàn tất'
                            : 'Đã hủy'}
                        </span>
                      </div>
                    </div>

                    {/* Body */}
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 py-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
                          {order.listing?.primaryImageUrl ? (
                            <img src={order.listing.primaryImageUrl} alt="" className="h-full w-full object-cover" />
                          ) : (
                            <div className="flex h-full items-center justify-center text-xs text-slate-400">
                              <Package className="h-6 w-6 text-slate-300" />
                            </div>
                          )}
                        </div>
                        <div className="min-w-0">
                          <h4 className="truncate text-sm font-semibold text-slate-900">
                            {order.listing?.title || 'Sản phẩm PC Market'}
                          </h4>
                          <p className="text-xs text-slate-500 mt-0.5">
                            Số lượng mua: <span className="font-semibold text-slate-700">x{order.quantity}</span> · Đơn giá:{' '}
                            <span className="font-medium text-slate-700">
                              {(order.price || order.listing?.price || 0).toLocaleString('vi-VN')} ₫
                            </span>
                          </p>
                          <p className="text-xs text-slate-500 mt-0.5 truncate">
                            Địa chỉ giao: <span className="font-medium text-slate-700">{order.shippingAddress}, {order.shippingCity}</span>
                          </p>
                          {order.buyerNote && (
                            <p className="text-xs text-amber-700 bg-amber-50 px-2 py-0.5 rounded mt-1 inline-block">
                              Ghi chú: &ldquo;{order.buyerNote}&rdquo;
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-col items-end shrink-0 self-end sm:self-center">
                        <span className="text-xs text-slate-500">Doanh thu đơn</span>
                        <span className="text-base font-bold text-rose-600">
                          {(order.totalAmount || (order.price * order.quantity)).toLocaleString('vi-VN')} ₫
                        </span>
                      </div>
                    </div>

                    {/* Seller Action Buttons */}
                    <div className="flex flex-wrap items-center justify-between border-t border-slate-100 pt-3 text-xs gap-2">
                      <span className="text-slate-400">
                        Hình thức: {order.shippingMethod === 'IN_PERSON' ? 'Nhận tại shop' : 'Giao hàng COD'}
                      </span>
                      <div className="flex flex-wrap items-center gap-2">
                        {order.status === 'PENDING' && (
                          <>
                            <button
                              type="button"
                              disabled={updatingOrderId === order.id}
                              onClick={() => handleUpdateOrderStatus(order.id, 'CANCELLED')}
                              className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                            >
                              Từ chối đơn
                            </button>
                            <button
                              type="button"
                              disabled={updatingOrderId === order.id}
                              onClick={() => handleUpdateOrderStatus(order.id, 'CONFIRMED')}
                              className="rounded-lg bg-cyan-600 px-3.5 py-1.5 font-semibold text-white hover:bg-cyan-700 disabled:opacity-50"
                            >
                              {updatingOrderId === order.id ? 'Đang xử lý...' : 'Xác nhận đơn hàng'}
                            </button>
                          </>
                        )}

                        {order.status === 'CONFIRMED' && (
                          <button
                            type="button"
                            disabled={updatingOrderId === order.id}
                            onClick={() => handleUpdateOrderStatus(order.id, 'SHIPPING')}
                            className="rounded-lg bg-blue-600 px-3.5 py-1.5 font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                          >
                            {updatingOrderId === order.id ? 'Đang xử lý...' : 'Giao hàng cho vận chuyển'}
                          </button>
                        )}

                        {order.status === 'SHIPPING' && (
                          <button
                            type="button"
                            disabled={updatingOrderId === order.id}
                            onClick={() => handleUpdateOrderStatus(order.id, 'COMPLETED')}
                            className="rounded-lg bg-emerald-600 px-3.5 py-1.5 font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                          >
                            {updatingOrderId === order.id ? 'Đang xử lý...' : 'Đánh dấu đã hoàn tất'}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
