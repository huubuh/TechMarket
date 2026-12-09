import type { OrderStatus, OrderStatusCount } from '@/features/order/services/orderApi';

// Gộp trạng thái đơn thành các nhóm dễ đọc, mỗi nhóm một màu.
const GROUPS: Array<{ label: string; statuses: OrderStatus[]; dot: string }> = [
  { label: 'Chờ thanh toán', statuses: ['AWAITING_PAYMENT'], dot: 'bg-slate-300' },
  { label: 'Đang xử lý', statuses: ['PENDING', 'CONFIRMED'], dot: 'bg-amber-400' },
  { label: 'Đang giao', statuses: ['SHIPPING', 'DELIVERED'], dot: 'bg-sky-500' },
  { label: 'Hoàn tất', statuses: ['COMPLETED'], dot: 'bg-emerald-500' },
  { label: 'Đã hủy', statuses: ['CANCELLED'], dot: 'bg-rose-500' },
];

/** Số đơn đặt trong kỳ theo nhóm trạng thái. */
export default function OrderStatusBreakdown({ counts }: { counts: OrderStatusCount[] }) {
  const groups = GROUPS.map((group) => ({
    ...group,
    count: counts.filter((item) => group.statuses.includes(item.status)).reduce((sum, item) => sum + item.count, 0),
  }));
  const total = groups.reduce((sum, group) => sum + group.count, 0);
  const percentOf = (count: number) => (total > 0 ? (count / total) * 100 : 0);

  return (
    <section aria-labelledby="order-status-title" className="rounded-[12px] border border-slate-200 bg-white p-6">
      <div className="flex items-baseline justify-between gap-2">
        <h2 id="order-status-title" className="text-base font-semibold text-slate-900">Đơn đặt trong kỳ</h2>
        {total > 0 && <span className="text-sm tabular-nums text-slate-500">{total} đơn</span>}
      </div>
      {total ? (
        <>
          <div className="mt-5 flex h-2 gap-0.5 overflow-hidden rounded-full bg-slate-100" aria-hidden="true">
            {groups.filter((group) => group.count > 0).map((group) => (
              <div key={group.label} className={group.dot} style={{ width: `${percentOf(group.count)}%` }} />
            ))}
          </div>
          <ul className="mt-4 divide-y divide-slate-100">
            {groups.map((group) => (
              <li key={group.label} className="flex items-center gap-2.5 py-2 text-sm">
                <span className={`h-2 w-2 shrink-0 rounded-full ${group.dot}`} aria-hidden="true" />
                <span className="flex-1 text-slate-700">{group.label}</span>
                <span className="font-semibold tabular-nums text-slate-900">{group.count}</span>
                <span className="w-12 text-right text-xs tabular-nums text-slate-400">
                  {percentOf(group.count).toLocaleString('vi-VN', { maximumFractionDigits: 1 })}%
                </span>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="mt-3 text-sm text-slate-500">Chưa có đơn nào.</p>
      )}
    </section>
  );
}
