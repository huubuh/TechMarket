'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Store,
  FileText,
  Building,
  ShieldCheck,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Loader2,
  ArrowRight,
  ArrowLeft,
  Info,
} from 'lucide-react';
import { fetchApi } from '@/lib/api';
import { useAuthStore } from '@/stores/authStore';

interface SellerRequestData {
  id: string;
  shopName: string;
  identityNumber: string;
  businessAddress: string;
  description: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  rejectionReason?: string;
  createdAt: string;
}

export default function SellerRegisterPage() {
  const router = useRouter();
  const { user, isAuthenticated } = useAuthStore();

  const [existingRequest, setExistingRequest] = useState<SellerRequestData | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Form State
  const [shopName, setShopName] = useState('');
  const [identityNumber, setIdentityNumber] = useState('');
  const [businessAddress, setBusinessAddress] = useState('');
  const [description, setDescription] = useState('');

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }

    if (user?.role === 'SELLER' || user?.role === 'ADMIN') {
      // User is already a Seller or Admin
      setLoading(false);
      return;
    }

    loadMyRequest();
  }, [isAuthenticated, user, router]);

  const loadMyRequest = async () => {
    setLoading(true);
    try {
      const res = await fetchApi<SellerRequestData>('/seller-requests/me');
      if (res.success && res.data) {
        setExistingRequest(res.data);
      }
    } catch {
      // Ignore request error if not created yet
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    setSuccess(null);

    try {
      const res = await fetchApi<SellerRequestData>('/seller-requests', {
        method: 'POST',
        body: JSON.stringify({ shopName, identityNumber, businessAddress, description }),
      });

      if (res.success && res.data) {
        setExistingRequest(res.data);
        setSuccess('Đã gửi đơn đăng ký Seller thành công! Đang chờ Ban Quản Trị xem xét và phê duyệt.');
      }
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('Gửi đơn đăng ký thất bại. Vui lòng thử lại.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="flex items-center gap-2 text-slate-600 text-sm font-semibold">
          <Loader2 className="w-5 h-5 text-cyan-600 animate-spin" /> Đang kiểm tra trạng thái tài khoản...
        </div>
      </div>
    );
  }

  // Case 1: User is already a Seller or Admin
  if (user?.role === 'SELLER' || user?.role === 'ADMIN') {
    return (
      <div className="min-h-screen bg-slate-50 py-12 px-4 flex items-center justify-center">
        <div className="max-w-md w-full p-8 rounded-3xl bg-white border border-slate-200 shadow-xl text-center space-y-4">
          <div className="w-16 h-16 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center mx-auto">
            <ShieldCheck className="w-8 h-8" />
          </div>
          <h1 className="text-xl font-bold text-slate-900">Tài khoản của bạn đã là {user.role}!</h1>
          <p className="text-xs text-slate-500">
            Bạn có quyền tự do đăng bán linh kiện PC không giới hạn trên sàn giao dịch TechMarket.AI.
          </p>
          <Link
            href="/listings/create"
            className="inline-flex items-center justify-center gap-2 w-full py-3 bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-sm rounded-xl shadow-lg shadow-cyan-600/20 transition"
          >
            <span>Tới trang Đăng tin bán</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 py-10 px-4 sm:px-6 lg:px-8 text-slate-900">
      <div className="max-w-2xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-cyan-600 transition"
          >
            <ArrowLeft className="w-4 h-4" /> Quay lại Trang chủ
          </Link>
        </div>

        <div className="text-center space-y-2">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-cyan-600 to-blue-600 text-white flex items-center justify-center mx-auto shadow-lg shadow-cyan-600/20">
            <Store className="w-7 h-7" />
          </div>
          <h1 className="text-2xl font-black text-slate-900">Đăng ký Nâng cấp Tài khoản Seller</h1>
          <p className="text-xs text-slate-500 max-w-lg mx-auto">
            Trở thành Người bán uy tín được xác minh để tự do mở gian hàng & đăng bán linh kiện PC không cần chờ duyệt từng bài.
          </p>
        </div>

        {/* Existing Application Status Card */}
        {existingRequest ? (
          <div className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <span className="text-xs font-bold text-slate-700">Trạng thái đơn đăng ký:</span>
              {existingRequest.status === 'PENDING' && (
                <span className="px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-700 text-xs font-bold flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-amber-600 animate-spin" /> Đang chờ Admin duyệt
                </span>
              )}
              {existingRequest.status === 'APPROVED' && (
                <span className="px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Đã được duyệt
                </span>
              )}
              {existingRequest.status === 'REJECTED' && (
                <span className="px-3 py-1 rounded-full bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold flex items-center gap-1.5">
                  <XCircle className="w-3.5 h-3.5 text-rose-600" /> Bị từ chối
                </span>
              )}
            </div>

            <div className="space-y-2 text-xs text-slate-600 bg-slate-50 p-4 rounded-2xl border border-slate-200">
              <div><strong>Tên Gian hàng:</strong> {existingRequest.shopName}</div>
              <div><strong>Số CCCD / MST:</strong> {existingRequest.identityNumber}</div>
              {existingRequest.businessAddress && <div><strong>Địa chỉ kho hàng:</strong> {existingRequest.businessAddress}</div>}
              <div><strong>Ngày gửi đơn:</strong> {new Date(existingRequest.createdAt).toLocaleString('vi-VN')}</div>
            </div>

            {existingRequest.status === 'PENDING' && (
              <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-800 text-xs flex items-start gap-2">
                <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <span>
                  Đơn đăng ký của bạn đang được Ban Quản Trị xem xét. Quá trình kiểm tra thông tin thường mất từ 5-15 phút.
                </span>
              </div>
            )}

            {existingRequest.status === 'REJECTED' && (
              <div className="space-y-3">
                <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs space-y-1">
                  <strong className="block font-bold">Lý do từ chối:</strong>
                  <p>{existingRequest.rejectionReason || 'Thông tin chưa đạt yêu cầu xác minh.'}</p>
                </div>
                <button
                  onClick={() => setExistingRequest(null)}
                  className="w-full py-2.5 bg-slate-900 text-white font-bold text-xs rounded-xl shadow-md"
                >
                  Nộp lại đơn đăng ký mới
                </button>
              </div>
            )}
          </div>
        ) : (
          /* Application Form */
          <div className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200 shadow-xl space-y-6">
            {error && (
              <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 flex items-center gap-2 text-rose-700 text-xs">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {success && (
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-2 text-emerald-700 text-xs font-medium">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{success}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">Tên Cửa hàng / Gian hàng linh kiện *</label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    placeholder="VD: Phong Vũ PC, GearVN Secondhand..."
                    value={shopName}
                    onChange={(e) => setShopName(e.target.value)}
                    className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:outline-none focus:border-cyan-600 focus:bg-white transition"
                  />
                  <Store className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">Số CCCD / CMND hoặc Mã số thuế *</label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    placeholder="Dùng để Ban Quản Trị đối soát và xác minh phòng chống lừa đảo"
                    value={identityNumber}
                    onChange={(e) => setIdentityNumber(e.target.value)}
                    className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:outline-none focus:border-cyan-600 focus:bg-white transition"
                  />
                  <FileText className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">Địa chỉ kho hàng / kinh doanh (nếu có)</label>
                <div className="relative">
                  <input
                    type="text"
                    placeholder="Số 123 Đường ABC, Quận 1, TP. Hồ Chí Minh"
                    value={businessAddress}
                    onChange={(e) => setBusinessAddress(e.target.value)}
                    className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:outline-none focus:border-cyan-600 focus:bg-white transition"
                  />
                  <Building className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">Mô tả sản phẩm kinh doanh chính</label>
                <textarea
                  rows={3}
                  placeholder="Chuyên mua bán VGA cũ trâu cày/game, CPU Intel/AMD, Laptop Gaming..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:outline-none focus:border-cyan-600 focus:bg-white transition"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-bold text-sm rounded-xl shadow-lg shadow-cyan-600/30 flex items-center justify-center gap-2 transition disabled:opacity-50"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Đang gửi đơn đăng ký...</span>
                  </>
                ) : (
                  <>
                    <span>Gửi đơn đăng ký Seller ngay</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
