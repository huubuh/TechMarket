'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { Search, Filter, Tag, MapPin, Clock, ArrowRight, Loader2, RefreshCw } from 'lucide-react';
import { fetchApi } from '@/lib/api';

interface ListingItem {
  id: string;
  title: string;
  price: number;
  itemCondition: string;
  listingType: string;
  primaryImageUrl?: string;
  categoryName: string;
  categorySlug: string;
  sellerName: string;
  city: string;
  viewCount: number;
  createdAt: string;
}

interface PagedData {
  content: ListingItem[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  last: boolean;
}

export default function BrowseListingsPage() {
  const [listings, setListings] = useState<ListingItem[]>([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  // Filters state
  const [search, setSearch] = useState('');
  const [listingType, setListingType] = useState('');
  const [itemCondition, setItemCondition] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [city, setCity] = useState('');

  const fetchListings = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.append('page', page.toString());
      params.append('size', '12');
      if (search) params.append('search', search);
      if (listingType) params.append('listingType', listingType);
      if (itemCondition) params.append('itemCondition', itemCondition);
      if (minPrice) params.append('minPrice', minPrice);
      if (maxPrice) params.append('maxPrice', maxPrice);
      if (city) params.append('city', city);

      const res = await fetchApi<PagedData>(`/listings?${params.toString()}`);
      if (res.success && res.data) {
        setListings(res.data.content);
        setTotalPages(res.data.totalPages);
      }
    } catch {
      // Ignore network error in fallback
    } finally {
      setLoading(false);
    }
  }, [page, search, listingType, itemCondition, minPrice, maxPrice, city]);

  useEffect(() => {
    fetchListings();
  }, [fetchListings]);

  const handleReset = () => {
    setSearch('');
    setListingType('');
    setItemCondition('');
    setMinPrice('');
    setMaxPrice('');
    setCity('');
    setPage(0);
  };

