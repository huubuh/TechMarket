export const formatOverviewCount = (value: number | null | undefined) =>
  value == null ? "—" : value.toLocaleString("vi-VN");
export function overviewPercent(count?: number, total?: number): number | null {
  return count !== undefined && total !== undefined && total > 0
    ? Math.min(100, Math.max(0, (count / total) * 100))
    : null;
}
