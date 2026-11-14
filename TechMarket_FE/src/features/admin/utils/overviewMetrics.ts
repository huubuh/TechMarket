export const formatOverviewCount = (value: number | null | undefined) =>
  value == null ? "—" : value.toLocaleString("vi-VN");
export function overviewPercent(count?: number, total?: number): number | null {
  return count !== undefined && total !== undefined && total > 0
    ? Math.min(100, Math.max(0, (count / total) * 100))
    : null;
}
export function formatOverviewDate(value: string, full = false) {
  return new Date(`${value}T00:00:00`).toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    ...(full ? { year: "numeric" } : {}),
  });
}
