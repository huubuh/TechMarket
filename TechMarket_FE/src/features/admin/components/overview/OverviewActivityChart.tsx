import { useState } from "react";
import { RefreshCw } from "lucide-react";
import { CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts";
import { Button, Segmented, Select, Skeleton } from "@/components/ui/antd";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import {
  overviewChartConfig,
  overviewSeriesOptions,
} from "../../config/overviewChartConfig";
import type { AdminStats, OverviewPeriod, OverviewSeries } from "../../types";
import {
  formatOverviewCount,
  formatOverviewDate,
} from "../../utils/overviewMetrics";

interface Props {
  stats: AdminStats | null;
  loading: boolean;
  period: OverviewPeriod;
  onPeriodChange: (value: OverviewPeriod) => void;
  refreshing: boolean;
  onRefresh: () => void;
}
export function OverviewActivityChart({
  stats,
  loading,
  period,
  onPeriodChange,
  refreshing,
  onRefresh,
}: Props) {
  const [series, setSeries] = useState<OverviewSeries>("usersNew");
  const data = stats?.dailyActivity;
  const total = data?.reduce((sum, day) => sum + day[series], 0);
  return (
    <section
      aria-labelledby="overview-chart-title"
      className="min-w-0 rounded-[12px] border border-slate-200 bg-white p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2
          id="overview-chart-title"
          className="text-base font-semibold text-slate-900"
        >
          Tình hình nền tảng
        </h2>
        <div className="flex items-center gap-2">
          <Segmented<OverviewPeriod>
            aria-label="Khoảng thời gian biểu đồ"
            options={[
              { label: "7 ngày", value: 7 },
              { label: "30 ngày", value: 30 },
            ]}
            value={period}
            onChange={onPeriodChange}
          />
          <Button
            aria-label="Làm mới Tổng quan"
            title="Làm mới"
            loading={refreshing}
            onClick={onRefresh}
            icon={<RefreshCw className="h-4 w-4" />}
          />
        </div>
      </div>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <Select<OverviewSeries>
          aria-label="Chỉ số biểu đồ"
          className="w-44"
          value={series}
          onChange={setSeries}
          options={overviewSeriesOptions}
        />
        <span className="text-2xl font-semibold tabular-nums text-slate-900">
          {formatOverviewCount(total)}
        </span>
      </div>
      <div className="mt-6">
        {loading ? (
          <div
            className="flex h-70 items-center justify-center"
            aria-label="Đang tải biểu đồ"
          >
            <Skeleton active paragraph={{ rows: 5 }} title={false} />
          </div>
        ) : data?.length ? (
          <>
            <ChartContainer
              config={overviewChartConfig}
              className="h-70 w-full"
              aria-label={`${overviewChartConfig[series].label} trong ${period} ngày`}
            >
              <LineChart
                accessibilityLayer
                data={data}
                margin={{ top: 10, right: 10, left: -20, bottom: 4 }}
              >
                <CartesianGrid
                  vertical={false}
                  stroke="var(--tm-border-light)"
                />
                <XAxis
                  dataKey="date"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={12}
                  minTickGap={24}
                  tickFormatter={(value) => formatOverviewDate(String(value))}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  allowDecimals={false}
                  domain={[0, "auto"]}
                  width={48}
                />
                <ChartTooltip
                  cursor={{
                    stroke: "var(--tm-border)",
                    strokeDasharray: "4 4",
                  }}
                  content={
                    <ChartTooltipContent
                      labelFormatter={(value) =>
                        formatOverviewDate(String(value), true)
                      }
                    />
                  }
                />
                <Line
                  key={series}
                  type="linear"
                  dataKey={series}
                  stroke={`var(--color-${series})`}
                  strokeWidth={2.5}
                  dot={period === 7 ? { r: 3, strokeWidth: 0 } : false}
                  activeDot={{ r: 5 }}
                  isAnimationActive={false}
                />
              </LineChart>
            </ChartContainer>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
              <span>
                {stats?.from && stats.to
                  ? `${formatOverviewDate(stats.from, true)} – ${formatOverviewDate(stats.to, true)}`
                  : ""}
              </span>
              <span>
                {total === 0
                  ? "Chưa phát sinh trong khoảng thời gian này"
                  : "Các ngày đã hoàn tất"}
              </span>
            </div>
            <details className="mt-3 text-xs text-slate-500">
              <summary className="admin-focus cursor-pointer rounded-sm">
                Xem dữ liệu biểu đồ
              </summary>
              <div className="mt-3 max-h-48 overflow-auto">
                <table className="w-full text-left">
                  <caption className="sr-only">
                    {overviewChartConfig[series].label}
                  </caption>
                  <thead>
                    <tr>
                      <th className="py-2 font-medium">Ngày</th>
                      <th className="py-2 text-right font-medium">Số lượng</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.map((day) => (
                      <tr key={day.date}>
                        <td className="py-1">
                          {formatOverviewDate(day.date, true)}
                        </td>
                        <td className="py-1 text-right tabular-nums">
                          {formatOverviewCount(day[series])}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>
          </>
        ) : (
          <p className="flex h-70 items-center justify-center text-sm text-slate-500">
            Chưa có dữ liệu theo ngày.
          </p>
        )}
      </div>
    </section>
  );
}
