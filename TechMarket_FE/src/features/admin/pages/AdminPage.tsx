import { Download } from "lucide-react";
import { OverviewKpiCards } from "../components/overview/OverviewKpiCards";
import { OverviewActionQueue } from "../components/overview/OverviewActionQueue";
import { OverviewActivityChart } from "../components/overview/OverviewActivityChart";
import { OverviewQualityMetrics } from "../components/overview/OverviewQualityMetrics";
import { OverviewRecentActivity } from "../components/overview/OverviewRecentActivity";
import { useAdminWorkspace } from "../hooks/useAdminWorkspace";
import { downloadCsv } from "@/lib/exportReport";

export default function AdminDashboardPage() {
  const {
    stats,
    loadingStats,
    refreshingStats,
    refreshStats,
    overviewDays,
    setOverviewDays,
  } = useAdminWorkspace();

  const handleExportAdminCsv = () => {
    if (!stats) return;
    downloadCsv(`bao-cao-he-thong-techmarket-${overviewDays}ngay.csv`, [
      {
        title: `TỔNG QUAN HỆ THỐNG TECHMARKET (${overviewDays} ngày${stats.from && stats.to ? ` · ${stats.from} đến ${stats.to}` : ""})`,
        headers: ["Chỉ số", "Giá trị"],
        rows: [
          ["Tổng người dùng", stats.totalUsers],
          ["Người dùng đã xác thực", stats.verifiedUsers],
          ["Tổng cửa hàng (Seller)", stats.totalSellers],
          ["Cửa hàng đang hoạt động", stats.activeShops ?? 0],
          ["Tổng tin đăng", stats.totalListings],
          ["Tin đăng đang hoạt động", stats.activeListings],
          ["Tin đăng chờ kiểm duyệt", stats.pendingListings ?? 0],
          ["Hồ sơ mở shop chờ duyệt", stats.pendingSellerRequests ?? 0],
          ["Báo cáo vi phạm chưa xử lý", stats.unresolvedReports ?? 0],
        ],
      },
      {
        title: "HOẠT ĐỘNG THEO NGÀY",
        headers: ["Ngày", "Người dùng mới", "Tin đăng mới", "Cửa hàng mới"],
        rows: (stats.dailyActivity ?? []).map((row) => [
          row.date,
          row.usersNew,
          row.listingsNew,
          row.shopsNew,
        ]),
      },
    ]);
  };

  return (
    <div className="space-y-6" aria-busy={refreshingStats}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Tổng quan hệ thống</h1>
          <p className="text-xs text-slate-500">
            Theo dõi chỉ số tăng trưởng, hàng đợi kiểm duyệt và chất lượng nền tảng.
          </p>
        </div>
        <button
          type="button"
          disabled={!stats}
          onClick={handleExportAdminCsv}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 text-sm font-medium text-slate-700 transition-colors hover:border-slate-300 hover:text-slate-900 disabled:opacity-50"
        >
          <Download className="h-4 w-4" aria-hidden="true" />
          Xuất báo cáo CSV
        </button>
      </div>

      <OverviewKpiCards stats={stats} loading={loadingStats} />
      <OverviewActionQueue stats={stats} loading={loadingStats} />
      <div className="grid gap-6 xl:grid-cols-3">
        <div className="min-w-0 xl:col-span-2">
          <OverviewActivityChart
            stats={stats}
            loading={loadingStats}
            period={overviewDays}
            onPeriodChange={setOverviewDays}
            refreshing={refreshingStats}
            onRefresh={() => void refreshStats()}
          />
        </div>
        <OverviewQualityMetrics stats={stats} loading={loadingStats} />
      </div>
      <OverviewRecentActivity
        events={stats?.recentActivity}
        loading={loadingStats}
      />
    </div>
  );
}
