'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Store, Search, Star, MapPin, Package, ShieldCheck, ArrowRight, Loader2, Cpu } from 'lucide-react';
import { fetchApi } from '@/lib/api';

interface ShopItem {
  id: string;
  shopName: string;
  ownerFullName: string;
  avatarUrl: string;
  phone: string;
  city: string;
  district: string;
  bio: string;
  averageRating: number;
  totalReviews: number;
  totalProducts: number;
  isVerified: boolean;
  createdAt: string;
}

export default function ShopDirectoryPage() {
  const [shops, setShops] = useState<ShopItem[]>([]);
  const [keyword, setKeyword] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchShops();
  }, []);

  const fetchShops = async (searchKeyword = '') => {
    setLoading(true);
    try {
      const url = searchKeyword ? `/shops?keyword=${encodeURIComponent(searchKeyword)}` : '/shops';
      const res = await fetchApi<{ content: ShopItem[] }>(url);
      if (res.success && res.data?.content) {
        setShops(res.data.content);
      }
    } catch {
      // Ignore shop load failure
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchShops(keyword);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header */}
        <div className="text-center space-y-3 max-w-2xl mx-auto">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-amber-500 to-orange-500 text-white flex items-center justify-center mx-auto shadow-lg shadow-amber-500/20">
            <Store className="w-7 h-7" />
          </div>
          <h1 className="text-3xl font-black text-slate-900">Danh bạ Gian hàng Linh kiện PC Verified</h1>
          <p className="text-xs text-slate-500">
            Khám phá các Cửa hàng & Seller uy tín đã qua xác minh CCCD, tự do xem danh mục và đánh giá từ cộng đồng người mua.
          </p>

          {/* Search Box */}
          <form onSubmit={handleSearch} className="flex gap-2 max-w-md mx-auto pt-2">
            <div className="relative flex-1">
              <input
                type="text"
                placeholder="Tìm tên cửa hàng, người bán, thành phố..."
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                className="w-full pl-9 pr-4 py-2.5 bg-white border border-slate-300 rounded-full text-xs text-slate-900 focus:outline-none focus:border-amber-500 shadow-sm transition"
              />
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            </div>
            <button
              type="submit"
              className="px-5 py-2.5 bg-amber-500 hover:bg-amber-400 text-white text-xs font-bold rounded-full shadow-md transition"
            >
              Tìm kiếm
            </button>
          </form>
        </div>

        {/* Shop Grid */}
        {loading ? (
          <div className="p-16 text-center text-slate-500 text-xs font-semibold flex items-center justify-center gap-2">
            <Loader2 className="w-5 h-5 text-amber-500 animate-spin" /> Đang tải danh sách cửa hàng...
          </div>
        ) : shops.length === 0 ? (
          <div className="p-16 text-center bg-white rounded-3xl border border-slate-200 shadow-sm text-slate-500 text-xs">
            Chưa có gian hàng nào phù hợp với tìm kiếm của bạn.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {shops.map((shop) => (
              <Link
                key={shop.id}
                href={`/shops/${shop.id}`}
                className="group rounded-3xl bg-white border border-slate-200 p-6 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col justify-between space-y-4 hover:-translate-y-1"
              >
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="w-14 h-14 rounded-2xl bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center font-bold text-xl overflow-hidden shrink-0 shadow-inner">
                      {shop.avatarUrl ? (
                        <img src={shop.avatarUrl} alt={shop.shopName} className="w-full h-full object-cover" />
                      ) : (
                        <span>{shop.shopName ? shop.shopName.charAt(0).toUpperCase() : 'S'}</span>
                      )}
                    </div>

                    <div className="space-y-0.5 overflow-hidden">
                      <div className="flex items-center gap-1">
                        <h3 className="font-extrabold text-sm text-slate-900 group-hover:text-amber-600 transition truncate">
                          {shop.shopName}
                        </h3>
                        {shop.isVerified && <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />}
                      </div>
                      <p className="text-[11px] text-slate-500 truncate">Chủ shop: {shop.ownerFullName}</p>
                      <div className="flex items-center gap-1 text-[11px] text-amber-600 font-bold">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        <span>{shop.averageRating.toFixed(1)}</span>
                        <span className="text-slate-400 font-normal">({shop.totalReviews} đánh giá)</span>
                      </div>
                    </div>
                  </div>

                  <p className="text-xs text-slate-600 line-clamp-2 italic bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                    {shop.bio || 'Chuyên mua bán linh kiện PC cũ & mới chính hãng, bao test uy tín.'}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                  <span className="flex items-center gap-1 font-semibold text-slate-700">
                    <Package className="w-3.5 h-3.5 text-amber-500" /> {shop.totalProducts} tin bán
                  </span>
                  <span className="flex items-center gap-1 font-semibold text-slate-600">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" /> {shop.city || 'Toàn quốc'}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
