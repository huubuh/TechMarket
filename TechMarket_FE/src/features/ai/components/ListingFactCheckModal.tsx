import { useEffect, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Flag,
  Globe,
  HelpCircle,
  Loader2,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Tag,
  XCircle,
} from 'lucide-react';
import { Button, Modal } from '@/components/ui/antd';
import { apiRequest } from '@/services/axiosClient';
import { formatPrice } from '@/lib/format';

export interface ListingFactCheckData {
  listingId: string;
  listingTitle: string;
  productRecognized: string;
  verdict: 'VERIFIED' | 'WARNING' | 'HIGH_RISK' | 'UNVERIFIABLE';
  trustScore: number;
  groundedWithGoogle: boolean;
  summary: string;
  priceAssessment?: {
    verdict: 'FAIR' | 'SUSPICIOUSLY_LOW' | 'HIGH' | 'UNKNOWN';
    marketMinVnd?: number | null;
    marketMaxVnd?: number | null;
    comment?: string;
  } | null;
  specChecks: Array<{
    fieldLabel: string;
    sellerValue: string;
    officialValue: string;
    status: 'MATCH' | 'MISMATCH' | 'SUSPICIOUS' | 'UNVERIFIED';
    note?: string;
  }>;
  redFlags: string[];
  buyerTips: string[];
  sources: Array<{
    title: string;
    url: string;
  }>;
  googleSearchSpecsUrl: string;
  googleSearchPriceUrl: string;
  checkedAt?: string;
  cached?: boolean;
}

interface ListingFactCheckModalProps {
  open: boolean;
  onClose: () => void;
  listingId: string;
  listingTitle: string;
  listingPrice: number;
  isOwnListing?: boolean;
  onOpenReport?: () => void;
}

const VERDICT_STYLES: Record<
  ListingFactCheckData['verdict'],
  {
    label: string;
    boxClass: string;
    badgeClass: string;
    scoreClass: string;
    icon: typeof ShieldCheck;
  }
> = {
  VERIFIED: {
    label: 'Thông số khớp chuẩn hãng',
    boxClass: 'border-emerald-200 bg-emerald-50/70 text-emerald-950',
    badgeClass: 'bg-emerald-600 text-white',
    scoreClass: 'text-emerald-700',
    icon: ShieldCheck,
  },
  WARNING: {
    label: 'Cần kiểm tra thêm trước khi mua',
    boxClass: 'border-amber-200 bg-amber-50/75 text-amber-950',
    badgeClass: 'bg-amber-600 text-white',
    scoreClass: 'text-amber-700',
    icon: AlertTriangle,
  },
  HIGH_RISK: {
    label: 'Cảnh báo sai lệch / Nghi vấn',
    boxClass: 'border-red-200 bg-red-50/80 text-red-950',
    badgeClass: 'bg-red-600 text-white',
    scoreClass: 'text-red-700',
    icon: ShieldAlert,
  },
  UNVERIFIABLE: {
    label: 'Chưa đủ dữ liệu xác minh tự động',
    boxClass: 'border-slate-200 bg-slate-50 text-slate-900',
    badgeClass: 'bg-slate-700 text-white',
    scoreClass: 'text-slate-700',
    icon: HelpCircle,
  },
};

const SPEC_STATUS_META: Record<
  ListingFactCheckData['specChecks'][number]['status'],
  { label: string; className: string; icon: typeof CheckCircle2 }
> = {
  MATCH: {
    label: 'Khớp chuẩn',
    className: 'bg-emerald-50 text-emerald-700 ring-emerald-200/80',
    icon: CheckCircle2,
  },
  MISMATCH: {
    label: 'Sai lệch',
    className: 'bg-red-50 text-red-700 ring-red-200/80',
    icon: XCircle,
  },
  SUSPICIOUS: {
    label: 'Vô lý / Nghi vấn',
    className: 'bg-red-100 text-red-800 ring-red-300/80',
    icon: AlertTriangle,
  },
  UNVERIFIED: {
    label: 'Chưa rõ',
    className: 'bg-slate-100 text-slate-600 ring-slate-200',
    icon: HelpCircle,
  },
};

