'use client';

import { useState, useEffect, use } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  MapPin,
  Clock,
  ShieldCheck,
  MessageSquare,
  Phone,
  User as UserIcon,
  Tag,
  Cpu,
  Share2,
  Heart,
  Loader2,
} from 'lucide-react';
import { fetchApi } from '@/lib/api';

interface ListingDetail {
  id: string;
  title: string;
  description: string;
  price: number;
  itemCondition: string;
  listingType: string;
  status: string;
  specifications?: Record<string, any>;
  city: string;
  viewCount: number;
  createdAt: string;
  category: {
    id: number;
    name: string;
    slug: string;
  };
  seller: {
    id: string;
    fullName: string;
    avatarUrl?: string;
    phone?: string;
    city?: string;
    isVerified: boolean;
    joinedAt: string;
  };
  images: Array<{
    id: string;
    url: string;
    isPrimary: boolean;
  }>;
}

export default function ListingDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);

  const [listing, setListing] = useState<ListingDetail | null>(null);
  const [activeImage, setActiveImage] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchDetail();
  }, [id]);

  const fetchDetail = async () => {
    setLoading(true);
    try {
      const res = await fetchApi<ListingDetail>(`/listings/${id}`);
      if (res.success && res.data) {
        setListing(res.data);
        if (res.data.images && res.data.images.length > 0) {
          const primary = res.data.images.find((img) => img.isPrimary);
          setActiveImage(primary ? primary.url : res.data.images[0].url);
        }
      }
    } catch {
      setError('Không tìm thấy bài đăng hoặc bài đăng đã bị gỡ.');
    } finally {
      setLoading(false);
    }
  };

  const formatPrice = (p: number) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(p);
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-3 text-slate-400">
        <Loader2 className="w-8 h-8 text-cyan-400 animate-spin" />
        <p className="text-xs">Đang tải thông tin linh kiện...</p>
      </div>
    );
  }

  if (error || !listing) {
    return (
      <div className="max-w-xl mx-auto my-16 p-8 rounded-2xl bg-slate-900 border border-slate-800 text-center space-y-4">
        <p className="text-sm text-rose-400 font-semibold">{error || 'Bài đăng không tồn tại.'}</p>
        <Link href="/listings" className="inline-block px-4 py-2 bg-slate-800 hover:bg-slate-700 text-xs text-white rounded-xl">
          Quay lại chợ linh kiện
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex items-center justify-between">
        <Link href="/listings" className="flex items-center gap-2 text-xs font-semibold text-slate-400 hover:text-cyan-400 transition">
          <ArrowLeft className="w-4 h-4" /> Quay lại danh sách
        </Link>
        <div className="flex gap-2">
          <button className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:text-rose-400 transition">
            <Heart className="w-4 h-4" />
          </button>
          <button className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-400 hover:text-cyan-400 transition">
            <Share2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Gallery & Spec Details */}
        <div className="lg:col-span-8 space-y-6">
          {/* Main Image & Gallery */}
          <div className="space-y-3">
            <div className="h-96 sm:h-[450px] bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden relative">
              {/* eslint-disable-next-html-element-suppression */}
              <img
                src={
                  activeImage ||
                  'https://images.unsplash.com/photo-1587202372775-e229f172b9d7?auto=format&fit=crop&w=800&q=80'
                }
                alt={listing.title}
                className="w-full h-full object-contain"
              />
              <span
                className={`absolute top-4 left-4 px-3 py-1 rounded-full text-xs font-bold text-white shadow-md ${
                  listing.listingType === 'SELL' ? 'bg-cyan-600' : 'bg-purple-600'
                }`}
              >
                {listing.listingType === 'SELL' ? 'CẦN BÁN' : 'CẦN MUA'}
              </span>
            </div>

            {/* Thumbnails */}
            {listing.images && listing.images.length > 1 && (
              <div className="flex gap-3 overflow-x-auto pb-2">
                {listing.images.map((img) => (
                  <button
                    key={img.id}
                    onClick={() => setActiveImage(img.url)}
                    className={`w-20 h-20 rounded-xl overflow-hidden border-2 transition shrink-0 ${
                      activeImage === img.url ? 'border-cyan-400 scale-95' : 'border-slate-800 hover:border-slate-600'
                    }`}
                  >
                    {/* eslint-disable-next-html-element-suppression */}
                    <img src={img.url} alt="thumbnail" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Description */}
          <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
            <h2 className="text-base font-bold text-white border-b border-slate-800 pb-3">Mô tả sản phẩm</h2>
            <p className="text-sm text-slate-300 whitespace-pre-line leading-relaxed">{listing.description}</p>
          </div>

          {/* Dynamic Specifications */}
          {listing.specifications && Object.keys(listing.specifications).length > 0 && (
            <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
              <h2 className="text-base font-bold text-white flex items-center gap-2 border-b border-slate-800 pb-3">
                <Cpu className="w-5 h-5 text-cyan-400" />
                <span>Thông số kỹ thuật chi tiết</span>
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                {Object.entries(listing.specifications).map(([k, v]) => (
                  <div key={k} className="p-3 rounded-xl bg-slate-800/60 border border-slate-700/50 flex justify-between">
                    <span className="text-slate-400 capitalize">{k.replace('_', ' ')}:</span>
                    <span className="font-semibold text-white">{String(v)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Info Sidebar & Seller Card */}
        <div className="lg:col-span-4 space-y-6">
          {/* Main Info */}
          <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-5 shadow-xl">
            <div className="space-y-2">
              <span className="text-xs font-semibold text-cyan-400 uppercase tracking-wider">{listing.category.name}</span>
              <h1 className="text-xl font-bold text-white leading-snug">{listing.title}</h1>
              <div className="text-2xl font-black text-cyan-400 pt-1">{formatPrice(listing.price)}</div>
            </div>

            <div className="space-y-2 pt-2 border-t border-slate-800 text-xs text-slate-300">
              <div className="flex justify-between py-1 border-b border-slate-800/60">
                <span className="text-slate-400">Tình trạng:</span>
                <span className="font-semibold text-white">{listing.itemCondition}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-800/60">
                <span className="text-slate-400">Khu vực:</span>
                <span className="font-semibold text-white flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-cyan-400" /> {listing.city || 'Toàn quốc'}
                </span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-400">Lượt xem:</span>
                <span className="font-semibold text-white">{listing.viewCount} lượt</span>
              </div>
            </div>

            {/* Chat Action */}
            <div className="space-y-2 pt-2">
              <Link
                href={`/chat?sellerId=${listing.seller.id}&listingId=${listing.id}`}
                className="w-full py-3 bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-sm rounded-xl shadow-lg shadow-cyan-600/30 flex items-center justify-center gap-2 transition"
              >
                <MessageSquare className="w-4 h-4" />
                <span>Chat đàm phán với người bán</span>
              </Link>
            </div>
          </div>

          {/* Seller Card */}
          <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Thông tin người đăng</h3>
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-cyan-600/30 border border-cyan-500 flex items-center justify-center font-bold text-cyan-300 text-lg">
                {listing.seller.fullName ? listing.seller.fullName.charAt(0).toUpperCase() : 'U'}
              </div>
              <div>
                <div className="text-sm font-bold text-white flex items-center gap-1.5">
                  <span>{listing.seller.fullName}</span>
                  {listing.seller.isVerified && <ShieldCheck className="w-4 h-4 text-emerald-400" />}
                </div>
                <div className="text-xs text-slate-400">Tham gia từ {new Date(listing.seller.joinedAt).toLocaleDateString('vi-VN')}</div>
              </div>
            </div>

            {listing.seller.phone && (
              <a
                href={`tel:${listing.seller.phone}`}
                className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-semibold rounded-xl flex items-center justify-center gap-2 transition"
              >
                <Phone className="w-4 h-4 text-cyan-400" />
                <span>Gọi điện: {listing.seller.phone}</span>
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
