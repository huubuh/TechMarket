'use client';

import { useState, useEffect, use } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Heart,
  Share2,
  ShieldCheck,
  MapPin,
  Tag,
  Phone,
  MessageSquare,
  AlertTriangle,
  CheckCircle2,
  Truck,
  Wrench,
  Building,
  Flag,
  X,
  Cpu,
  Edit,
  Trash2,
  Store,
  BarChart2,
  Lock,
  Eye,
  Check,
  Video,
  FileUp,
  Download,
  BadgeCheck,
} from 'lucide-react';
import { fetchApi } from '@/lib/api';
import { useAuthStore } from '@/stores/authStore';

interface ListingImage {
  id: string;
  url: string;
  isPrimary?: boolean;
}

interface ListingDetail {
  id: string;
  title: string;
  description: string;
  price: number;
  itemCondition: string;
  listingType: 'SELL' | 'BUY';
  status: 'ACTIVE' | 'SOLD' | 'HIDDEN';
  specifications: Record<string, any>;
  city: string;
  viewCount: number;
  quantity?: number;
  createdAt: string;
  category: {
    id: string;
    name: string;
    slug: string;
  };
  seller: {
    id: string;
    fullName: string;
    avatarUrl: string;
    phone: string;
    city: string;
    isVerified: boolean;
    joinedAt: string;
  };
  images: ListingImage[];
}

const formatConditionLabel = (cond: string) => {
  if (cond === 'NEW') return 'Mới 100% Fullbox Chính Hãng';
  if (cond === 'LIKE_NEW') return 'Likenew 99% Cực Mới';
  if (cond === 'GOOD') return 'Tốt (90-95%) Đang dùng';
  if (cond === 'FAIR') return 'Khá (80%) Trầy xước';
  return cond || 'Mới 100%';
};

const renderVideoPlayer = (url: string) => {
  if (!url) return null;
  const isYoutube = url.includes('youtube.com') || url.includes('youtu.be');
  if (isYoutube) {
    let videoId = '';
    if (url.includes('youtu.be/')) {
      videoId = url.split('youtu.be/')[1]?.split('?')[0] || '';
    } else if (url.includes('v=')) {
      videoId = url.split('v=')[1]?.split('&')[0] || '';
    }
    const embedUrl = videoId ? `https://www.youtube.com/embed/${videoId}` : url;
    return (
      <iframe
        src={embedUrl}
        className="w-full h-80 rounded-2xl border border-slate-200 shadow-md"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
      />
    );
  }
  return (
    <video controls className="w-full max-h-96 rounded-2xl bg-black border border-slate-200 shadow-md">
      <source src={url} type="video/mp4" />
      Trình duyệt không hỗ trợ xem video trực tiếp.
    </video>
  );
};

