import { useId } from "react";
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts";

import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { formatShortDate } from "@/lib/stats";

interface TrendChartProps {
  /** Mỗi phần tử là một ngày, có trường `date` dạng yyyy-MM-dd. */
  data: Array<{ date: string }>;
  dataKey: string;
  config: ChartConfig;
  className?: string;
  "aria-label": string;
  /** Hiện điểm tròn ở mỗi ngày, dùng khi ít ngày. */
  showDots?: boolean;
  /** Tô nhạt vùng dưới đường. */
  filled?: boolean;
  yTickFormatter?: (value: number) => string;
}

/** Biểu đồ đường cong theo ngày, dùng chung cho các trang thống kê. */
export function TrendChart({
  data,
  dataKey,
  config,
  className,
  "aria-label": ariaLabel,
  showDots = false,
  filled = false,
  yTickFormatter,
}: TrendChartProps) {
  const fillId = useId();
  const color = `var(--color-${dataKey})`;

  return (
    <ChartContainer config={config} className={className} aria-label={ariaLabel}>
      <AreaChart accessibilityLayer data={data} margin={{ top: 10, right: 10, left: 0, bottom: 4 }}>
        <defs>
          <linearGradient id={fillId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity={0.12} />
            <stop offset="100%" stopColor={color} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} stroke="var(--tm-border-light)" />
        <XAxis
          dataKey="date"
          tickLine={false}
          axisLine={false}
          tickMargin={12}
          minTickGap={24}
          tickFormatter={(value) => formatShortDate(String(value))}
        />
        <YAxis
          tickLine={false}
          axisLine={false}
          allowDecimals={false}
          domain={[0, "auto"]}
          width={48}
          tickFormatter={yTickFormatter ? (value) => yTickFormatter(Number(value)) : undefined}
        />
        <ChartTooltip
          cursor={{ stroke: "var(--tm-border)", strokeDasharray: "4 4" }}
          content={<ChartTooltipContent labelFormatter={(value) => formatShortDate(String(value), true)} />}
        />
        <Area
          type="monotone"
          dataKey={dataKey}
          stroke={color}
          strokeWidth={2.5}
          fill={filled ? `url(#${fillId})` : "transparent"}
          dot={showDots ? { r: 3, strokeWidth: 0, fill: color } : false}
          activeDot={{ r: 5 }}
          isAnimationActive={false}
        />
      </AreaChart>
    </ChartContainer>
  );
}
