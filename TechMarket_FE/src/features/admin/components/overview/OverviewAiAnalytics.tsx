import {
  Bot,
  Cpu,
  ScanEye,
  ShieldCheck,
  Sparkles,
  Wallet,
} from "lucide-react";
import { Progress, Skeleton } from "@/components/ui/antd";
import { formatPrice } from "@/lib/format";
import type { AdminAiStats } from "../../types";
import { formatOverviewCount, overviewPercent } from "../../utils/overviewMetrics";

interface OverviewAiAnalyticsProps {
  aiStats: AdminAiStats | null;
  loading: boolean;
}

export function OverviewAiAnalytics({ aiStats, loading }: OverviewAiAnalyticsProps) {
  const buildConversionPct = overviewPercent(
    aiStats?.conversationsWithBuild,
    aiStats?.totalConversations,
  );
  const visionSuccessPct = overviewPercent(
    aiStats?.succeededVisionAnalyses,
    aiStats?.totalVisionAnalyses,
  );
  const totalModerated =
    (aiStats?.autoApprovedListings ?? 0) + (aiStats?.adminReviewedListings ?? 0);
  const autoModerationPct = overviewPercent(
    aiStats?.autoApprovedListings,
    totalModerated,
  );

  const purposeTotal = (aiStats?.purposeBreakdown ?? []).reduce(
    (sum, item) => sum + item.count,
    0,
  );
  const budgetTotal = (aiStats?.budgetRanges ?? []).reduce(
    (sum, item) => sum + item.count,
    0,
  );

  return (
    <section
      aria-labelledby="overview-ai-analytics-title"
      className="rounded-[12px] border border-slate-200 bg-white p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-lavender-100 text-lavender-900">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h2
              id="overview-ai-analytics-title"
              className="text-base font-semibold text-slate-900"
            >
              Hiệu quả hệ thống AI
            </h2>
            <p className="text-xs text-slate-500">
              Tổng hợp dữ liệu Trợ lý tư vấn AI, Tự Build PC, AI Vision nhận diện linh kiện và AI kiểm duyệt tin đăng.
            </p>
          </div>
        </div>
        {aiStats && aiStats.averageBudget > 0 && (
          <div className="inline-flex items-center gap-1.5 rounded-full border border-lavender-200 bg-lavender-100/70 px-3 py-1 text-xs font-semibold text-lavender-900">
            <Wallet className="h-3.5 w-3.5" aria-hidden="true" />
            Ngân sách hỏi AI trung bình: {formatPrice(aiStats.averageBudget)}
          </div>
        )}
      </div>

      {loading ? (
        <div className="mt-5">
          <Skeleton active paragraph={{ rows: 6 }} title={false} />
        </div>
      ) : !aiStats ? (
        <p className="mt-4 text-sm text-slate-500">
          Chưa tải được dữ liệu thống kê AI.
        </p>
      ) : (
        <div className="mt-5 space-y-6">
          {/* 4 AI KPI Cards */}
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                <span>Phiên tư vấn AI</span>
                <Bot className="h-4 w-4 text-lavender-900" aria-hidden="true" />
              </div>
              <p className="mt-2 text-2xl font-bold tabular-nums text-slate-900">
                {formatOverviewCount(aiStats.totalConversations)}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {formatOverviewCount(aiStats.conversationsWithBuild)} phiên ra cấu hình
                {buildConversionPct !== null ? ` (${buildConversionPct.toFixed(0)}%)` : ""} ·{" "}
                {formatOverviewCount(aiStats.totalUserPrompts)} lượt hỏi
              </p>
            </div>

            <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                <span>Cấu hình PC đã lưu</span>
                <Cpu className="h-4 w-4 text-slate-700" aria-hidden="true" />
              </div>
              <p className="mt-2 text-2xl font-bold tabular-nums text-slate-900">
                {formatOverviewCount(aiStats.totalSavedBuilds)}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Từ {formatOverviewCount(aiStats.uniqueBuildOwners)} người dùng ·{" "}
                {formatOverviewCount(aiStats.uniqueAiUsers)} người dùng chat AI
              </p>
            </div>

            <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                <span>Phân tích ảnh AI Vision</span>
                <ScanEye className="h-4 w-4 text-cyan-700" aria-hidden="true" />
              </div>
              <p className="mt-2 text-2xl font-bold tabular-nums text-slate-900">
                {formatOverviewCount(aiStats.totalVisionAnalyses)}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Thành công {formatOverviewCount(aiStats.succeededVisionAnalyses)}
                {visionSuccessPct !== null ? ` (${visionSuccessPct.toFixed(1)}%)` : ""} · Lỗi{" "}
                {formatOverviewCount(aiStats.failedVisionAnalyses)}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                <span>AI tự động duyệt tin</span>
                <ShieldCheck className="h-4 w-4 text-emerald-700" aria-hidden="true" />
              </div>
              <p className="mt-2 text-2xl font-bold tabular-nums text-slate-900">
                {autoModerationPct !== null ? `${autoModerationPct.toFixed(1)}%` : "—"}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                AI duyệt {formatOverviewCount(aiStats.autoApprovedListings)} · Admin duyệt{" "}
                {formatOverviewCount(aiStats.adminReviewedListings)}
              </p>
            </div>
          </div>

          {/* 2 Breakdown Charts */}
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Purpose Breakdown */}
            <div className="rounded-xl border border-slate-200/80 p-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-slate-900">
                  Nhu cầu tư vấn AI phổ biến
                </h3>
                <span className="text-xs text-slate-500">
                  {formatOverviewCount(purposeTotal)} lượt chọn
                </span>
              </div>
              {aiStats.purposeBreakdown.length === 0 ? (
                <p className="mt-4 text-xs text-slate-400">
                  Chưa có dữ liệu phân loại nhu cầu từ các phiên tư vấn AI.
                </p>
              ) : (
                <div className="mt-4 space-y-3">
                  {aiStats.purposeBreakdown.map((item) => {
                    const pct = purposeTotal > 0 ? Math.round((item.count / purposeTotal) * 100) : 0;
                    return (
                      <div key={item.code}>
                        <div className="mb-1 flex items-center justify-between text-xs">
                          <span className="font-medium text-slate-700">{item.label}</span>
                          <span className="font-semibold tabular-nums text-slate-900">
                            {formatOverviewCount(item.count)} ({pct}%)
                          </span>
                        </div>
                        <Progress
                          percent={pct}
                          showInfo={false}
                          strokeColor="#6d28d9"
                          railColor="var(--tm-surface-muted)"
                          size="small"
                        />
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Budget Range Breakdown */}
            <div className="rounded-xl border border-slate-200/80 p-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-slate-900">
                  Phân bổ ngân sách người dùng hỏi AI
                </h3>
                <span className="text-xs text-slate-500">
                  {formatOverviewCount(budgetTotal)} phiên có ngân sách
                </span>
              </div>
              {budgetTotal === 0 ? (
                <p className="mt-4 text-xs text-slate-400">
                  Chưa có phiên tư vấn nào cung cấp ngân sách cụ thể.
                </p>
              ) : (
                <div className="mt-4 space-y-3">
                  {aiStats.budgetRanges.map((item) => {
                    const pct = budgetTotal > 0 ? Math.round((item.count / budgetTotal) * 100) : 0;
                    return (
                      <div key={item.code}>
                        <div className="mb-1 flex items-center justify-between text-xs">
                          <span className="font-medium text-slate-700">{item.label}</span>
                          <span className="font-semibold tabular-nums text-slate-900">
                            {formatOverviewCount(item.count)} ({pct}%)
                          </span>
                        </div>
                        <Progress
                          percent={pct}
                          showInfo={false}
                          strokeColor="var(--tm-primary)"
                          railColor="var(--tm-surface-muted)"
                          size="small"
                        />
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
