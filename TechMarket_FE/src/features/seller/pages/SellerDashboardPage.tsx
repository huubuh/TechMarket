import { type FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  CheckCircle2,
  Edit3,
  Eye,
  Filter,
  Loader2,
  Package,
  Plus,
  Search,
  Store,
  Trash2,
  X,
} from 'lucide-react';
import { useAuth } from '@/app/hooks';
import Link from '@/components/ui/Link';
import PageHeader from '@/components/ui/PageHeader';
import { listingApi } from '@/features/listing/listingApi';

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
  const [listings, setListings] = useState<SellerListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [editing, setEditing] = useState<SellerListing | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editPrice, setEditPrice] = useState('');
  const [editCondition, setEditCondition] = useState('GOOD');
  const [saving, setSaving] = useState(false);
  const [actionId, setActionId] = useState<string | null>(null);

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

  useEffect(() => {
    void fetchListings();
  }, [fetchListings]);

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

  const beginEdit = (listing: SellerListing) => {
    setEditing(listing);
    setEditTitle(listing.title);
    setEditPrice(String(listing.price ?? ''));
    setEditCondition(listing.itemCondition ?? 'GOOD');
  };

  const saveEdit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editing) return;
    setSaving(true);
    setError(null);
    try {
      const response = await listingApi.updateListing<SellerListing>(editing.id, {
        title: editTitle.trim(),
        price: Number(editPrice),
        itemCondition: editCondition,
      });
      const updated = response.data;
      setListings((current) => current.map((item) => (item.id === editing.id ? { ...item, ...(updated ?? {}), title: editTitle.trim(), price: Number(editPrice), itemCondition: editCondition } : item)));
      setEditing(null);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Không thể cập nhật tin đăng.');
    } finally {
      setSaving(false);
    }
  };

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
                    <button type="button" onClick={() => beginEdit(listing)} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"><Edit3 className="h-3.5 w-3.5" /> Sửa</button>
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

      {editing && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/40 p-4" onMouseDown={(event) => event.target === event.currentTarget && setEditing(null)}>
          <form onSubmit={saveEdit} className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-5 shadow-xl sm:p-6">
            <div className="flex items-center justify-between gap-3"><h2 className="text-lg font-semibold text-slate-900">Chỉnh sửa tin đăng</h2><button type="button" onClick={() => setEditing(null)} aria-label="Đóng" className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-50"><X className="h-5 w-5" /></button></div>
            <div className="mt-5 space-y-4">
              <label className="block text-sm font-medium text-slate-700">Tiêu đề<input required minLength={5} value={editTitle} onChange={(event) => setEditTitle(event.target.value)} className="mt-1.5 h-11 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm outline-none focus:border-cyan-400" /></label>
              <div className="grid gap-4 sm:grid-cols-2"><label className="block text-sm font-medium text-slate-700">Giá<input required type="number" min="0" value={editPrice} onChange={(event) => setEditPrice(event.target.value)} className="mt-1.5 h-11 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm outline-none focus:border-cyan-400" /></label><label className="block text-sm font-medium text-slate-700">Tình trạng<select value={editCondition} onChange={(event) => setEditCondition(event.target.value)} className="mt-1.5 h-11 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm outline-none focus:border-cyan-400">{Object.entries(CONDITION_LABELS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label></div>
            </div>
            <div className="mt-6 flex justify-end gap-2"><button type="button" onClick={() => setEditing(null)} className="rounded-lg px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50">Hủy</button><button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-lg bg-cyan-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-cyan-700 disabled:opacity-50">{saving && <Loader2 className="h-4 w-4 animate-spin" />} Lưu thay đổi</button></div>
          </form>
        </div>
      )}
    </div>
  );
}
