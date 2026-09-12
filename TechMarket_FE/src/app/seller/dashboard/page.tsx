'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Store,
  PlusCircle,
  Package,
  Eye,
  CheckCircle2,
  Lock,
  Edit,
  Trash2,
  Search,
  Loader2,
  DollarSign,
  TrendingUp,
  ExternalLink,
  ShieldCheck,
  Building,
  Tag,
  ArrowLeft,
  X,
  Filter,
} from 'lucide-react';
import { fetchApi } from '@/lib/api';
import { useAuthStore } from '@/stores/authStore';

interface ListingItem {
  id: string;
  title: string;
  price: number;
  itemCondition: string;
  listingType: string;
  status: 'ACTIVE' | 'SOLD' | 'HIDDEN';
  primaryImageUrl: string;
  categoryName: string;
  city: string;
  viewCount: number;
  createdAt: string;
}

export default function SellerDashboardPage() {
  const router = useRouter();
  const { user, isAuthenticated } = useAuthStore();

  const [listings, setListings] = useState<ListingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'SOLD' | 'HIDDEN'>('ALL');

  // Edit Modal State
  const [editingItem, setEditingItem] = useState<ListingItem | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editPrice, setEditPrice] = useState<number>(0);
  const [editCondition, setEditCondition] = useState('LIKE_NEW');
  const [savingEdit, setSavingEdit] = useState(false);

  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }
    loadMyListings();
  }, [isAuthenticated, user, router]);

  const loadMyListings = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const res = await fetchApi<{ content: ListingItem[] }>(`/listings?sellerId=${user.id}&size=100`);
      if (res.success && res.data?.content) {
        setListings(res.data.content);
      }
    } catch {
      // Ignore load error
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateStatus = async (id: string, newStatus: 'ACTIVE' | 'SOLD' | 'HIDDEN') => {
    try {
      const res = await fetchApi<ListingItem>(`/listings/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ status: newStatus }),
      });

      if (res.success) {
        setActionSuccess(`Đã đổi trạng thái sản phẩm sang: ${newStatus}`);
        setListings((prev) =>
          prev.map((item) => (item.id === id ? { ...item, status: newStatus } : item))
        );
      }
    } catch {
      alert('Cập nhật trạng thái thất bại.');
    }
  };

  const handleDeleteListing = async (id: string) => {
    if (!confirm('Bạn có chắc chắn muốn xóa tin bán này khỏi cửa hàng?')) return;

    try {
      const res = await fetchApi<void>(`/listings/${id}`, { method: 'DELETE' });
      if (res.success) {
        setActionSuccess('Xóa sản phẩm thành công!');
        setListings((prev) => prev.filter((item) => item.id !== id));
      }
    } catch {
      alert('Xóa sản phẩm thất bại.');
    }
  };

  const handleOpenEdit = (item: ListingItem) => {
    setEditingItem(item);
    setEditTitle(item.title);
    setEditPrice(item.price);
    setEditCondition(item.itemCondition);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem) return;
    setSavingEdit(true);

    try {
      const res = await fetchApi<ListingItem>(`/listings/${editingItem.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          title: editTitle,
          price: editPrice,
          itemCondition: editCondition,
        }),
      });

      if (res.success && res.data) {
        setActionSuccess('Cập nhật tin bán thành công!');
        setEditingItem(null);
        loadMyListings();
      }
    } catch {
      alert('Cập nhật thất bại.');
    } finally {
      setSavingEdit(false);
    }
  };

  const formatPrice = (p: number) => {
    if (!p || p === 0) return 'Thỏa thuận';
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(p);
  };

  // Stats Calculations
  const totalListings = listings.length;
  const activeCount = listings.filter((i) => i.status === 'ACTIVE').length;
  const soldCount = listings.filter((i) => i.status === 'SOLD').length;
  const totalViews = listings.reduce((sum, i) => sum + (i.viewCount || 0), 0);
  const estimatedRevenue = listings
    .filter((i) => i.status === 'SOLD')
    .reduce((sum, i) => sum + (i.price || 0), 0);

  // Filtered Listings List
  const filteredListings = listings
    .filter((item) => {
      if (statusFilter === 'ALL') return true;
      return item.status === statusFilter;
    })
    .filter((item) => {
      if (!searchQuery) return true;
      return item.title.toLowerCase().includes(searchQuery.toLowerCase());
    });

  if (!mounted || !user) return null;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* SHOP OWNER BANNER */}
        <div className="p-6 sm:p-8 rounded-3xl bg-gradient-to-r from-slate-900 via-cyan-950 to-slate-900 text-white shadow-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 relative overflow-hidden">
          <div className="flex items-center gap-4 z-10">
            <div className="w-16 h-16 rounded-2xl bg-amber-500 text-white font-black text-2xl flex items-center justify-center shadow-lg shrink-0">
              {user.avatarUrl ? (
                <img src={user.avatarUrl} alt={user.fullName} className="w-full h-full object-cover rounded-2xl" />
              ) : (
                <span>{user.fullName ? user.fullName.charAt(0).toUpperCase() : 'S'}</span>
              )}
            </div>

            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black uppercase tracking-wider">
                  CỬA HÀNG CỦA TÔI
                </span>
                {user.isVerified && <ShieldCheck className="w-4 h-4 text-emerald-400" />}
              </div>
              <h1 className="text-xl sm:text-2xl font-black">{user.fullName} (Gian hàng Tech)</h1>
              <p className="text-xs text-slate-400 font-medium flex items-center gap-2">
                <span>SĐT: {user.phone || 'Chưa cập nhật'}</span>
                <span>•</span>
                <span>Khu vực: {user.city || 'Hà Nội'}</span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 z-10 shrink-0">
            <Link
              href={`/shops/${user.id}`}
              className="px-4 py-2.5 bg-white/10 hover:bg-white/20 backdrop-blur-md text-white font-bold text-xs rounded-2xl transition flex items-center gap-1.5 border border-white/10"
            >
              <ExternalLink className="w-4 h-4 text-amber-400" />
              <span>Xem Gian Hàng Công Khai</span>
            </Link>

            <Link
              href="/listings/create"
              className="px-5 py-2.5 bg-cyan-600 hover:bg-cyan-500 text-white font-extrabold text-xs rounded-2xl shadow-lg shadow-cyan-600/30 transition flex items-center gap-1.5 transform active:scale-95"
            >
              <PlusCircle className="w-4 h-4" />
              <span>ĐĂNG TẤT CẢ TÂN TRANG</span>
            </Link>
          </div>
        </div>

        {actionSuccess && (
          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold flex items-center gap-2 shadow-sm">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{actionSuccess}</span>
          </div>
        )}

        {/* SHOP PERFORMANCE STATS CARDS */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-1">
            <div className="flex justify-between items-center text-slate-400">
              <span className="text-xs font-bold uppercase tracking-wider">Tổng sản phẩm</span>
              <Package className="w-4 h-4 text-cyan-600" />
            </div>
            <p className="text-2xl font-black text-slate-900">{totalListings}</p>
          </div>

          <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-1">
            <div className="flex justify-between items-center text-slate-400">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">Đang rao bán</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            </div>
            <p className="text-2xl font-black text-emerald-600">{activeCount}</p>
          </div>

          <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-1">
            <div className="flex justify-between items-center text-slate-400">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-600">Đã chốt bán</span>
              <Lock className="w-4 h-4 text-slate-600" />
            </div>
            <p className="text-2xl font-black text-slate-800">{soldCount}</p>
          </div>

          <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-1">
            <div className="flex justify-between items-center text-slate-400">
              <span className="text-xs font-bold uppercase tracking-wider">Lượt xem Shop</span>
              <Eye className="w-4 h-4 text-blue-600" />
            </div>
            <p className="text-2xl font-black text-blue-600">{totalViews}</p>
          </div>

          <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-1 col-span-2 sm:col-span-1">
            <div className="flex justify-between items-center text-slate-400">
              <span className="text-xs font-bold uppercase tracking-wider text-amber-700">Doanh thu chốt</span>
              <TrendingUp className="w-4 h-4 text-amber-600" />
            </div>
            <p className="text-lg font-black text-amber-600 truncate">{formatPrice(estimatedRevenue)}</p>
          </div>
        </div>

        {/* PRODUCT MANAGEMENT TABLE AREA */}
        <div className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200 shadow-xl space-y-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h2 className="text-base font-black text-slate-900 flex items-center gap-2">
                <Store className="w-5 h-5 text-amber-600" />
                <span>Quản Lý Tất Cả Sản Phẩm Của Cửa Hàng</span>
              </h2>
              <p className="text-xs text-slate-500">Chỉnh sửa giá, bật/tắt trạng thái rao bán và theo dõi lượt xem</p>
            </div>

            {/* Filter & Search Bar */}
            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
              <div className="relative flex-1 sm:w-64">
                <input
                  type="text"
                  placeholder="Tìm kiếm sản phẩm trong shop..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:border-cyan-600"
                />
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              </div>

              <div className="flex gap-1 bg-slate-100 p-1 rounded-xl">
                {(['ALL', 'ACTIVE', 'SOLD', 'HIDDEN'] as const).map((st) => (
                  <button
                    key={st}
                    onClick={() => setStatusFilter(st)}
                    className={`px-3 py-1 rounded-lg text-[11px] font-bold transition ${
                      statusFilter === st ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {st === 'ALL' ? 'Tất cả' : st === 'ACTIVE' ? 'Đang bán' : st === 'SOLD' ? 'Đã bán' : 'Ẩn'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* TABLE OF PRODUCTS */}
          {loading ? (
            <div className="p-16 text-center text-slate-500 text-xs font-semibold flex items-center justify-center gap-2">
              <Loader2 className="w-5 h-5 text-cyan-600 animate-spin" /> Đang tải danh sách sản phẩm cửa hàng...
            </div>
          ) : filteredListings.length === 0 ? (
            <div className="p-12 text-center text-slate-400 text-xs font-bold bg-slate-50 rounded-2xl border border-slate-200">
              Không có sản phẩm nào phù hợp. Hãy nhấn nút "Đăng tin bán mới" phía trên!
            </div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-slate-200">
              <table className="w-full text-left text-xs text-slate-700">
                <thead className="bg-slate-100 font-bold text-slate-900 uppercase text-[11px] border-b border-slate-200">
                  <tr>
                    <th className="p-3.5">Hình ảnh & Sản phẩm</th>
                    <th className="p-3.5">Giá bán</th>
                    <th className="p-3.5">Tình trạng</th>
                    <th className="p-3.5">Lượt xem</th>
                    <th className="p-3.5">Trạng thái</th>
                    <th className="p-3.5 text-right">Thao tác Shop</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {filteredListings.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/80 transition">
                      <td className="p-3.5 flex items-center gap-3">
                        <div className="w-12 h-12 rounded-xl bg-slate-100 border border-slate-200 overflow-hidden shrink-0">
                          <img
                            src={item.primaryImageUrl || 'https://images.unsplash.com/photo-1587202372775-e229f172b9d7?auto=format&fit=crop&w=200&q=80'}
                            alt={item.title}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div>
                          <Link href={`/listings/${item.id}`} className="font-bold text-slate-900 hover:text-cyan-600 line-clamp-1">
                            {item.title}
                          </Link>
                          <div className="text-[10px] text-slate-400 font-semibold">{item.categoryName} • {item.city}</div>
                        </div>
                      </td>

                      <td className="p-3.5 font-extrabold text-cyan-700">{formatPrice(item.price)}</td>

                      <td className="p-3.5 font-bold text-slate-800">{item.itemCondition}</td>

                      <td className="p-3.5 font-mono text-slate-600">{item.viewCount || 0} lượt xem</td>

                      <td className="p-3.5">
                        {item.status === 'ACTIVE' && (
                          <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-bold">
                            Đang rao bán ✅
                          </span>
                        )}
                        {item.status === 'SOLD' && (
                          <span className="px-2.5 py-0.5 rounded-full bg-slate-100 border border-slate-300 text-slate-700 text-[10px] font-bold">
                            Đã bán 🔒
                          </span>
                        )}
                        {item.status === 'HIDDEN' && (
                          <span className="px-2.5 py-0.5 rounded-full bg-rose-50 border border-rose-200 text-rose-700 text-[10px] font-bold">
                            Đã ẩn 👁️
                          </span>
                        )}
                      </td>

                      <td className="p-3.5 text-right space-x-1.5">
                        <button
                          onClick={() => handleOpenEdit(item)}
                          className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold rounded-lg text-[11px]"
                          title="Chỉnh sửa"
                        >
                          <Edit className="w-3.5 h-3.5 inline mr-1" /> Sửa
                        </button>

                        <button
                          onClick={() => handleUpdateStatus(item.id, item.status === 'ACTIVE' ? 'SOLD' : 'ACTIVE')}
                          className="px-2 py-1 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-lg text-[11px]"
                          title="Đổi trạng thái"
                        >
                          {item.status === 'ACTIVE' ? 'Chốt bán' : 'Mở lại'}
                        </button>

                        <button
                          onClick={() => handleDeleteListing(item.id)}
                          className="px-2 py-1 bg-rose-50 hover:bg-rose-100 text-rose-600 font-bold rounded-lg text-[11px] border border-rose-200"
                          title="Xóa tin"
                        >
                          <Trash2 className="w-3.5 h-3.5 inline" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* QUICK EDIT MODAL */}
      {editingItem && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-3xl p-6 sm:p-8 shadow-2xl space-y-5 border border-slate-200 relative text-slate-900">
            <button onClick={() => setEditingItem(null)} className="absolute top-4 right-4 p-1 text-slate-400 hover:text-slate-600">
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2 text-cyan-700 font-black text-lg">
              <Edit className="w-6 h-6 text-cyan-600" />
              <span>Chỉnh sửa thông tin sản phẩm</span>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-4 text-xs">
              <div className="space-y-1">
                <label className="font-bold text-slate-700">Tiêu đề bài đăng *</label>
                <input
                  type="text"
                  required
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl font-bold text-xs"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700">Giá bán (VNĐ) *</label>
                <input
                  type="number"
                  required
                  value={editPrice}
                  onChange={(e) => setEditPrice(Number(e.target.value))}
                  className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl font-bold text-xs"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700">Tình trạng *</label>
                <select
                  value={editCondition}
                  onChange={(e) => setEditCondition(e.target.value)}
                  className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl font-bold text-xs"
                >
                  <option value="NEW">Mới 100% Fullbox</option>
                  <option value="LIKE_NEW">Likenew 99% Cực mới</option>
                  <option value="GOOD">Tốt (90-95%) Đang dùng</option>
                  <option value="FAIR">Bình thường (80%) Trầy xước</option>
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setEditingItem(null)} className="px-4 py-2 bg-slate-100 text-slate-700 font-bold rounded-xl">
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="px-5 py-2 bg-cyan-600 hover:bg-cyan-500 text-white font-extrabold rounded-xl shadow-md"
                >
                  {savingEdit ? 'Đang lưu...' : 'Lưu thay đổi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
