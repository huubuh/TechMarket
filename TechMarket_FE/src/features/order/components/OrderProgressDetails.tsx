import { CheckCircle2, ChevronDown, XCircle } from 'lucide-react';

import { ORDER_ACTOR_LABELS } from '@/features/order/config/orderStatus';
import type { OrderHistoryEntry } from '@/features/order/services/orderApi';
import { formatTime } from '@/features/order/utils/orderFormatters';

const HISTORY_TITLES: Record<OrderHistoryEntry['toStatus'], string> = {
  AWAITING_PAYMENT: 'Đơn hàng được tạo',
  PENDING: 'Chờ người bán xác nhận',
  CONFIRMED: 'Người bán đã xác nhận',
  SHIPPING: 'Đã bàn giao cho vận chuyển',
  DELIVERED: 'Đã giao hàng',
  COMPLETED: 'Đơn hàng hoàn tất',
  CANCELLED: 'Đơn hàng đã hủy',
};

export default function OrderProgressDetails({ history }: { history: OrderHistoryEntry[] }) {
  return (
    <details className="group mt-4 border-t border-slate-100 pt-3">
      <summary className="flex w-fit cursor-pointer list-none items-center gap-1 rounded-sm text-xs font-medium text-slate-600 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-600/40 [&::-webkit-details-marker]:hidden">
        Xem chi tiết
        <ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" aria-hidden="true" />
      </summary>
        <ol className="mt-4 space-y-3">
          {history.map((entry, index) => {
            // Mốc của hãng vận chuyển dùng nội dung báo làm tiêu đề.
            // Mốc không đổi trạng thái (hoàn tiền, sửa thông tin...) dùng ghi chú làm tiêu đề.
            const sameStatus = index > 0 && history[index - 1].toStatus === entry.toStatus;
            const carrierTitle = (entry.actor === 'CARRIER' || sameStatus) && entry.note ? entry.note : null;
            return (
              <li key={`${entry.createdAt}-${index}`} className="flex gap-2.5 text-sm">
                {entry.toStatus === 'CANCELLED'
                  ? <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                  : <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />}
                <div>
                  <p className="text-slate-900">{carrierTitle ?? (index === 0 ? 'Đơn hàng được tạo' : HISTORY_TITLES[entry.toStatus])}</p>
                  <p className="text-xs text-slate-500">{formatTime(entry.createdAt)} · {ORDER_ACTOR_LABELS[entry.actor]}</p>
                  {entry.note && !carrierTitle && <p className="text-xs text-slate-600">{entry.note}</p>}
                </div>
              </li>
            );
          })}
        </ol>
    </details>
  );
}
