import type { ChartConfig } from "@/components/ui/chart";
import type { OverviewSeries } from "../types";

export const overviewChartConfig = {
  usersNew: { label: "Người dùng mới", color: "var(--tm-primary)" },
  listingsNew: { label: "Tin đăng mới", color: "var(--color-category-sky)" },
  shopsNew: { label: "Cửa hàng mới", color: "var(--color-category-teal)" },
} satisfies Record<OverviewSeries, ChartConfig[string]>;
export const overviewSeriesOptions = Object.entries(overviewChartConfig).map(
  ([value, config]) => ({ value, label: config.label }),
);
