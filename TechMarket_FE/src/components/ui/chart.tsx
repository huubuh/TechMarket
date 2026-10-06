// Adapted from shadcn/ui Chart (MIT): https://ui.shadcn.com/docs/components/radix/chart
// Recharts 3 with TechMarket's shared color and typography tokens.
import * as React from "react";
import {
  ResponsiveContainer,
  Tooltip,
  type TooltipContentProps,
} from "recharts";
import { cn } from "@/lib/utils";

export type ChartConfig = Record<
  string,
  { label: React.ReactNode; color: string }
>;
const ChartContext = React.createContext<ChartConfig | null>(null);

export function ChartContainer({
  config,
  children,
  className,
  style,
  ...props
}: React.ComponentProps<"div"> & {
  config: ChartConfig;
  children: React.ComponentProps<typeof ResponsiveContainer>["children"];
}) {
  const colors = Object.fromEntries(
    Object.entries(config).map(([key, value]) => [
      `--color-${key}`,
      value.color,
    ]),
  );
  return (
    <ChartContext.Provider value={config}>
      <div
        data-slot="chart"
        className={cn(
          "min-w-0 text-xs [&_.recharts-cartesian-axis-tick_text]:fill-slate-500",
          className,
        )}
        style={{ ...colors, ...style } as React.CSSProperties}
        {...props}
      >
        <ResponsiveContainer initialDimension={{ width: 320, height: 280 }}>
          {children}
        </ResponsiveContainer>
      </div>
    </ChartContext.Provider>
  );
}

export const ChartTooltip = Tooltip;

export function ChartTooltipContent({
  active,
  payload,
  label,
  labelFormatter,
  className,
}: Partial<TooltipContentProps<number, string>> & { className?: string }) {
  const config = React.useContext(ChartContext);
  if (!config)
    throw new Error("ChartTooltipContent must be used within ChartContainer");
  if (!active || !payload?.length) return null;
  return (
    <div
      className={cn(
        "grid min-w-40 gap-3 rounded-lg border border-slate-200 bg-white p-3 text-xs text-slate-900 shadow-md",
        className,
      )}
    >
      <div className="font-medium">
        {labelFormatter ? labelFormatter(label, payload) : label}
      </div>
      {payload
        .filter((item) => item.type !== "none")
        .map((item) => {
          const key = String(item.dataKey ?? item.name);
          return (
            <div key={key} className="flex items-center gap-2">
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-sm"
                style={{ backgroundColor: config[key]?.color ?? item.color }}
              />
              <span className="flex-1 text-slate-500">
                {config[key]?.label ?? item.name}
              </span>
              <span className="font-semibold tabular-nums">
                {typeof item.value === "number"
                  ? item.value.toLocaleString("vi-VN")
                  : String(item.value ?? "—")}
              </span>
            </div>
          );
        })}
    </div>
  );
}