  const formatPrice = (p: number) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(p);
  };

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-200 pb-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Sàn Linh Kiện Máy Tính
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Khám phá và đăng bài tìm mua hoặc thanh lý linh kiện PC uy tín trên toàn quốc
            </p>
          </div>
          <Link
            href="/listings/create"
            className="px-5 py-2.5 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-bold text-sm rounded-xl shadow-lg shadow-cyan-600/20 transition flex items-center gap-2"
          >
            <span>+ Đăng tin mới</span>
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Filters Sidebar */}
          <div className="lg:col-span-3 space-y-6">
            <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-5">
              <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Filter className="w-4 h-4 text-cyan-600" />
                  <span>Bộ lọc tìm kiếm</span>
                </h2>
                <button onClick={handleReset} className="text-xs font-semibold text-slate-500 hover:text-cyan-600 flex items-center gap-1">
                  <RefreshCw className="w-3 h-3" /> Đặt lại
                </button>
              </div>

              {/* Keyword Search */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">Từ khóa</label>
                <div className="relative">
                  <input
                    type="text"
                    placeholder="VGA, RTX 3060, i5 12400F..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-900 placeholder-slate-400 focus:outline-none focus:border-cyan-600 focus:bg-white"
                  />
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                </div>
              </div>

              {/* Listing Type */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">Nhu cầu</label>
                <select
                  value={listingType}
                  onChange={(e) => setListingType(e.target.value)}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:border-cyan-600 focus:bg-white"
                >
                  <option value="">Tất cả nhu cầu</option>
                  <option value="SELL">Cần bán (Seller)</option>
                  <option value="BUY">Cần mua (Buyer)</option>
                </select>
              </div>

              {/* Condition */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">Tình trạng</label>
                <select
                  value={itemCondition}
                  onChange={(e) => setItemCondition(e.target.value)}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:border-cyan-600 focus:bg-white"
                >
                  <option value="">Tất cả tình trạng</option>
                  <option value="NEW">Mới 100%</option>
                  <option value="LIKE_NEW">Như mới (99%)</option>
                  <option value="GOOD">Tốt (90%)</option>
                  <option value="FAIR">Khá</option>
                </select>
              </div>

              {/* Price Range */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">Khoảng giá (VNĐ)</label>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    placeholder="Từ"
                    value={minPrice}
                    onChange={(e) => setMinPrice(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:border-cyan-600 focus:bg-white"
                  />
                  <input
                    type="number"
                    placeholder="Đến"
                    value={maxPrice}
                    onChange={(e) => setMaxPrice(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:border-cyan-600 focus:bg-white"
                  />
                </div>
              </div>

              {/* City */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">Khu vực</label>
                <select
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:border-cyan-600 focus:bg-white"
                >
                  <option value="">Tất cả khu vực</option>
                  <option value="Hà Nội">Hà Nội</option>
                  <option value="TP. Hồ Chí Minh">TP. Hồ Chí Minh</option>
                  <option value="Đà Nẵng">Đà Nẵng</option>
                  <option value="Hải Phòng">Hải Phòng</option>
                  <option value="Cần Thơ">Cần Thơ</option>
                </select>
              </div>
            </div>
          </div>

          {/* Listings Grid */}
          <div className="lg:col-span-9 space-y-6">
            {loading ? (
              <div className="flex flex-col items-center justify-center py-20 text-slate-400 space-y-3">
                <Loader2 className="w-8 h-8 text-cyan-600 animate-spin" />
                <p className="text-xs font-medium">Đang tải danh sách bài đăng...</p>
              </div>
            ) : listings.length === 0 ? (
              <div className="p-12 text-center rounded-2xl bg-white border border-slate-200 shadow-sm space-y-3">
                <p className="text-sm font-bold text-slate-800">Không tìm thấy bài đăng nào phù hợp.</p>
                <p className="text-xs text-slate-500">Thử thay đổi bộ lọc hoặc từ khóa tìm kiếm của bạn.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {listings.map((item) => (
                  <Link
                    key={item.id}
                    href={`/listings/${item.id}`}
                    className="rounded-2xl bg-white border border-slate-200 hover:border-cyan-400 hover:shadow-lg transition overflow-hidden group flex flex-col"
                  >
                    <div className="h-48 bg-slate-100 relative overflow-hidden">
                      {/* eslint-disable-next-html-element-suppression */}
                      <img
                        src={
                          item.primaryImageUrl ||
                          'https://images.unsplash.com/photo-1587202372775-e229f172b9d7?auto=format&fit=crop&w=600&q=80'
                        }
                        alt={item.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                      />
                      <span
                        className={`absolute top-3 left-3 px-3 py-1 rounded-full text-[10px] font-extrabold text-white shadow-md uppercase tracking-wider ${
                          item.listingType === 'SELL' ? 'bg-cyan-600' : 'bg-amber-500'
                        }`}
                      >
                        {item.listingType === 'SELL' ? 'CẦN BÁN' : 'CẦN MUA'}
                      </span>
                    </div>

                    <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                      <div className="space-y-2">
                        <div className="flex items-center gap-2 text-xs font-semibold text-cyan-600">
                          <Tag className="w-3.5 h-3.5" />
                          <span>{item.categoryName}</span>
                        </div>
                        <h3 className="text-sm font-bold text-slate-900 line-clamp-2 group-hover:text-cyan-600 transition">
                          {item.title}
                        </h3>
                      </div>

                      <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                        <div className="text-base font-extrabold text-cyan-600">{formatPrice(item.price)}</div>
                        <div className="flex items-center gap-1 text-[11px] font-medium text-slate-500">
                          <MapPin className="w-3.5 h-3.5 text-slate-400" />
                          <span>{item.city || 'Toàn quốc'}</span>
                        </div>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex justify-center gap-2 pt-4">
                <button
                  disabled={page === 0}
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  className="px-4 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                >
                  Trang trước
                </button>
                <span className="px-4 py-2 text-xs font-bold text-slate-500 flex items-center">
                  Trang {page + 1} / {totalPages}
                </span>
                <button
                  disabled={page + 1 >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="px-4 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                >
                  Trang sau
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
