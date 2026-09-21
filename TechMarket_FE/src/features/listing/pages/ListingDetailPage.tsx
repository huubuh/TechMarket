import { type FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  BarChart3,
  Edit3,
  ExternalLink,
  FileText,
  Flag,
  ImageIcon,
  Lock,
  Loader2,
  MapPin,
  MessageCircle,
  PackageCheck,
  Phone,
  Share2,
  ShieldCheck,
  Store,
  Trash2,
  Video,
  X,
} from 'lucide-react';
import { useAuth, useParams, useRouter } from '@/app/hooks';
import Link from '@/components/ui/Link';
import PageHeader from '@/components/ui/PageHeader';
import { listingApi } from '@/features/listing/listingApi';
import { useChatRealtime } from '@/features/chat/realtime/ChatRealtimeContext';

interface SpecField {
  key: string;
  label: string;
}

interface ListingDetail {
  id: string;
  title: string;
  description: string;
  price: number;
  itemCondition: string;
  listingType: string;
  status: string;
  specifications?: Record<string, unknown>;
  quantity?: number;
  city: string;
  viewCount: number;
  createdAt: string;
  category: {
    id: number;
    name: string;
    slug: string;
    specTemplate?: { fields?: SpecField[] };
  };
  seller: {
    id: string;
    fullName: string;
    avatarUrl?: string;
    phone?: string;
    city?: string;
    district?: string;
    ward?: string;
    address?: string;
    fullAddress?: string;
    isVerified: boolean;
    joinedAt: string;
  };
  images: Array<{
    id: string;
    url: string;
    isPrimary: boolean;
  }>;
}

const CONDITION_LABELS: Record<string, string> = {
  NEW: 'Mới',
  LIKE_NEW: 'Như mới',
  GOOD: 'Tốt',
  FAIR: 'Khá',
};

const FALLBACK_SPEC_LABELS: Record<string, string> = {
  brand: 'Thương hiệu',
  model: 'Model',
  socket: 'Socket',
  vram: 'Dung lượng VRAM',
  storageCapacity: 'Dung lượng',
  busSpeed: 'Bus / Chuẩn giao tiếp',
  cpuCoresClock: 'Số nhân / Xung nhịp',
  additionalSpecs: 'Thông số phụ khác',
  psuPower: 'Công suất nguồn',
  warrantyText: 'Bảo hành',
  distributor: 'Nhà phân phối',
  testDaysText: 'Bao test',
  allowInPersonTest: 'Kiểm tra trực tiếp',
  allowCodShipping: 'Hỗ trợ COD',
};

const HIDDEN_SPEC_KEYS = new Set(['contactPhone', 'warrantyMonths', 'testDays']);

function formatPrice(price: number) {
  return new Intl.NumberFormat('vi-VN').format(Number(price) || 0) + ' ₫';
}

function formatSpecValue(value: unknown) {
  if (typeof value === 'boolean') return value ? 'Có' : 'Không';
  return String(value);
}

function formatDisplayLocation(cityRaw?: string, seller?: { fullAddress?: string; city?: string }) {
  const full = seller?.fullAddress || cityRaw || seller?.city;
  if (!full || full === 'Toàn quốc') return 'Địa chỉ shop';
  const parts = full.split(',').map((p) => p.trim()).filter(Boolean);
  const uniqueParts = parts.filter((part, idx) => idx === 0 || part.toLowerCase() !== parts[idx - 1].toLowerCase());
  if (uniqueParts.length > 2) {
    return uniqueParts.slice(-2).join(', ');
  }
  return uniqueParts.join(', ');
}

function getYoutubeEmbedUrl(url: string) {
  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes('youtu.be')) return `https://www.youtube.com/embed/${parsed.pathname.slice(1)}`;
    if (parsed.hostname.includes('youtube.com')) {
      const videoId = parsed.searchParams.get('v') || parsed.pathname.split('/').filter(Boolean).pop();
      return videoId ? `https://www.youtube.com/embed/${videoId}` : '';
    }
  } catch {
    return '';
  }
  return '';
}

