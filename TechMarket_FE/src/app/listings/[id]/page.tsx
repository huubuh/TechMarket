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
  Truck,
  Wrench,
  Tag,
  Building,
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

  const specs = listing.specifications || {};

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 text-slate-900">
      {/* Header Bar */}
      <div className="flex items-center justify-between">
        <Link href="/listings" className="flex items-center gap-2 text-xs font-bold text-slate-600 hover:text-cyan-600 transition">
          <ArrowLeft className="w-4 h-4" /> Quay lại danh sách linh kiện
        </Link>
        <div className="flex gap-2">
          <button
            onClick={() => setShowReportModal(true)}
            className="p-2.5 rounded-xl bg-white border border-rose-200 text-rose-600 hover:bg-rose-50 transition flex items-center gap-1.5 text-xs font-bold shadow-sm"
            title="Tố cáo bài đăng vi phạm"
          >
            <Flag className="w-4 h-4 text-rose-600" />
            <span className="hidden sm:inline">Tố cáo vi phạm</span>
          </button>
          <button className="p-2.5 rounded-xl bg-white border border-slate-200 text-slate-500 hover:text-rose-600 transition shadow-sm">
            <Heart className="w-4 h-4" />
          </button>
          <button className="p-2.5 rounded-xl bg-white border border-slate-200 text-slate-500 hover:text-cyan-600 transition shadow-sm">
            <Share2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Gallery & Spec Details */}
        <div className="lg:col-span-8 space-y-6">
          {/* Main Image Gallery */}
          <div className="space-y-3">
            <div className="h-96 sm:h-[480px] bg-slate-100 rounded-3xl border border-slate-200 overflow-hidden relative shadow-sm">
              <img
                src={
                  activeImage ||
                  'https://images.unsplash.com/photo-1587202372775-e229f172b9d7?auto=format&fit=crop&w=800&q=80'
                }
                alt={listing.title}
                className="w-full h-full object-contain"
              />
              <span
                className={`absolute top-4 left-4 px-3.5 py-1.5 rounded-full text-xs font-extrabold text-white shadow-md uppercase tracking-wider ${
                  listing.listingType === 'SELL' ? 'bg-cyan-600' : 'bg-amber-500'
                }`}
              >
                {listing.listingType === 'SELL' ? 'CẦN BÁN' : 'CẦN MUA'}
              </span>
            </div>

            {/* Thumbnails List */}
            {listing.images && listing.images.length > 1 && (
              <div className="flex gap-3 overflow-x-auto pb-2">
                {listing.images.map((img) => (
                  <button
                    key={img.id}
                    onClick={() => setActiveImage(img.url)}
                    className={`w-20 h-20 rounded-2xl overflow-hidden border-2 transition shrink-0 ${
                      activeImage === img.url ? 'border-cyan-600 scale-95 shadow-md' : 'border-slate-200 hover:border-slate-400'
                    }`}
                  >
                    <img src={img.url} alt="thumbnail" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Warranty & Guarantee Highlights Card */}
          <div className="p-6 rounded-3xl bg-gradient-to-br from-cyan-50/70 to-blue-50/70 border border-cyan-200/80 shadow-sm grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-cyan-600 text-white flex items-center justify-center shrink-0 shadow-md">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Bảo hành chính hãng</div>
                <div className="text-xs font-black text-slate-900">
                  {specs.warrantyText || specs.warrantyMonths ? String(specs.warrantyText || specs.warrantyMonths).replace('_MONTHS', ' Tháng') : 'Còn bảo hành chính hãng'}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-md">
                <Wrench className="w-5 h-5" />
              </div>
              <div>
                <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Chính sách bao test</div>
                <div className="text-xs font-black text-slate-900">
                  {specs.testDaysText || specs.testDays ? String(specs.testDaysText || specs.testDays).replace('_DAYS', ' Ngày 1 đổi 1') : 'Bao test 7 ngày'}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-md">
                <Building className="w-5 h-5" />
              </div>
              <div>
                <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Nhà phân phối</div>
                <div className="text-xs font-black text-slate-900 line-clamp-1">
                  {specs.distributor || 'Mai Hoàng / Viễn Sơn / SPC'}
                </div>
              </div>
            </div>
          </div>

          {/* Detailed Hardware Specifications Grid */}
          <div className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-4">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
              <Cpu className="w-5 h-5 text-cyan-600" />
              <span>Thông Số Kỹ Thuật Chi Tiết (Hardware Specs)</span>
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex justify-between">
                <span className="text-slate-500 font-semibold">Tình trạng:</span>
                <span className="font-extrabold text-slate-900">{listing.itemCondition}</span>
              </div>
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex justify-between">
                <span className="text-slate-500 font-semibold">Thương hiệu / Hãng:</span>
                <span className="font-extrabold text-slate-900">{specs.brand || 'Chính hãng'}</span>
              </div>
              {specs.vram && (
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex justify-between">
                  <span className="text-slate-500 font-semibold">Dung lượng VRAM:</span>
                  <span className="font-extrabold text-cyan-700">{specs.vram}</span>
                </div>
              )}
              {specs.socket && (
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex justify-between">
                  <span className="text-slate-500 font-semibold">Socket CPU:</span>
                  <span className="font-extrabold text-cyan-700">{specs.socket}</span>
                </div>
              )}
              {specs.storageCapacity && (
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex justify-between">
                  <span className="text-slate-500 font-semibold">Dung lượng ổ cứng/RAM:</span>
                  <span className="font-extrabold text-cyan-700">{specs.storageCapacity}</span>
                </div>
              )}
              {specs.busSpeed && (
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex justify-between">
                  <span className="text-slate-500 font-semibold">Bus / Chuẩn giao tiếp:</span>
                  <span className="font-extrabold text-slate-900">{specs.busSpeed}</span>
                </div>
              )}
            </div>
          </div>

          {/* Description Card */}
          <div className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-4">
            <h2 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3">Mô tả sản phẩm chi tiết</h2>
            <p className="text-sm text-slate-700 whitespace-pre-line leading-relaxed">{listing.description}</p>
          </div>
        </div>

        {/* Right Info Sidebar & Seller Card */}
        <div className="lg:col-span-4 space-y-6">
          {/* Main Pricing & Quick Specs Card */}
          <div className="p-6 rounded-3xl bg-white border border-slate-200 space-y-5 shadow-lg">
            <div className="space-y-2">
              <span className="text-xs font-bold text-cyan-600 uppercase tracking-wider flex items-center gap-1">
                <Tag className="w-3.5 h-3.5" />
                {listing.category.name}
              </span>
              <h1 className="text-xl font-black text-slate-900 leading-snug">{listing.title}</h1>
              <div className="text-3xl font-black text-cyan-600 pt-1">{formatPrice(listing.price)}</div>
            </div>

            <div className="space-y-2.5 pt-3 border-t border-slate-100 text-xs text-slate-700">
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500 font-medium">Tình trạng:</span>
                <span className="font-extrabold text-slate-900">{listing.itemCondition}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500 font-medium">Khu vực:</span>
                <span className="font-extrabold text-slate-900 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-cyan-600" /> {listing.city || 'Toàn quốc'}
                </span>
              </div>
              <div className="flex justify-between py-1.5">
                <span className="text-slate-500 font-medium">Lượt xem bài đăng:</span>
                <span className="font-extrabold text-slate-900">{listing.viewCount} lượt xem</span>
              </div>
            </div>

            {/* Delivery Badges */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 text-xs font-bold text-slate-800">
              <div className="flex items-center gap-2 text-emerald-700">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Cho phép cắm test máy trực tiếp tại nhà</span>
              </div>
              <div className="flex items-center gap-2 text-blue-700">
                <Truck className="w-4 h-4 shrink-0" />
                <span>Hỗ trợ Ship COD (Cho mở kiểm hàng)</span>
              </div>
            </div>

            {/* Chat & Phone Action Buttons */}
            <div className="space-y-3 pt-2">
              <Link
                href={`/chat?sellerId=${listing.seller.id}&listingId=${listing.id}`}
                className="w-full py-3.5 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-extrabold text-sm rounded-2xl shadow-lg shadow-cyan-600/30 flex items-center justify-center gap-2 transition"
              >
                <MessageSquare className="w-4 h-4" />
                <span>Chat đàm phán với người bán</span>
              </Link>

              {(specs.contactPhone || listing.seller.phone) && (
                <a
                  href={`tel:${specs.contactPhone || listing.seller.phone}`}
                  className="w-full py-3 bg-white hover:bg-slate-50 border-2 border-cyan-600 text-cyan-700 text-xs font-black rounded-2xl flex items-center justify-center gap-2 transition shadow-sm"
                >
                  <Phone className="w-4 h-4 text-cyan-600" />
                  <span>Gọi điện / Zalo: {specs.contactPhone || listing.seller.phone}</span>
                </a>
              )}
            </div>
          </div>

          {/* Seller Profile Card */}
          <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-md space-y-4">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Thông tin chủ shop / Người bán</h3>
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-cyan-600 text-white flex items-center justify-center font-black text-lg shadow-md">
                {listing.seller.fullName ? listing.seller.fullName.charAt(0).toUpperCase() : 'S'}
              </div>
              <div>
                <div className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
                  <span>{listing.seller.fullName}</span>
                  {listing.seller.isVerified && <ShieldCheck className="w-4 h-4 text-emerald-600" />}
                </div>
                <div className="text-xs text-slate-500 font-medium">Tham gia từ {new Date(listing.seller.joinedAt).toLocaleDateString('vi-VN')}</div>
              </div>
            </div>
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
