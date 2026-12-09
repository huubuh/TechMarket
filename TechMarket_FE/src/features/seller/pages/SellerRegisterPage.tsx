import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Building,
  CheckCircle2,
  Clock,
  FileText,
  Info,
  Loader2,
  ShieldCheck,
  Store,
  XCircle,
} from 'lucide-react';
import { useAuth, useRouter } from '@/app/hooks';
import Link from '@/components/ui/Link';
import { sellerApi } from '@/features/seller/sellerApi';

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
  const { user, isAuthenticated } = useAuth();

  const [existingRequest, setExistingRequest] = useState<SellerRequestData | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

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
      setLoading(false);
      return;
    }

    loadMyRequest();
  }, [isAuthenticated, user, router]);

  const loadMyRequest = async () => {
    setLoading(true);
    try {
      const res = await sellerApi.getMyRequest<SellerRequestData>();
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
      const res = await sellerApi.createRequest<SellerRequestData>({
        shopName,
        identityNumber,
        businessAddress,
        description,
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
      <main className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
        <div className="flex items-center gap-2 text-sm text-slate-600" role="status">
          <Loader2 className="h-5 w-5 animate-spin text-indigo-600" aria-hidden="true" />
          Đang kiểm tra trạng thái tài khoản...
        </div>
      </main>
    );
  }

  if (user?.role === 'SELLER' || user?.role === 'ADMIN') {
    return (
      <main className="min-h-screen bg-slate-50 px-4 py-16 sm:px-6">
        <div className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-7 text-center shadow-sm">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
            <ShieldCheck className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="mt-4 text-xl font-semibold text-slate-900">Tài khoản đã có quyền bán hàng</h1>
          <p className="mt-2 text-sm text-slate-500">Bạn có thể tạo và quản lý tin đăng của gian hàng.</p>
          <Link
            href="/listings/create"
            className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-indigo-700"
          >
            Đăng sản phẩm
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 text-slate-900 sm:px-6">
      <div className="mx-auto max-w-[720px] space-y-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm text-slate-600 transition hover:text-indigo-700"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Trang chủ
        </Link>

        <header className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <Store className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-2xl font-semibold text-slate-900 sm:text-3xl">Đăng ký người bán</h1>
            <p className="mt-1.5 text-sm text-slate-500">Gửi thông tin để đăng ký gian hàng.</p>
          </div>
        </header>

        {existingRequest ? (
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6" aria-labelledby="request-status-title">
            <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
              <h2 id="request-status-title" className="text-lg font-semibold text-slate-900">
                Trạng thái đơn đăng ký
              </h2>

              {existingRequest.status === 'PENDING' && (
                <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-sm font-medium text-amber-700">
                  <Clock className="h-4 w-4" aria-hidden="true" />
                  Đang chờ duyệt
                </span>
              )}
              {existingRequest.status === 'APPROVED' && (
                <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-sm font-medium text-emerald-700">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  Đã được duyệt
                </span>
              )}
              {existingRequest.status === 'REJECTED' && (
                <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-rose-50 px-3 py-1 text-sm font-medium text-rose-700">
                  <XCircle className="h-4 w-4" aria-hidden="true" />
                  Bị từ chối
                </span>
              )}
            </div>

            {success && (
              <div
                className="mt-4 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700"
                role="status"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{success}</span>
              </div>
            )}

            <dl className="mt-5 grid gap-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-slate-500">Tên gian hàng</dt>
                <dd className="mt-1 font-medium text-slate-900">{existingRequest.shopName}</dd>
              </div>
              <div>
                <dt className="text-slate-500">Số CCCD / MST</dt>
                <dd className="mt-1 font-medium text-slate-900">{existingRequest.identityNumber}</dd>
              </div>
              {existingRequest.businessAddress && (
                <div className="sm:col-span-2">
                  <dt className="text-slate-500">Địa chỉ kinh doanh</dt>
                  <dd className="mt-1 font-medium text-slate-900">{existingRequest.businessAddress}</dd>
                </div>
              )}
              <div className="sm:col-span-2">
                <dt className="text-slate-500">Ngày gửi</dt>
                <dd className="mt-1 font-medium text-slate-900">
                  <time dateTime={existingRequest.createdAt}>
                    {new Date(existingRequest.createdAt).toLocaleString('vi-VN')}
                  </time>
                </dd>
              </div>
            </dl>

            {existingRequest.status === 'PENDING' && (
              <div className="mt-5 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
                <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Đơn đăng ký đang được quản trị viên xem xét.</span>
              </div>
            )}

            {existingRequest.status === 'REJECTED' && (
              <div className="mt-5 space-y-4">
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
                  <p className="font-medium">Lý do từ chối</p>
                  <p className="mt-1">{existingRequest.rejectionReason || 'Thông tin chưa đạt yêu cầu xác minh.'}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setExistingRequest(null)}
                  className="w-full rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-indigo-700"
                >
                  Nộp lại đơn đăng ký
                </button>
              </div>
            )}
          </section>
        ) : (
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6" aria-labelledby="seller-form-title">
            <h2 id="seller-form-title" className="text-lg font-semibold text-slate-900">
              Thông tin gian hàng
            </h2>

            {error && (
              <div
                className="mt-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700"
                role="alert"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            {success && (
              <div
                className="mt-4 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700"
                role="status"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{success}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div>
                <label htmlFor="shop-name" className="text-sm font-medium text-slate-700">
                  Tên gian hàng <span className="text-rose-600">*</span>
                </label>
                <div className="relative mt-1.5">
                  <Store
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    id="shop-name"
                    type="text"
                    required
                    placeholder="Nhập tên gian hàng"
                    value={shopName}
                    onChange={(e) => setShopName(e.target.value)}
                    className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="identity-number" className="text-sm font-medium text-slate-700">
                  Số CCCD / CMND hoặc mã số thuế <span className="text-rose-600">*</span>
                </label>
                <div className="relative mt-1.5">
                  <FileText
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    id="identity-number"
                    type="text"
                    required
                    placeholder="Nhập thông tin định danh"
                    value={identityNumber}
                    onChange={(e) => setIdentityNumber(e.target.value)}
                    className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="business-address" className="text-sm font-medium text-slate-700">
                  Địa chỉ kinh doanh
                </label>
                <div className="relative mt-1.5">
                  <Building
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    id="business-address"
                    type="text"
                    placeholder="Nhập địa chỉ (nếu có)"
                    value={businessAddress}
                    onChange={(e) => setBusinessAddress(e.target.value)}
                    className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="shop-description" className="text-sm font-medium text-slate-700">
                  Mô tả sản phẩm kinh doanh
                </label>
                <textarea
                  id="shop-description"
                  rows={4}
                  placeholder="Mô tả ngắn về các sản phẩm bạn kinh doanh"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="mt-1.5 w-full resize-y rounded-xl border border-slate-200 bg-white p-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-medium text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    Đang gửi đơn...
                  </>
                ) : (
                  <>
                    Gửi đơn đăng ký
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </>
                )}
              </button>
            </form>
          </section>
        )}
      </div>
    </main>
  );
}