export default function ListingDetailPage() {
  const { id = '' } = useParams<{ id: string }>();
  const router = useRouter();
  const { isAuthenticated, user } = useAuth();
  const { openDock } = useChatRealtime();
  const [listing, setListing] = useState<ListingDetail | null>(null);
  const [activeImage, setActiveImage] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [shareStatus, setShareStatus] = useState('');
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportReason, setReportReason] = useState('SCAM_FRAUD');
  const [reportDescription, setReportDescription] = useState('');
  const [submittingReport, setSubmittingReport] = useState(false);
  const [reportSuccess, setReportSuccess] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editPrice, setEditPrice] = useState('');
  const [editCondition, setEditCondition] = useState('GOOD');
  const [editDescription, setEditDescription] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const fetchedRef = useRef<string | null>(null);

  const fetchDetail = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await listingApi.getListing<ListingDetail>(id);
      if (!response.data) throw new Error('Bài đăng không tồn tại.');
      setListing(response.data);
      const primary = response.data.images?.find((image) => image.isPrimary) ?? response.data.images?.[0];
      setActiveImage(primary?.url ?? '');
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Không thể tải bài đăng.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    if (fetchedRef.current === id) return;
    fetchedRef.current = id;
    void fetchDetail();
  }, [id, fetchDetail]);

  const specEntries = useMemo(() => {
    if (!listing?.specifications) return [];
    const labels = new Map(listing.category.specTemplate?.fields?.map((field) => [field.key, field.label]) ?? []);

    return Object.entries(listing.specifications)
      .filter(([key, value]) => !HIDDEN_SPEC_KEYS.has(key) && key !== 'customSpecs' && key !== 'videoUrl' && key !== 'pdfUrl' && value !== '' && value !== null && value !== undefined && (typeof value !== 'object'))
      .map(([key, value]) => ({
        key,
        label: labels.get(key) ?? FALLBACK_SPEC_LABELS[key] ?? key.replace(/([A-Z])/g, ' $1').trim(),
        value: formatSpecValue(value),
      }));
  }, [listing]);

  const handleShare = async () => {
    if (!listing) return;
    try {
      if (navigator.share) {
        await navigator.share({ title: listing.title, url: window.location.href });
        setShareStatus('Đã chia sẻ');
      } else {
        await navigator.clipboard.writeText(window.location.href);
        setShareStatus('Đã sao chép liên kết');
      }
    } catch {
      return;
    }
    window.setTimeout(() => setShareStatus(''), 1800);
  };

  const handleSendReport = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!listing || !isAuthenticated) return;

    setSubmittingReport(true);
    try {
      const response = await listingApi.reportListing({
        listingId: listing.id,
        sellerId: listing.seller.id,
        reason: reportReason,
        description: reportDescription.trim(),
      });
      if (response.success) {
        setReportSuccess(true);
        setReportDescription('');
      }
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Không thể gửi báo cáo.');
    } finally {
      setSubmittingReport(false);
    }
  };

  const closeReport = () => {
    setShowReportModal(false);
    setReportSuccess(false);
  };

  const isOwnListing = Boolean(user && listing && user.id === listing.seller.id);

  const openListingChat = () => {
    if (!listing) return;
    if (!isAuthenticated) {
      router.push(`/login?redirect=${encodeURIComponent(window.location.pathname)}`);
      return;
    }
    openDock({
      listingId: listing.id,
      listing: {
        id: listing.id,
        title: listing.title,
        price: listing.price,
        imageUrl: listing.images?.find((image) => image.isPrimary)?.url ?? listing.images?.[0]?.url,
      },
    });
  };

  const openEdit = () => {
    if (!listing) return;
    setEditTitle(listing.title);
    setEditPrice(String(listing.price ?? ''));
    setEditCondition(listing.itemCondition);
    setEditDescription(listing.description);
    setShowEditModal(true);
  };

  const saveListingEdit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!listing) return;
    setSavingEdit(true);
    setError(null);
    try {
      const response = await listingApi.updateListing<ListingDetail>(listing.id, {
        title: editTitle.trim(),
        price: Number(editPrice),
        itemCondition: editCondition,
        description: editDescription.trim(),
      });
      setListing((current) => ({ ...current!, ...(response.data ?? {}), title: editTitle.trim(), price: Number(editPrice), itemCondition: editCondition, description: editDescription.trim() }));
      setShowEditModal(false);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Không thể cập nhật tin đăng.');
    } finally {
      setSavingEdit(false);
    }
  };

  const toggleListingStatus = async () => {
    if (!listing) return;
    const nextStatus = listing.status === 'SOLD' ? 'ACTIVE' : 'SOLD';
    setUpdatingStatus(true);
    setError(null);
    try {
      await listingApi.updateListing(listing.id, { status: nextStatus });
      setListing((current) => current ? { ...current, status: nextStatus } : current);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Không thể cập nhật trạng thái tin.');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const deleteOwnListing = async () => {
    if (!listing || !window.confirm('Bạn có chắc muốn xóa tin đăng này?')) return;
    setDeleting(true);
    setError(null);
    try {
      await listingApi.deleteListing(listing.id);
      router.push('/seller/dashboard');
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Không thể xóa tin đăng.');
      setDeleting(false);
    }
  };

  if (loading) {
    return <div className="mx-auto max-w-7xl px-4 py-24 text-center text-sm text-slate-500">Đang tải bài đăng...</div>;
  }

  if (error || !listing) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <div className="rounded-2xl border border-slate-200 bg-white p-8">
          <p className="text-sm font-medium text-slate-700">{error || 'Bài đăng không tồn tại.'}</p>
          <div className="mt-4 flex justify-center gap-3">
            <button type="button" onClick={() => void fetchDetail()} className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">Thử lại</button>
            <Link href="/listings" className="rounded-lg bg-cyan-600 px-4 py-2 text-sm font-semibold text-white hover:bg-cyan-700">Về danh sách</Link>
          </div>
        </div>
      </div>
    );
  }

  const contactPhone = String(listing.specifications?.contactPhone || listing.seller.phone || '');
  const condition = CONDITION_LABELS[listing.itemCondition] ?? listing.itemCondition;
  const videoUrl = typeof listing.specifications?.videoUrl === 'string' ? listing.specifications.videoUrl : '';
  const pdfFiles: Array<{ name: string; url: string }> = Array.isArray(listing.specifications?.pdfFiles) && listing.specifications.pdfFiles.length > 0
    ? (listing.specifications.pdfFiles as Array<{ name: string; url: string }>)
    : (typeof listing.specifications?.pdfUrl === 'string' && listing.specifications.pdfUrl.trim() ? [{ name: 'Datasheet / Tài liệu PDF', url: listing.specifications.pdfUrl.trim() }] : []);
  const warrantyInfo = String(listing.specifications?.warrantyText || listing.specifications?.warrantyMonths || '');
  const testInfo = String(listing.specifications?.testDaysText || listing.specifications?.testDays || '');
  const customSpecs = listing.specifications?.customSpecs && typeof listing.specifications.customSpecs === 'object'
    ? Object.entries(listing.specifications.customSpecs as Record<string, unknown>).filter(([, value]) => value !== '' && value !== null && value !== undefined)
    : [];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader
        title="Chi tiết tin đăng"
        backHref="/listings"
        backLabel="Danh sách tin đăng"
        actions={(
          <>
            <button type="button" onClick={() => void handleShare()} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50">
              {shareStatus ? <Check className="h-4 w-4 text-emerald-600" /> : <Share2 className="h-4 w-4" />}
              {shareStatus || 'Chia sẻ'}
            </button>
            <button type="button" onClick={() => setShowReportModal(true)} className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-500 hover:bg-rose-50 hover:text-rose-600">
              <Flag className="h-4 w-4" /> Báo cáo
            </button>
          </>
        )}
      />

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(320px,0.8fr)]">
        <div>
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <div className="relative aspect-[4/3] bg-slate-100">
              {activeImage ? (
                <img src={activeImage} alt={listing.title} onError={() => setActiveImage('')} className="h-full w-full object-contain" />
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-2 text-slate-400">
                  <ImageIcon className="h-10 w-10" strokeWidth={1.4} />
                  <span className="text-sm">Tin đăng chưa có ảnh</span>
                </div>
              )}
              <span className={`absolute left-4 top-4 rounded-full px-3 py-1.5 text-xs font-semibold ${listing.listingType === 'BUY' ? 'bg-amber-50 text-amber-700' : 'bg-white text-cyan-700'}`}>
                {listing.listingType === 'BUY' ? 'Cần mua' : 'Cần bán'}
              </span>
            </div>
          </div>

          {listing.images?.length > 1 && (
            <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
              {listing.images.map((image) => (
                <button
                  key={image.id}
                  type="button"
                  aria-label="Xem ảnh sản phẩm"
                  onClick={() => setActiveImage(image.url)}
                  className={`h-16 w-16 shrink-0 overflow-hidden rounded-lg border-2 bg-white ${activeImage === image.url ? 'border-cyan-600' : 'border-transparent hover:border-slate-300'}`}
                >
                  <img src={image.url} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
            <p className="text-xs font-medium text-cyan-700">{listing.category.name}</p>
            <h1 className="mt-2 text-xl font-semibold leading-snug text-slate-900">{listing.title}</h1>
            <p className="mt-4 text-2xl font-semibold text-rose-600">{formatPrice(listing.price)}</p>

            <dl className="mt-5 space-y-3 border-t border-slate-100 pt-4 text-sm">
              <div className="flex justify-between gap-4"><dt className="text-slate-500">Tình trạng</dt><dd className="font-medium text-slate-800">{condition}</dd></div>
              <div className="flex justify-between gap-3 items-start"><dt className="text-slate-500 shrink-0">Khu vực</dt><dd className="flex items-start justify-end gap-1 text-right text-xs sm:text-sm font-medium text-slate-800"><MapPin className="h-4 w-4 shrink-0 text-slate-400 mt-0.5" /><span className="leading-tight text-right break-words max-w-[210px]" title={listing.seller.fullAddress || listing.city}>{formatDisplayLocation(listing.city, listing.seller)}</span></dd></div>
              <div className="flex justify-between gap-4"><dt className="text-slate-500">Đăng ngày</dt><dd className="font-medium text-slate-800">{new Date(listing.createdAt).toLocaleDateString('vi-VN')}</dd></div>
              <div className="flex justify-between gap-4"><dt className="text-slate-500">Lượt xem</dt><dd className="font-medium text-slate-800">{listing.viewCount || 0}</dd></div>
              {listing.quantity !== undefined && <div className="flex justify-between gap-4"><dt className="text-slate-500">Số lượng</dt><dd className="flex items-center gap-1 font-medium text-slate-800"><PackageCheck className="h-4 w-4 text-emerald-600" />{listing.quantity}</dd></div>}
            </dl>

            {isOwnListing ? (
              <div className="mt-5 space-y-2.5 rounded-xl border border-cyan-100 bg-cyan-50/60 p-3">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-cyan-800"><Lock className="h-3.5 w-3.5" /> Đây là tin đăng của bạn</p>
                <button type="button" onClick={openEdit} className="flex w-full items-center justify-center gap-2 rounded-lg bg-cyan-600 px-4 py-3 text-sm font-semibold text-white hover:bg-cyan-700"><Edit3 className="h-4 w-4" /> Chỉnh sửa tin</button>
                <button type="button" disabled={updatingStatus} onClick={() => void toggleListingStatus()} className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50">{listing.status === 'SOLD' ? 'Mở bán lại' : 'Đánh dấu đã bán'}</button>
                <button type="button" disabled={deleting} onClick={() => void deleteOwnListing()} className="flex w-full items-center justify-center gap-2 rounded-lg border border-rose-200 bg-white px-4 py-3 text-sm font-medium text-rose-600 hover:bg-rose-50 disabled:opacity-50"><Trash2 className="h-4 w-4" /> Xóa tin</button>
                <Link href="/seller/dashboard" className="flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold text-cyan-700 hover:bg-cyan-100"><BarChart3 className="h-4 w-4" /> Mở Seller Dashboard</Link>
              </div>
            ) : (
              <div className="mt-5 space-y-2.5">
                <button type="button" onClick={openListingChat} className="flex w-full items-center justify-center gap-2 rounded-lg bg-cyan-600 px-4 py-3 text-sm font-semibold text-white hover:bg-cyan-700">
                  <MessageCircle className="h-4 w-4" /> Chat
                </button>
                {contactPhone && (
                  <a href={`tel:${contactPhone}`} className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 px-4 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50">
                    <Phone className="h-4 w-4" /> {contactPhone}
                  </a>
                )}
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <p className="mb-3 text-xs font-medium text-slate-500">Người đăng</p>
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-cyan-50 font-semibold text-cyan-700">
                {listing.seller.avatarUrl ? <img src={listing.seller.avatarUrl} alt="" className="h-full w-full object-cover" /> : listing.seller.fullName?.charAt(0).toUpperCase() || 'U'}
              </span>
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 truncate text-sm font-semibold text-slate-900">
                  {listing.seller.fullName}
                  {listing.seller.isVerified && <ShieldCheck aria-label="Đã xác thực" className="h-4 w-4 shrink-0 text-emerald-600" />}
                </p>
                <p className="mt-0.5 text-xs text-slate-500 flex items-center gap-1 truncate" title={listing.seller.fullAddress || listing.seller.city}>
                  <MapPin className="h-3 w-3 shrink-0 text-slate-400" />
                  <span className="truncate">{listing.seller.fullAddress || listing.seller.city || 'Thành viên TechMarket'}</span>
                </p>
              </div>
            </div>
            <Link href={`/shops/${listing.seller.id}`} className="mt-4 flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2.5 text-xs font-semibold text-slate-700 hover:border-cyan-200 hover:bg-cyan-50 hover:text-cyan-700"><Store className="h-4 w-4" /> Xem gian hàng <ExternalLink className="h-3.5 w-3.5" /></Link>
          </div>
        </aside>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <h2 className="text-base font-semibold text-slate-900">Mô tả</h2>
          <p className="mt-4 whitespace-pre-line text-sm leading-7 text-slate-700">{listing.description}</p>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <h2 className="text-base font-semibold text-slate-900">Thông tin sản phẩm</h2>
          {specEntries.length > 0 ? (
            <dl className="mt-4 divide-y divide-slate-100 text-sm">
              {specEntries.map((spec) => (
                <div key={spec.key} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] gap-4 py-3 first:pt-0 last:pb-0">
                  <dt className="text-slate-500">{spec.label}</dt>
                  <dd className="text-right font-medium text-slate-800">{spec.value}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="mt-4 text-sm text-slate-500">Người đăng chưa bổ sung thông số chi tiết.</p>
          )}
        </section>
      </div>

      {(videoUrl || pdfFiles.length > 0 || customSpecs.length > 0) && (
        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          {videoUrl && (
            <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
              <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900"><Video className="h-5 w-5 text-cyan-600" /> Video sản phẩm</h2>
              <div className="mt-4 overflow-hidden rounded-xl bg-slate-100">
                {getYoutubeEmbedUrl(videoUrl) ? (
                  <div className="aspect-video"><iframe title="Video sản phẩm" src={getYoutubeEmbedUrl(videoUrl)} className="h-full w-full" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen /></div>
                ) : (
                  <video controls className="max-h-96 w-full"><source src={videoUrl} />Trình duyệt không hỗ trợ video.</video>
                )}
              </div>
            </section>
          )}
          {pdfFiles.length > 0 && (
            <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
              <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900"><FileText className="h-5 w-5 text-cyan-600" /> Tài liệu sản phẩm ({pdfFiles.length})</h2>
              <div className="mt-4 space-y-2">
                {pdfFiles.map((doc, idx) => (
                  <a key={`${doc.url}-${idx}`} href={doc.url} target="_blank" rel="noreferrer" className="flex items-center justify-between gap-3 rounded-xl border border-cyan-200 bg-cyan-50/60 p-3 text-sm font-semibold text-cyan-800 transition hover:bg-cyan-100">
                    <span className="flex items-center gap-2 truncate">
                      <FileText className="h-4 w-4 shrink-0 text-rose-600" />
                      <span className="truncate">{doc.name || `Tài liệu PDF ${idx + 1}`}</span>
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs shrink-0 font-medium text-cyan-700">Xem / Tải về <ExternalLink className="h-3.5 w-3.5" /></span>
                  </a>
                ))}
              </div>
            </section>
          )}
          {customSpecs.length > 0 && (
            <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 lg:col-span-2">
              <h2 className="text-base font-semibold text-slate-900">Thông số bổ sung</h2>
              <dl className="mt-4 grid gap-x-8 divide-y divide-slate-100 text-sm sm:grid-cols-2 sm:divide-y-0">
                {customSpecs.map(([key, value]) => <div key={key} className="flex justify-between gap-4 border-b border-slate-100 py-3"><dt className="text-slate-500">{key}</dt><dd className="text-right font-medium text-slate-800">{formatSpecValue(value)}</dd></div>)}
              </dl>
            </section>
          )}
        </div>
      )}

      {(warrantyInfo || testInfo) && (
        <section className="mt-6 rounded-2xl border border-cyan-100 bg-cyan-50/60 p-5 sm:p-6">
          <h2 className="text-base font-semibold text-slate-900">Chính sách sản phẩm</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {warrantyInfo && <div className="flex items-center gap-3 rounded-xl bg-white p-3"><ShieldCheck className="h-5 w-5 shrink-0 text-emerald-600" /><div><p className="text-xs text-slate-500">Bảo hành</p><p className="mt-0.5 text-sm font-semibold text-slate-800">{warrantyInfo}</p></div></div>}
            {testInfo && <div className="flex items-center gap-3 rounded-xl bg-white p-3"><PackageCheck className="h-5 w-5 shrink-0 text-cyan-600" /><div><p className="text-xs text-slate-500">Bao test</p><p className="mt-0.5 text-sm font-semibold text-slate-800">{testInfo}</p></div></div>}
          </div>
        </section>
      )}

      {showReportModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/40 p-4" onMouseDown={(event) => event.target === event.currentTarget && closeReport()}>
          <div role="dialog" aria-modal="true" aria-labelledby="report-title" className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-xl sm:p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="report-title" className="text-lg font-semibold text-slate-900">Báo cáo tin đăng</h2>
                <p className="mt-1 text-xs text-slate-500">Thông tin của bạn sẽ được gửi tới quản trị viên.</p>
              </div>
              <button type="button" onClick={closeReport} aria-label="Đóng" className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-50 hover:text-slate-700"><X className="h-5 w-5" /></button>
            </div>

            {reportSuccess ? (
              <div className="mt-5 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-700">Báo cáo đã được gửi. Cảm ơn bạn đã hỗ trợ cộng đồng.</div>
            ) : !isAuthenticated ? (
              <div className="mt-5 rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
                Vui lòng <Link href="/login" className="font-medium text-cyan-700">đăng nhập</Link> để gửi báo cáo.
              </div>
            ) : (
              <form onSubmit={handleSendReport} className="mt-5 space-y-4">
                <label className="block text-sm font-medium text-slate-700">
                  Lý do
                  <select value={reportReason} onChange={(event) => setReportReason(event.target.value)} className="mt-1.5 h-11 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-normal outline-none focus:border-cyan-400">
                    <option value="SCAM_FRAUD">Nghi ngờ lừa đảo</option>
                    <option value="FAKE_HARDWARE">Sản phẩm không đúng mô tả</option>
                    <option value="MISLEADING_PRICE">Giá hoặc nội dung gây hiểu nhầm</option>
                    <option value="SPAM_OTHER">Spam hoặc lý do khác</option>
                  </select>
                </label>
                <label className="block text-sm font-medium text-slate-700">
                  Mô tả
                  <textarea required minLength={10} rows={4} value={reportDescription} onChange={(event) => setReportDescription(event.target.value)} placeholder="Nêu ngắn gọn vấn đề bạn gặp phải..." className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm font-normal outline-none focus:border-cyan-400" />
                </label>
                <div className="flex justify-end gap-2 pt-1">
                  <button type="button" onClick={closeReport} className="rounded-lg px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50">Hủy</button>
                  <button type="submit" disabled={submittingReport} className="rounded-lg bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-50">{submittingReport ? 'Đang gửi...' : 'Gửi báo cáo'}</button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {showEditModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/40 p-4" onMouseDown={(event) => event.target === event.currentTarget && setShowEditModal(false)}>
          <form onSubmit={saveListingEdit} className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-5 shadow-xl sm:p-6">
            <div className="flex items-start justify-between gap-4"><div><h2 className="text-lg font-semibold text-slate-900">Chỉnh sửa tin đăng</h2><p className="mt-1 text-xs text-slate-500">Cập nhật nhanh thông tin hiển thị.</p></div><button type="button" onClick={() => setShowEditModal(false)} aria-label="Đóng" className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-50"><X className="h-5 w-5" /></button></div>
            <div className="mt-5 space-y-4"><label className="block text-sm font-medium text-slate-700">Tiêu đề<input required minLength={5} value={editTitle} onChange={(event) => setEditTitle(event.target.value)} className="mt-1.5 h-11 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm outline-none focus:border-cyan-400" /></label><div className="grid gap-4 sm:grid-cols-2"><label className="block text-sm font-medium text-slate-700">Giá<input required type="number" min="0" value={editPrice} onChange={(event) => setEditPrice(event.target.value)} className="mt-1.5 h-11 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm outline-none focus:border-cyan-400" /></label><label className="block text-sm font-medium text-slate-700">Tình trạng<select value={editCondition} onChange={(event) => setEditCondition(event.target.value)} className="mt-1.5 h-11 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm outline-none focus:border-cyan-400"><option value="NEW">Mới</option><option value="LIKE_NEW">Như mới</option><option value="GOOD">Tốt</option><option value="FAIR">Khá</option></select></label></div><label className="block text-sm font-medium text-slate-700">Mô tả<textarea required minLength={10} rows={5} value={editDescription} onChange={(event) => setEditDescription(event.target.value)} className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm outline-none focus:border-cyan-400" /></label></div>
            <div className="mt-6 flex justify-end gap-2"><button type="button" onClick={() => setShowEditModal(false)} className="rounded-lg px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50">Hủy</button><button type="submit" disabled={savingEdit} className="inline-flex items-center gap-2 rounded-lg bg-cyan-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-cyan-700 disabled:opacity-50">{savingEdit && <Loader2 className="h-4 w-4 animate-spin" />} Lưu thay đổi</button></div>
          </form>
        </div>
      )}
    </div>
  );
}