export default function ListingDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const { user } = useAuthStore();

  const [listing, setListing] = useState<ListingDetail | null>(null);
  const [activeImage, setActiveImage] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Report Modal State
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportReason, setReportReason] = useState('SCAM_FRAUD');
  const [reportDescription, setReportDescription] = useState('');
  const [sendingReport, setSendingReport] = useState(false);
  const [reportSuccess, setReportSuccess] = useState<string | null>(null);

  // Edit Listing State
  const [showEditModal, setShowEditModal] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editPrice, setEditPrice] = useState<number>(0);
  const [editCondition, setEditCondition] = useState('LIKE_NEW');
  const [editDescription, setEditDescription] = useState('');
  const [updatingListing, setUpdatingListing] = useState(false);

  const isOwnListing = Boolean(user && listing && user.id === listing.seller.id);

  useEffect(() => {
    fetchListing();
  }, [id]);

  const fetchListing = async () => {
    setLoading(true);
    try {
      const res = await fetchApi<ListingDetail>(`/listings/${id}`);
      if (res.success && res.data) {
        setListing(res.data);
        if (res.data.images && res.data.images.length > 0) {
          const primary = res.data.images.find((img) => img.isPrimary);
          setActiveImage(primary ? primary.url : res.data.images[0].url);
        }
        // Initialize Edit Form
        setEditTitle(res.data.title);
        setEditPrice(res.data.price);
        setEditCondition(res.data.itemCondition);
        setEditDescription(res.data.description);
      } else {
        setError('Không tìm thấy tin đăng.');
      }
    } catch {
      setError('Lỗi khi tải thông tin bài đăng.');
    } finally {
      setLoading(false);
    }
  };

  const handleSendReport = async (e: React.FormEvent) => {
    e.preventDefault();
    setSendingReport(true);
    setReportSuccess(null);

    try {
      const res = await fetchApi('/reports', {
        method: 'POST',
        body: JSON.stringify({
          listingId: id,
          sellerId: listing?.seller.id,
          reason: reportReason,
          description: reportDescription,
        }),
      });

      if (res.success) {
        setReportSuccess('Đã gửi báo cáo vi phạm đến Quản trị viên TechMarket!');
        setTimeout(() => {
          setShowReportModal(false);
          setReportSuccess(null);
        }, 2000);
      }
    } catch {
      alert('Gửi báo cáo thất bại.');
    } finally {
      setSendingReport(false);
    }
  };

  const handleUpdateStatus = async (newStatus: 'ACTIVE' | 'SOLD' | 'HIDDEN') => {
    if (!listing) return;
    try {
      const res = await fetchApi<ListingDetail>(`/listings/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ status: newStatus }),
      });

      if (res.success && res.data) {
        setListing(res.data);
        alert(`Đã cập nhật trạng thái tin thành: ${newStatus}`);
      }
    } catch {
      alert('Cập nhật trạng thái thất bại.');
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    setUpdatingListing(true);

    try {
      const res = await fetchApi<ListingDetail>(`/listings/${id}`, {
        method: 'PUT',
        body: JSON.stringify({
          title: editTitle,
          price: editPrice,
          itemCondition: editCondition,
          description: editDescription,
        }),
      });

      if (res.success && res.data) {
        setListing(res.data);
        setShowEditModal(false);
        alert('Cập nhật thông tin bài đăng thành công!');
      }
    } catch {
      alert('Cập nhật bài đăng thất bại.');
    } finally {
      setUpdatingListing(false);
    }
  };

  const handleDeleteListing = async () => {
    if (!confirm('Bạn có chắc chắn muốn xóa tin bán này khỏi sàn TechMarket?')) return;

    try {
      const res = await fetchApi<void>(`/listings/${id}`, { method: 'DELETE' });
      if (res.success) {
        alert('Đã xóa bài đăng thành công!');
        router.push('/seller/dashboard');
      }
    } catch {
      alert('Xóa bài đăng thất bại.');
    }
  };

  const formatPrice = (p: number) => {
    if (!p || p === 0) return 'Thỏa thuận';
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(p);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="flex items-center gap-2 text-slate-600 font-semibold text-sm">
          <div className="w-5 h-5 border-2 border-cyan-600 border-t-transparent rounded-full animate-spin" />
          Đang tải chi tiết linh kiện...
        </div>
      </div>
    );
  }

  if (error || !listing) {
    return (
      <div className="max-w-md mx-auto my-16 p-8 rounded-3xl bg-white border border-slate-200 text-center space-y-4 shadow-xl">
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
          {/* Show Report button ONLY IF NOT owner */}
          {!isOwnListing ? (
            <button
              onClick={() => setShowReportModal(true)}
              className="p-2.5 rounded-xl bg-white border border-rose-200 text-rose-600 hover:bg-rose-50 transition flex items-center gap-1.5 text-xs font-bold shadow-sm"
              title="Tố cáo bài đăng vi phạm"
            >
              <Flag className="w-4 h-4 text-rose-600" />
              <span className="hidden sm:inline">Tố cáo vi phạm</span>
            </button>
          ) : (
            <span className="px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-black flex items-center gap-1">
              <Store className="w-3.5 h-3.5 text-amber-600" /> Cửa hàng của tôi
            </span>
          )}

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

          {/* Video Clip Short Demo Section */}
          {specs.videoUrl && (
            <div className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-3">
              <h2 className="text-base font-black text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
                <Video className="w-5 h-5 text-rose-600" />
                <span>Video Clip Thực Tế / Unbox Linh Kiện</span>
              </h2>
              <div className="pt-2">
                {renderVideoPlayer(specs.videoUrl)}
              </div>
            </div>
          )}

          {/* Detailed Hardware Specifications Table (KCCShop / GearVN Style) */}
          <div id="box-content-read-detail" className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-slate-100 pb-3">
              <h2 className="text-base font-black text-slate-900 flex items-center gap-2">
                <Cpu className="w-5 h-5 text-cyan-600" />
                <span>Bảng Thông Số Kỹ Thuật Sản Phẩm</span>
              </h2>

              {specs.pdfUrl && (
                <a
                  href={specs.pdfUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3.5 py-2 bg-blue-50 hover:bg-blue-100 text-blue-800 text-xs font-bold rounded-2xl border border-blue-200 transition flex items-center gap-1.5 shadow-sm"
                >
                  <FileUp className="w-4 h-4 text-blue-600" />
                  <span>Tải Datasheet Kỹ Thuật (PDF)</span>
                </a>
              )}
            </div>

            <div className="overflow-hidden rounded-2xl border border-slate-200">
              <table className="w-full text-left text-xs">
                <tbody>
                  <tr className="bg-slate-50 border-b border-slate-100">
                    <td className="p-3.5 font-bold text-slate-500 w-1/3 border-r border-slate-100">Tình trạng linh kiện</td>
                    <td className="p-3.5 font-black text-emerald-700 flex items-center gap-1.5">
                      <BadgeCheck className="w-4 h-4 text-emerald-600" />
                      <span>{formatConditionLabel(listing.itemCondition)}</span>
                    </td>
                  </tr>
                  <tr className="bg-white border-b border-slate-100">
                    <td className="p-3.5 font-bold text-slate-500 w-1/3 border-r border-slate-100">Số lượng còn hàng</td>
                    <td className="p-3.5 font-black text-emerald-600">Còn {listing.quantity || 1} sản phẩm có sẵn trong kho</td>
                  </tr>

                  {/* Custom Key-Value Specs */}
                  {specs.customSpecs &&
                    Object.entries(specs.customSpecs).map(([k, v], idx) => (
                      <tr
                        key={k}
                        className={`${idx % 2 === 0 ? 'bg-slate-50' : 'bg-white'} border-b border-slate-100`}
                      >
                        <td className="p-3.5 font-bold text-slate-600 w-1/3 border-r border-slate-100">{k}</td>
                        <td className="p-3.5 font-semibold text-slate-900">{String(v)}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Description Card */}
          <div className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-4">
            <h2 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3">Mô tả sản phẩm chi tiết</h2>
            <p className="text-sm text-slate-700 whitespace-pre-line leading-relaxed">{listing.description}</p>
          </div>
        </div>

        {/* Right Info Sidebar & Seller Actions */}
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
                <span className="font-extrabold text-emerald-700">{formatConditionLabel(listing.itemCondition)}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-100">
                <span className="text-slate-500 font-medium">Trạng thái tin:</span>
                <span className={`font-black ${listing.status === 'ACTIVE' ? 'text-emerald-600' : 'text-rose-600'}`}>
                  {listing.status === 'ACTIVE' ? 'ĐANG RAO BÁN' : listing.status === 'SOLD' ? 'ĐÃ BÁN' : 'ĐÃ ẨN'}
                </span>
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

            {/* ACTION BUTTONS: CUSTOMER VS OWN SHOP PRODUCT */}
            {!isOwnListing ? (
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
            ) : (
              /* OWN SHOP ACTION PANEL */
              <div className="space-y-3 pt-2 border-t border-slate-200">
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-2xl text-[11px] font-bold text-amber-800 flex items-center gap-2">
                  <Store className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>Sản phẩm này thuộc Gian Hàng của bạn</span>
                </div>

                <button
                  onClick={() => setShowEditModal(true)}
                  className="w-full py-3 bg-cyan-600 hover:bg-cyan-500 text-white font-extrabold text-xs rounded-2xl shadow-md flex items-center justify-center gap-2 transition"
                >
                  <Edit className="w-4 h-4" />
                  <span>Chỉnh sửa thông tin tin bán</span>
                </button>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => handleUpdateStatus(listing.status === 'ACTIVE' ? 'SOLD' : 'ACTIVE')}
                    className="py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition"
                  >
                    <Lock className="w-3.5 h-3.5 text-slate-600" />
                    <span>{listing.status === 'ACTIVE' ? 'Đổi sang ĐÃ BÁN' : 'Mở lại tin bán'}</span>
                  </button>

                  <button
                    onClick={handleDeleteListing}
                    className="py-2.5 bg-rose-50 hover:bg-rose-100 text-rose-600 font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 transition border border-rose-200"
                  >
                    <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                    <span>Xóa tin này</span>
                  </button>
                </div>

                <Link
                  href="/seller/dashboard"
                  className="w-full py-3 bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-xs rounded-2xl flex items-center justify-center gap-2 transition shadow-md"
                >
                  <BarChart2 className="w-4 h-4 text-amber-400" />
                  <span>Vào Kênh Quản Lý Cửa Hàng của Tôi</span>
                </Link>
              </div>
            )}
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

            <Link
              href={`/shops/${listing.seller.id}`}
              className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs rounded-xl flex items-center justify-center gap-2 transition"
            >
              <Store className="w-4 h-4 text-amber-600" />
              <span>Xem gian hàng công khai này</span>
            </Link>
          </div>
        </div>
      </div>

      {/* EDIT MODAL */}
      {showEditModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-white rounded-3xl p-6 sm:p-8 shadow-2xl space-y-5 border border-slate-200 relative text-slate-900">
            <button onClick={() => setShowEditModal(false)} className="absolute top-4 right-4 p-1 text-slate-400 hover:text-slate-600">
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2 text-cyan-700 font-black text-lg">
              <Edit className="w-6 h-6 text-cyan-600" />
              <span>Chỉnh sửa thông tin tin bán</span>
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

              <div className="grid grid-cols-2 gap-3">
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
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700">Mô tả sản phẩm *</label>
                <textarea
                  rows={4}
                  required
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowEditModal(false)} className="px-4 py-2 bg-slate-100 text-slate-700 font-bold rounded-xl">
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={updatingListing}
                  className="px-5 py-2 bg-cyan-600 hover:bg-cyan-500 text-white font-extrabold rounded-xl shadow-md"
                >
                  {updatingListing ? 'Đang lưu...' : 'Lưu thay đổi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* REPORT MODAL */}
      {showReportModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-3xl p-6 sm:p-8 shadow-2xl space-y-5 border border-slate-200 relative">
            <button onClick={() => setShowReportModal(false)} className="absolute top-4 right-4 p-1 text-slate-400 hover:text-slate-600">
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
                  <button type="button" onClick={() => setShowReportModal(false)} className="px-4 py-2 bg-slate-100 text-slate-700 font-bold rounded-xl">
                    Hủy bỏ
                  </button>
                  <button
                    type="submit"
                    disabled={sendingReport}
                    className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white font-bold rounded-xl shadow-md transition"
                  >
                    {sendingReport ? 'Đang gửi...' : 'GỬI BÁO CÁO VI PHẠM'}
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
