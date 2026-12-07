import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  Flag,
  Loader2,
  MessageSquareText,
  Package,
  Store,
  XCircle,
} from 'lucide-react';
import Link from '@/components/ui/Link';
import StatusBadge, { type StatusTone } from '@/components/ui/StatusBadge';
import { apiRequest } from '@/services/axiosClient';
import type { ReportItem } from '@/features/admin/types';
import {
  reportActionLabel,
  reportReasonLabel,
} from '@/features/listing/config/reportReasonConfig';

const STATUS_META: Record<
  ReportItem['status'],
  { label: string; tone: StatusTone; icon: typeof Clock }
> = {
  PENDING: { label: 'Đang chờ xử lý', tone: 'warning', icon: Clock },
  RESOLVED: { label: 'Đã xử lý', tone: 'success', icon: CheckCircle2 },
  DISMISSED: { label: 'Chưa đủ căn cứ', tone: 'neutral', icon: XCircle },
};

export default function MyReportsPage() {
  const [statusFilter, setStatusFilter] = useState<'ALL' | ReportItem['status']>('ALL');

  const reportsQuery = useQuery({
    queryKey: ['my-reports'],
    queryFn: async () => {
      const response = await apiRequest<ReportItem[]>({ url: '/reports/my' });
      return response.success ? (response.data ?? []) : [];
    },
  });

  const reports = reportsQuery.data ?? [];

  const counts = useMemo(
    () => ({
      ALL: reports.length,
      PENDING: reports.filter((r) => r.status === 'PENDING').length,
      RESOLVED: reports.filter((r) => r.status === 'RESOLVED').length,
      DISMISSED: reports.filter((r) => r.status === 'DISMISSED').length,
    }),
    [reports],
  );

  const filtered =
    statusFilter === 'ALL'
      ? reports
      : reports.filter((report) => report.status === statusFilter);

  return (
    <main className="marketplace-container min-h-[70vh] py-6 text-slate-900">
      <section className="mx-auto max-w-4xl space-y-5">
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-base font-bold text-slate-900">
            <Flag className="h-5 w-5 text-red-500" />
            Báo cáo vi phạm của tôi
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            Theo dõi trạng thái xử lý và phản hồi từ Ban Quản Trị cho các báo cáo bạn đã gửi.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { key: 'ALL', label: 'Tất cả' },
              { key: 'PENDING', label: 'Chờ xử lý' },
              { key: 'RESOLVED', label: 'Đã xử lý' },
              { key: 'DISMISSED', label: 'Từ chối' },
            ] as const
          ).map((item) => {
            const active = statusFilter === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setStatusFilter(item.key)}
                className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300'
                }`}
              >
                {item.label} ({counts[item.key]})
              </button>
            );
          })}
        </div>
      </div>

      {reportsQuery.isLoading ? (
        <div className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white p-12 text-xs font-semibold text-slate-500">
          <Loader2 className="h-5 w-5 animate-spin text-slate-400" />
          Đang tải danh sách báo cáo...
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-white p-12 text-center">
          <Flag className="mx-auto h-8 w-8 text-slate-300" />
          <p className="mt-3 text-sm font-semibold text-slate-700">
            {reports.length === 0
              ? 'Bạn chưa gửi báo cáo vi phạm nào'
              : 'Không có báo cáo nào ở trạng thái này'}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Khi phát hiện tin đăng hoặc cửa hàng vi phạm, bạn có thể nhấn nút Báo cáo trên trang sản phẩm hoặc gian hàng.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((report) => {
            const meta = STATUS_META[report.status] ?? STATUS_META.PENDING;
            const actionText = reportActionLabel(report.actionTaken);
            const isListingReport = Boolean(report.listingId || report.listingTitle);

            return (
              <article
                key={report.id}
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition hover:border-slate-300 sm:p-5"
              >
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                  <div className="flex min-w-0 items-start gap-3">
                    {report.listingImageUrl ? (
                      <img
                        src={report.listingImageUrl}
                        alt={report.listingTitle || ''}
                        className="h-14 w-14 shrink-0 rounded-xl border border-slate-200 object-cover"
                      />
                    ) : (
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
                        {isListingReport ? (
                          <Package className="h-6 w-6" />
                        ) : (
                          <Store className="h-6 w-6" />
                        )}
                      </div>
                    )}

                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                          {isListingReport ? 'Tin đăng' : 'Cửa hàng / Người bán'}
                        </span>
                        <StatusBadge tone="danger">
                          {reportReasonLabel(report.reason)}
                        </StatusBadge>
                      </div>

                      {isListingReport ? (
                        report.listingId ? (
                          <Link
                            href={`/listings/${report.listingId}`}
                            className="inline-flex items-center gap-1 text-sm font-bold text-slate-900 hover:text-cyan-700 hover:underline"
                          >
                            <span className="line-clamp-1">
                              {report.listingTitle || 'Tin đăng đã bị ẩn / xóa'}
                            </span>
                            <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                          </Link>
                        ) : (
                          <div className="text-sm font-bold text-slate-900">
                            {report.listingTitle || 'Tin đăng đã bị xóa'}
                          </div>
                        )
                      ) : (
                        <div className="text-sm font-bold text-slate-900">
                          {report.shopName || report.sellerFullName || 'Người bán'}
                        </div>
                      )}

                      <p className="text-xs text-slate-500">
                        Gửi lúc {new Date(report.createdAt).toLocaleString('vi-VN')}
                        {report.shopName
                          ? ` · Cửa hàng: ${report.shopName}`
                          : report.sellerFullName
                            ? ` · Người bán: ${report.sellerFullName}`
                            : ''}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-col items-start gap-1.5 sm:items-end">
                    <StatusBadge tone={meta.tone}>{meta.label}</StatusBadge>
                    {actionText && report.status !== 'PENDING' && (
                      <span className="text-[11px] font-medium text-slate-500">
                        {actionText}
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-3 rounded-xl bg-slate-50 p-3 text-xs leading-5 text-slate-700">
                  <span className="font-semibold text-slate-900">Nội dung báo cáo: </span>
                  {report.description}
                </div>

                {report.status !== 'PENDING' && (
                  <div className="mt-3 flex items-start gap-2.5 rounded-xl border border-cyan-100 bg-cyan-50/60 p-3 text-xs text-slate-700">
                    <MessageSquareText className="mt-0.5 h-4 w-4 shrink-0 text-cyan-700" />
                    <div className="space-y-0.5">
                      <div className="font-semibold text-slate-900">
                        Phản hồi từ Ban Quản Trị
                        {report.resolvedAt
                          ? ` · ${new Date(report.resolvedAt).toLocaleString('vi-VN')}`
                          : ''}
                      </div>
                      <p className="leading-5">
                        {report.adminNote ||
                          (report.status === 'DISMISSED'
                            ? 'Ban Quản Trị đã xem xét và nhận thấy nội dung này chưa đủ căn cứ vi phạm.'
                            : 'Ban Quản Trị đã tiếp nhận và áp dụng biện pháp xử lý phù hợp.')}
                      </p>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
      </section>
    </main>
  );
}
