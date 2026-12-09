import { Progress, Skeleton } from "@/components/ui/antd";
import type { AdminStats } from "../../types";
import {
  formatOverviewCount,
  overviewPercent,
} from "../../utils/overviewMetrics";

const metrics = [
  {
    count: "verifiedUsers",
    total: "totalUsers",
    label: "Người dùng đã xác thực",
    unit: "tài khoản",
    color: "var(--tm-primary)",
  },
  {
    count: "activeListings",
    total: "nonDraftListings",
    label: "Tin đăng đang hoạt động",
    unit: "tin ngoài bản nháp",
    color: "var(--color-category-sky)",
  },
  {
    count: "reportedListings",
    total: "nonDraftListings",
    label: "Tin đăng bị báo cáo",
    unit: "tin ngoài bản nháp",
    color: "var(--color-status-warning)",
  },
  {
    count: "approvedSellerRequests",
    total: "reviewedSellerRequests",
    label: "Đăng ký cửa hàng được duyệt",
    unit: "đơn đã xét duyệt",
    color: "var(--color-category-teal)",
  },
] as const;
export function OverviewQualityMetrics({
  stats,
  loading,
}: {
  stats: AdminStats | null;
  loading: boolean;
}) {
  return (
    <section
      aria-labelledby="overview-quality-title"
      className="rounded-[12px] border border-slate-200 bg-white p-5 sm:p-6"
    >
      <h2
        id="overview-quality-title"
        className="text-base font-semibold text-slate-900"
      >
        Chất lượng hệ thống
      </h2>
      {loading ? (
        <div className="mt-6">
          <Skeleton active paragraph={{ rows: 8 }} title={false} />
        </div>
      ) : (
        <div className="mt-6 space-y-6">
          {metrics.map(({ count, total, label, unit, color }) => {
            const value = stats?.[count];
            const denominator = stats?.[total];
            const percent = overviewPercent(value, denominator);
            return (
              <div key={count}>
                <div className="mb-2 flex items-center justify-between gap-3 text-sm">
                  <span className="text-slate-600">{label}</span>
                  <span className="font-semibold text-slate-900 tabular-nums">
                    {percent == null
                      ? "—"
                      : `${percent.toLocaleString("vi-VN", { maximumFractionDigits: 1 })}%`}
                  </span>
                </div>
                {percent == null ? (
                  <div
                    className="my-3 h-1.5 rounded-full bg-slate-100"
                    aria-hidden="true"
                  />
                ) : (
                  <Progress
                    aria-label={label}
                    percent={percent}
                    showInfo={false}
                    strokeColor={color}
                    railColor="var(--tm-surface-muted)"
                    size="small"
                  />
                )}
                <p className="mt-1 text-xs text-slate-500">
                  {percent !== null
                    ? `${formatOverviewCount(value)} / ${formatOverviewCount(denominator)} ${unit}`
                    : "Chưa đủ dữ liệu"}
                </p>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
