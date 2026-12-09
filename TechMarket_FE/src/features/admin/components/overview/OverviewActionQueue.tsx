import {
  ArrowRight,
  CheckCircle2,
  Clock3,
  MessageCircleWarning,
  ShieldAlert,
  Store,
} from "lucide-react";
import { Link } from "react-router-dom";
import { Skeleton } from "@/components/ui/antd";
import type { AdminStats } from "../../types";
import { formatOverviewCount } from "../../utils/overviewMetrics";

export function OverviewActionQueue({
  stats,
  loading,
}: {
  stats: AdminStats | null;
  loading: boolean;
}) {
  const items = [
    {
      key: "sellers",
      label: "Đăng ký cửa hàng",
      count: stats?.pendingSellerRequests,
      path: "/admin/sellers",
      icon: Store,
      unsupported: false,
    },
    {
      key: "listings",
      label: "Tin đăng chờ duyệt",
      count: stats?.pendingListings,
      path: "/admin/listings",
      icon: Clock3,
      unsupported: true,
    },
    {
      key: "reports",
      label: "Báo cáo vi phạm",
      count: stats?.unresolvedReports,
      path: "/admin/reports",
      icon: ShieldAlert,
      unsupported: false,
    },
    {
      key: "community",
      label: "Báo cáo cộng đồng",
      count: stats?.communityReports,
      path: "/admin/community",
      icon: MessageCircleWarning,
      unsupported: true,
    },
  ];
  const total =
    stats?.pendingSellerRequests !== undefined &&
    stats.unresolvedReports !== undefined
      ? stats.pendingSellerRequests +
        stats.unresolvedReports +
        (stats.pendingListings ?? 0) +
        (stats.communityReports ?? 0)
      : null;
  return (
    <section
      aria-labelledby="overview-queue-title"
      className="overflow-hidden rounded-[12px] border border-status-warning-border bg-white"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-status-warning-border bg-status-warning-soft px-5 py-4 sm:px-6">
        <h2
          id="overview-queue-title"
          className="text-base font-semibold text-slate-900"
        >
          Cần xử lý
        </h2>
        {total !== null && (
          <span
            className={`inline-flex items-center gap-2 text-sm font-medium ${total ? "text-status-warning-strong" : "text-status-success-strong"}`}
          >
            {!total && <CheckCircle2 className="h-4 w-4" aria-hidden="true" />}
            {total
              ? `${formatOverviewCount(total)} mục đang chờ`
              : "Đã xử lý hết các mục hiện có"}
          </span>
        )}
      </div>
      <div className="grid gap-x-6 px-5 py-2 sm:grid-cols-2 sm:px-6 xl:grid-cols-4">
        {items.map(({ key, label, count, path, icon: Icon, unsupported }) => {
          const content = (
            <>
              <Icon
                className={`h-5 w-5 shrink-0 ${count ? "text-status-warning" : "text-slate-400"}`}
                strokeWidth={1.6}
                aria-hidden="true"
              />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-slate-800">{label}</p>
                {!loading && stats && unsupported && count == null && (
                  <p className="mt-1 text-xs text-slate-500">Chưa hỗ trợ</p>
                )}
              </div>
              {loading ? (
                <Skeleton.Input
                  active
                  size="small"
                  style={{ width: 32, minWidth: 32 }}
                />
              ) : (
                <span
                  className={`text-xl font-semibold tabular-nums ${count ? "text-status-warning-strong" : "text-slate-500"}`}
                >
                  {formatOverviewCount(count)}
                </span>
              )}
              {count != null && (
                <ArrowRight
                  className="h-4 w-4 text-slate-400 group-hover:text-slate-900"
                  aria-hidden="true"
                />
              )}
            </>
          );
          return count != null ? (
            <Link
              key={key}
              to={path}
              className="admin-focus group flex items-center gap-3 rounded-lg py-5 transition-colors hover:bg-slate-50"
            >
              {content}
            </Link>
          ) : (
            <div key={key} className="flex items-center gap-3 py-5">
              {content}
            </div>
          );
        })}
      </div>
    </section>
  );
}
