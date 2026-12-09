export const formatOverviewCount = (value: number | null | undefined) =>
  value == null ? "—" : value.toLocaleString("vi-VN");
export function overviewPercent(count?: number, total?: number): number | null {
  return count !== undefined && total !== undefined && total > 0
    ? Math.min(100, Math.max(0, (count / total) * 100))
    : null;
}
export function overviewTrend(current: number, previous: number) {
  if (previous === 0)
    return {
      text: current > 0 ? "Mới phát sinh" : "Không thay đổi",
      direction: current > 0 ? "up" : "flat",
    } as const;
  const percent = ((current - previous) / previous) * 100;
  const rounded = Math.abs(percent).toLocaleString("vi-VN", {
    maximumFractionDigits: 1,
  });
  return {
    text: `${percent > 0 ? "+" : percent < 0 ? "−" : ""}${rounded}%`,
    direction: percent > 0 ? "up" : percent < 0 ? "down" : "flat",
  } as const;
}
export function formatOverviewDate(value: string, full = false) {
  return new Date(`${value}T00:00:00`).toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    ...(full ? { year: "numeric" } : {}),
  });
}
