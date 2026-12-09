import { OverviewKpiCards } from "../components/overview/OverviewKpiCards";
import { OverviewActionQueue } from "../components/overview/OverviewActionQueue";
import { OverviewActivityChart } from "../components/overview/OverviewActivityChart";
import { OverviewQualityMetrics } from "../components/overview/OverviewQualityMetrics";
import { OverviewRecentActivity } from "../components/overview/OverviewRecentActivity";
import { OverviewQuickLinks } from "../components/overview/OverviewQuickLinks";
import { useAdminWorkspace } from "../hooks/useAdminWorkspace";

export default function AdminDashboardPage() {
  const {
    stats,
    loadingStats,
    refreshingStats,
    refreshStats,
    overviewDays,
    setOverviewDays,
  } = useAdminWorkspace();
  return (
    <div className="space-y-6" aria-busy={refreshingStats}>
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
      <OverviewQuickLinks />
    </div>
  );
}
