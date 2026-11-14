import {
  ArrowDownRight,
  ArrowUpRight,
  Clock3,
  Package,
  ShieldAlert,
  Store,
  UserPlus,
  Users,
} from "lucide-react";
import { Skeleton } from "@/components/ui/antd";
import type { AdminStats } from "../../types";
import { trendOf } from "@/lib/stats";
import { formatOverviewCount } from "../../utils/overviewMetrics";

const cards = [
  { key: "totalUsers", label: "Tổng người dùng", icon: Users },
  { key: "newUsers7Days", label: "Người dùng mới 7 ngày", icon: UserPlus },
  { key: "activeShops", label: "Cửa hàng đang hoạt động", icon: Store },
  { key: "activeListings", label: "Tin đăng đang hoạt động", icon: Package },
  { key: "pendingListings", label: "Tin đăng chờ duyệt", icon: Clock3 },
  { key: "unresolvedReports", label: "Báo cáo chưa xử lý", icon: ShieldAlert },
] as const;

export function OverviewKpiCards({
  stats,
  loading,
}: {
  stats: AdminStats | null;
  loading: boolean;
}) {
  const trend =
    stats?.newUsers7Days !== undefined &&
    stats.previousNewUsers7Days !== undefined
      ? trendOf(stats.newUsers7Days, stats.previousNewUsers7Days)
      : null;
  return (
    <section
      aria-label="Thống kê nền tảng"
      className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6"
    >
      {cards.map(({ key, label, icon: Icon }) => (
        <article
          key={key}
          className="flex flex-col rounded-[12px] border border-slate-200 bg-white p-5 shadow-xs"
        >
          <div className="flex items-start justify-between gap-2">
            <p className="text-sm font-medium leading-6 text-slate-500">
              {label}
            </p>
            <Icon
              className={`mt-1 h-4 w-4 shrink-0 ${key === "unresolvedReports" && stats?.unresolvedReports ? "text-status-warning" : "text-slate-400"}`}
              aria-hidden="true"
              strokeWidth={1.6}
            />
          </div>
          <div className="mt-4 text-3xl font-semibold tracking-tight text-slate-900 tabular-nums">
            {loading ? (
              <Skeleton.Input
                active
                size="small"
                style={{ width: 72, minWidth: 72 }}
              />
            ) : (
              formatOverviewCount(stats?.[key])
            )}
          </div>
          {key === "newUsers7Days" && trend && (
            <p className="mt-3 text-xs leading-5 text-slate-500">
              <span
                className={`mr-1 inline-flex items-center font-medium ${trend.direction === "up" ? "text-status-success-strong" : "text-slate-600"}`}
              >
                {trend.direction === "up" && (
                  <ArrowUpRight className="mr-0.5 h-3 w-3" aria-hidden="true" />
                )}
                {trend.direction === "down" && (
                  <ArrowDownRight
                    className="mr-0.5 h-3 w-3"
                    aria-hidden="true"
                  />
                )}
                {trend.text}
              </span>
              so với 7 ngày trước
            </p>
          )}
          {key === "pendingListings" &&
            stats &&
            stats.pendingListings == null && (
              <p className="mt-3 text-xs text-slate-500">
                Chưa hỗ trợ duyệt tin
              </p>
            )}
        </article>
      ))}
    </section>
  );
}
