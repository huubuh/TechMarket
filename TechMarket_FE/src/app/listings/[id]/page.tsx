'use client';

import { useState, useEffect, use } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  MapPin,
  ShieldCheck,
  MessageSquare,
  Phone,
  Cpu,
  Share2,
  Heart,
  Loader2,
  AlertTriangle,
  Flag,
  CheckCircle2,
  X,
} from 'lucide-react';
import { fetchApi } from '@/lib/api';
import { useAuthStore } from '@/stores/authStore';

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
  const { isAuthenticated } = useAuthStore();

  const [listing, setListing] = useState<ListingDetail | null>(null);
  const [activeImage, setActiveImage] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Report Modal State
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportReason, setReportReason] = useState('SCAM_FRAUD');
  const [reportDescription, setReportDescription] = useState('');
  const [submittingReport, setSubmittingReport] = useState(false);
  const [reportSuccess, setReportSuccess] = useState<string | null>(null);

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

  const handleSendReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) {
      alert('Vui lòng đăng nhập để gửi báo cáo vi phạm.');
      return;
    }

    setSubmittingReport(true);
    setReportSuccess(null);

    try {
      const res = await fetchApi<void>('/reports', {
        method: 'POST',
        body: JSON.stringify({
          listingId: listing?.id,
          sellerId: listing?.seller.id,
          reason: reportReason,
          description: reportDescription,
        }),
      });

      if (res.success) {
        setReportSuccess('Đã gửi báo cáo vi phạm đến Ban Quản Trị. Cảm ơn sự hỗ trợ của bạn!');
        setTimeout(() => {
          setShowReportModal(false);
          setReportSuccess(null);
          setReportDescription('');
        }, 1800);
      }
    } catch {
      alert('Gửi báo cáo thất bại.');
    } finally {
      setSubmittingReport(false);
    }
  };

  const formatPrice = (p: number) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(p);
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-3 text-slate-400">
        <Loader2 className="w-8 h-8 text-cyan-600 animate-spin" />
        <p className="text-xs font-semibold text-slate-600">Đang tải thông tin linh kiện...</p>
      </div>
    );
  }

  if (error || !listing) {
    return (
      <div className="max-w-xl mx-auto my-16 p-8 rounded-3xl bg-white border border-slate-200 shadow-xl text-center space-y-4">
        <p className="text-sm text-rose-600 font-semibold">{error || 'Bài đăng không tồn tại.'}</p>
        <Link href="/listings" className="inline-block px-4 py-2 bg-slate-900 text-xs text-white font-bold rounded-xl">
          Quay lại chợ linh kiện
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 text-slate-900">
      <div className="flex items-center justify-between">
        <Link href="/listings" className="flex items-center gap-2 text-xs font-bold text-slate-600 hover:text-cyan-600 transition">
          <ArrowLeft className="w-4 h-4" /> Quay lại danh sách
        </Link>
        <div className="flex gap-2">
          <button
            onClick={() => setShowReportModal(true)}
            className="p-2 rounded-xl bg-white border border-rose-200 text-rose-600 hover:bg-rose-50 transition flex items-center gap-1.5 text-xs font-bold shadow-sm"
            title="Tố cáo bài đăng vi phạm"
          >
            <Flag className="w-4 h-4 text-rose-600" />
            <span className="hidden sm:inline">Tố cáo vi phạm</span>
          </button>
          <button className="p-2 rounded-xl bg-white border border-slate-200 text-slate-500 hover:text-rose-600 transition shadow-sm">
            <Heart className="w-4 h-4" />
          </button>
          <button className="p-2 rounded-xl bg-white border border-slate-200 text-slate-500 hover:text-cyan-600 transition shadow-sm">
            <Share2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Gallery & Spec Details */}
        <div className="lg:col-span-8 space-y-6">
          {/* Main Image & Gallery */}
          <div className="space-y-3">
            <div className="h-96 sm:h-[450px] bg-white rounded-3xl border border-slate-200 overflow-hidden relative shadow-md">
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
                      activeImage === img.url ? 'border-cyan-600 scale-95' : 'border-slate-200 hover:border-slate-400'
                    }`}
                  >
                    <img src={img.url} alt="thumbnail" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Description */}
          <div className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200 shadow-md space-y-4">
            <h2 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3">Mô tả sản phẩm</h2>
            <p className="text-sm text-slate-700 whitespace-pre-line leading-relaxed">{listing.description}</p>
          </div>

          {/* Dynamic Specifications */}
          {listing.specifications && Object.keys(listing.specifications).length > 0 && (
            <div className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200 shadow-md space-y-4">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
                <Cpu className="w-5 h-5 text-cyan-600" />
                <span>Thông số kỹ thuật chi tiết</span>
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                {Object.entries(listing.specifications).map(([k, v]) => (
                  <div key={k} className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex justify-between">
                    <span className="text-slate-500 capitalize">{k.replace('_', ' ')}:</span>
                    <span className="font-semibold text-slate-900">{String(v)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right Info Sidebar & Seller Card */}
        <div className="lg:col-span-4 space-y-6">
          {/* Main Info */}
          <div className="p-6 rounded-3xl bg-white border border-slate-200 space-y-5 shadow-xl">
            <div className="space-y-2">
              <span className="text-xs font-bold text-cyan-600 uppercase tracking-wider">{listing.category.name}</span>
              <h1 className="text-xl font-extrabold text-slate-900 leading-snug">{listing.title}</h1>
              <div className="text-2xl font-black text-cyan-700 pt-1">{formatPrice(listing.price)}</div>
            </div>

            <div className="space-y-2 pt-2 border-t border-slate-100 text-xs text-slate-700">
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Tình trạng:</span>
                <span className="font-semibold text-slate-900">{listing.itemCondition}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100">
                <span className="text-slate-500">Khu vực:</span>
                <span className="font-semibold text-slate-900 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-cyan-600" /> {listing.city || 'Toàn quốc'}
                </span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-500">Lượt xem:</span>
                <span className="font-semibold text-slate-900">{listing.viewCount} lượt</span>
              </div>
            </div>

            {/* Chat Action */}
            <div className="space-y-2 pt-2">
              <Link
                href={`/chat?sellerId=${listing.seller.id}&listingId=${listing.id}`}
                className="w-full py-3.5 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-bold text-sm rounded-xl shadow-lg shadow-cyan-600/30 flex items-center justify-center gap-2 transition"
              >
                <MessageSquare className="w-4 h-4" />
                <span>Chat đàm phán với người bán</span>
              </Link>
            </div>
          </div>

          {/* Seller Card */}
          <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-lg space-y-4">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Thông tin người bán</h3>
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-cyan-50 border border-cyan-300 flex items-center justify-center font-bold text-cyan-700 text-lg shadow-sm">
                {listing.seller.fullName ? listing.seller.fullName.charAt(0).toUpperCase() : 'U'}
              </div>
              <div>
                <div className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                  <span>{listing.seller.fullName}</span>
                  {listing.seller.isVerified && <ShieldCheck className="w-4 h-4 text-emerald-600" />}
                </div>
                <div className="text-xs text-slate-500">Tham gia từ {new Date(listing.seller.joinedAt).toLocaleDateString('vi-VN')}</div>
              </div>
            </div>

            {listing.seller.phone && (
              <a
                href={`tel:${listing.seller.phone}`}
                className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-800 text-xs font-bold rounded-xl flex items-center justify-center gap-2 transition"
              >
                <Phone className="w-4 h-4 text-cyan-600" />
                <span>Gọi điện: {listing.seller.phone}</span>
              </a>
            )}
          </div>
        </div>
      </div>

      {/* REPORT MODAL */}
      {showReportModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-3xl p-6 sm:p-8 shadow-2xl space-y-5 border border-slate-200 relative">
            <button
              onClick={() => setShowReportModal(false)}
              className="absolute top-4 right-4 p-1 text-slate-400 hover:text-slate-600"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2 text-rose-600 font-bold text-lg">
              <AlertTriangle className="w-6 h-6" />
              <span>Tố cáo bài đăng vi phạm</span>
            </div>

            {reportSuccess ? (
              <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl text-emerald-700 text-xs font-bold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{reportSuccess}</span>
              </div>
            ) : (
              <form onSubmit={handleSendReport} className="space-y-4 text-xs">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Lý do tố cáo *</label>
                  <select
                    value={reportReason}
                    onChange={(e) => setReportReason(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none"
                  >
                    <option value="SCAM_FRAUD">Lừa đảo / Yêu cầu cọc trước rồi bùng</option>
                    <option value="FAKE_HARDWARE">Linh kiện giả / Hàng hỏng hóc không đúng mô tả</option>
                    <option value="MISLEADING_PRICE">Giá ảo / Spam tin đăng liên tục</option>
                    <option value="SPAM_OTHER">Lý do vi phạm khác</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Mô tả chi tiết vi phạm *</label>
                  <textarea
                    rows={4}
                    required
                    placeholder="Mô tả sự việc (VD: Đã chuyển cọc nhưng người bán chặn số...)"
                    value={reportDescription}
                    onChange={(e) => setReportDescription(e.target.value)}
                    className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-none"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowReportModal(false)}
                    className="px-4 py-2 bg-slate-100 text-slate-700 font-bold rounded-xl"
                  >
                    Hủy bỏ
                  </button>
                  <button
                    type="submit"
                    disabled={submittingReport}
                    className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white font-bold rounded-xl shadow-md transition"
                  >
                    {submittingReport ? 'Đang gửi...' : 'Gửi tố cáo ngay'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