const PRICE_VERDICT_META: Record<
  NonNullable<ListingFactCheckData['priceAssessment']>['verdict'],
  { label: string; className: string }
> = {
  FAIR: { label: 'Mức giá hợp lý', className: 'bg-emerald-50 text-emerald-700' },
  SUSPICIOUSLY_LOW: {
    label: 'Giá thấp bất thường — cảnh giác',
    className: 'bg-red-50 text-red-700',
  },
  HIGH: { label: 'Cao hơn mặt bằng chung', className: 'bg-amber-50 text-amber-800' },
  UNKNOWN: { label: 'Cần tham khảo thêm', className: 'bg-slate-100 text-slate-600' },
};

export default function ListingFactCheckModal({
  open,
  onClose,
  listingId,
  listingTitle,
  listingPrice,
  isOwnListing = false,
  onOpenReport,
}: ListingFactCheckModalProps) {
  const [result, setResult] = useState<ListingFactCheckData | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const factCheckMutation = useMutation({
    mutationFn: (refresh: boolean) =>
      apiRequest<ListingFactCheckData>({
        url: `/ai/listings/${listingId}/fact-check`,
        method: 'POST',
        params: refresh ? { refresh: true } : undefined,
      }),
    onSuccess: (response) => {
      if (response.success && response.data) {
        setResult(response.data);
        setErrorMsg(null);
      } else {
        setErrorMsg(response.message || 'Không thể kiểm chứng sản phẩm lúc này.');
      }
    },
    onError: (err) => {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Không thể kết nối tới dịch vụ AI kiểm chứng. Vui lòng thử lại.',
      );
    },
  });

  useEffect(() => {
    if (!open) return;
    if (result?.listingId === listingId) return;
    setResult(null);
    setErrorMsg(null);
    factCheckMutation.mutate(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, listingId]);

  const loading = factCheckMutation.isPending;
  const verdictStyle = result ? VERDICT_STYLES[result.verdict] ?? VERDICT_STYLES.WARNING : null;
  const VerdictIcon = verdictStyle?.icon ?? ShieldCheck;
  const priceMeta = result?.priceAssessment
    ? PRICE_VERDICT_META[result.priceAssessment.verdict] ?? PRICE_VERDICT_META.UNKNOWN
    : null;

  return (
    <Modal
      open={open}
      onCancel={onClose}
      footer={null}
      width={720}
      centered
      title={
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-lavender-100 text-lavender-900">
            <Sparkles className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-base font-bold text-slate-900">
              AI Kiểm chứng thông số &amp; giá thị trường
            </h2>
            <p className="truncate text-xs font-normal text-slate-500">
              Đối chiếu thông số người bán khai báo với dữ liệu gốc hãng &amp; Google Search
            </p>
          </div>
        </div>
      }
    >
      <div className="max-h-[76vh] space-y-4 overflow-y-auto pt-2 pr-1 text-sm">
        {loading ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 px-6 py-14 text-center">
            <Loader2 className="h-8 w-8 animate-spin text-lavender-900" />
            <div className="space-y-1">
              <p className="text-sm font-bold text-slate-900">
                AI đang tra cứu &amp; đối chiếu “{listingTitle}”...
              </p>
              <p className="text-xs text-slate-500">
                Đang kiểm tra tên sản phẩm gốc, đối chiếu từng thông số kỹ thuật và so sánh mặt bằng giá Việt Nam.
              </p>
            </div>
          </div>
        ) : errorMsg ? (
          <div className="space-y-4 rounded-2xl border border-red-200 bg-red-50/70 p-5 text-center">
            <AlertTriangle className="mx-auto h-8 w-8 text-red-500" />
            <div className="space-y-1">
              <p className="font-semibold text-red-900">{errorMsg}</p>
              <p className="text-xs text-red-700">
                Bạn có thể thử kiểm chứng lại hoặc tra cứu nhanh trực tiếp trên Google.
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-2">
              <Button onClick={() => factCheckMutation.mutate(true)}>Thử lại</Button>
              <a
                href={`https://www.google.com/search?q=${encodeURIComponent(`${listingTitle} thông số kỹ thuật specs`)}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
              >
                <Search className="h-3.5 w-3.5" />
                Tra cứu trên Google
              </a>
            </div>
          </div>
        ) : result && verdictStyle ? (
          <>
            {/* Khối kết luận & Điểm tin cậy */}
            <div className={`rounded-2xl border p-4 ${verdictStyle.boxClass}`}>
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                <div className="flex items-start gap-3">
                  <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${verdictStyle.badgeClass}`}>
                    <VerdictIcon className="h-5 w-5" />
                  </div>
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-sm font-bold">{verdictStyle.label}</span>
                      {result.groundedWithGoogle && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-white/80 px-2 py-0.5 text-[10px] font-semibold text-slate-700 ring-1 ring-slate-200">
                          <Globe className="h-3 w-3 text-emerald-600" />
                          Đã đối chiếu Google Search
                        </span>
                      )}
                      {result.cached && (
                        <span className="rounded-full bg-white/70 px-2 py-0.5 text-[10px] font-medium text-slate-500">
                          Từ bộ nhớ đệm
                        </span>
                      )}
                    </div>
                    <p className="text-xs opacity-85">
                      Sản phẩm gốc nhận diện:{' '}
                      <strong className="font-semibold">{result.productRecognized}</strong>
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-baseline gap-1 rounded-xl bg-white/90 px-3.5 py-2 ring-1 ring-black/5">
                  <span className={`text-2xl font-extrabold tabular-nums ${verdictStyle.scoreClass}`}>
                    {result.trustScore}
                  </span>
                  <span className="text-xs font-semibold text-slate-400">/100</span>
                </div>
              </div>

              <p className="mt-3 text-xs leading-5 opacity-95">{result.summary}</p>
            </div>

            {/* Cảnh báo đỏ nếu phát hiện dấu hiệu sai lệch / lừa đảo */}
            {result.redFlags.length > 0 && (
              <div className="rounded-2xl border border-red-200 bg-red-50/60 p-4">
                <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-red-800">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-red-600" />
                  Dấu hiệu bất thường cần cảnh giác ({result.redFlags.length})
                </h3>
                <ul className="mt-2 space-y-1.5 text-xs text-red-900">
                  {result.redFlags.map((flag, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-red-500" />
                      <span className="leading-5">{flag}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Bảng đối chiếu từng thông số kỹ thuật */}
            {result.specChecks.length > 0 && (
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                <div className="border-b border-slate-100 bg-slate-50/80 px-4 py-2.5 text-xs font-bold text-slate-700">
                  Bảng đối chiếu thông số kỹ thuật (Người bán ghi vs Chuẩn hãng)
                </div>
                <div className="divide-y divide-slate-100">
                  {result.specChecks.map((check, idx) => {
                    const meta = SPEC_STATUS_META[check.status] ?? SPEC_STATUS_META.UNVERIFIED;
                    const StatusIcon = meta.icon;
                    return (
                      <div key={`${check.fieldLabel}-${idx}`} className="p-3.5 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-bold text-slate-900">{check.fieldLabel}</span>
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ${meta.className}`}
                          >
                            <StatusIcon className="h-3 w-3" />
                            {meta.label}
                          </span>
                        </div>
                        <div className="mt-2 grid gap-2 sm:grid-cols-2">
                          <div className="rounded-lg bg-slate-50 px-2.5 py-1.5">
                            <span className="block text-[10px] font-medium text-slate-400">
                              Người bán khai báo
                            </span>
                            <span className="font-semibold text-slate-800">
                              {check.sellerValue}
                            </span>
                          </div>
                          <div className="rounded-lg bg-slate-50 px-2.5 py-1.5">
                            <span className="block text-[10px] font-medium text-slate-400">
                              Thông số chuẩn hãng / Google
                            </span>
                            <span className="font-semibold text-slate-900">
                              {check.officialValue}
                            </span>
                          </div>
                        </div>
                        {check.note && (
                          <p className="mt-1.5 text-[11px] leading-4 text-slate-600">
                            {check.note}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Đánh giá giá bán so với thị trường */}
            {result.priceAssessment && priceMeta && (
              <div className="rounded-2xl border border-slate-200 bg-white p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-600">
                    <Tag className="h-3.5 w-3.5" />
                    So sánh giá thị trường Việt Nam
                  </h3>
                  <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${priceMeta.className}`}>
                    {priceMeta.label}
                  </span>
                </div>
                <div className="mt-2.5 flex flex-wrap items-center gap-4 text-xs">
                  <div>
                    <span className="text-slate-500">Giá tin đăng: </span>
                    <strong className="text-slate-900">{formatPrice(listingPrice)}</strong>
                  </div>
                  {result.priceAssessment.marketMinVnd && result.priceAssessment.marketMaxVnd && (
                    <div>
                      <span className="text-slate-500">Tham khảo thị trường: </span>
                      <strong className="text-slate-900">
                        {formatPrice(result.priceAssessment.marketMinVnd)} –{' '}
                        {formatPrice(result.priceAssessment.marketMaxVnd)}
                      </strong>
                    </div>
                  )}
                </div>
                {result.priceAssessment.comment && (
                  <p className="mt-2 text-xs leading-5 text-slate-600">
                    {result.priceAssessment.comment}
                  </p>
                )}
              </div>
            )}

            {/* Gợi ý kiểm tra thực tế cho người mua */}
            {result.buyerTips.length > 0 && (
              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                <h3 className="text-xs font-bold uppercase tracking-wide text-slate-600">
                  Mẹo kiểm tra trước khi xuống tiền
                </h3>
                <ul className="mt-2 space-y-1.5 text-xs text-slate-700">
                  {result.buyerTips.map((tip, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                      <span className="leading-5">{tip}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Nguồn tham khảo & Tra cứu nhanh trên Google */}
            <div className="space-y-2.5 rounded-2xl border border-slate-200 bg-white p-4">
              <div className="text-xs font-bold uppercase tracking-wide text-slate-600">
                Tự kiểm chứng thêm trên Google
              </div>
              <div className="flex flex-wrap gap-2">
                <a
                  href={result.googleSearchSpecsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 transition hover:border-slate-300 hover:bg-slate-100"
                >
                  <Search className="h-3.5 w-3.5" />
                  Tra thông số gốc trên Google
                  <ExternalLink className="h-3 w-3 text-slate-400" />
                </a>
                <a
                  href={result.googleSearchPriceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 transition hover:border-slate-300 hover:bg-slate-100"
                >
                  <Tag className="h-3.5 w-3.5" />
                  Tra giá bán trên Google
                  <ExternalLink className="h-3 w-3 text-slate-400" />
                </a>
              </div>

              {result.sources.length > 0 && (
                <div className="border-t border-slate-100 pt-2.5">
                  <div className="mb-1.5 text-[11px] font-semibold text-slate-500">
                    Nguồn đối chiếu từ Google Search:
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {result.sources.map((src) => (
                      <a
                        key={src.url}
                        href={src.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex max-w-[260px] items-center gap-1 truncate rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-200"
                      >
                        <Globe className="h-3 w-3 shrink-0 text-slate-400" />
                        <span className="truncate">{src.title}</span>
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Chân modal */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
              <button
                type="button"
                onClick={() => factCheckMutation.mutate(true)}
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Kiểm chứng lại
              </button>

              <div className="flex items-center gap-2">
                {!isOwnListing &&
                  onOpenReport &&
                  (result.verdict === 'HIGH_RISK' || result.verdict === 'WARNING') && (
                    <Button
                      danger
                      icon={<Flag className="h-3.5 w-3.5" />}
                      onClick={() => {
                        onClose();
                        onOpenReport();
                      }}
                    >
                      Báo cáo tin sai sự thật
                    </Button>
                  )}
                <Button type="primary" onClick={onClose}>
                  Đã hiểu
                </Button>
              </div>
            </div>
          </>
        ) : null}
      </div>
    </Modal>
  );
}
