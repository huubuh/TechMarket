import { useState } from 'react';
import { CheckCircle2, ChevronDown, History, XCircle } from 'lucide-react';

import OrderSectionCard from '@/features/order/components/OrderSectionCard';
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

export default function OrderHistoryCard({ history }: { history: OrderHistoryEntry[] }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <OrderSectionCard
      title="Lịch sử đơn hàng"
      icon={<History className="h-4 w-4" />}
      aside={(
        <button
          type="button"
          aria-expanded={expanded}
          onClick={() => setExpanded((value) => !value)}
          className="flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900"
        >
          {expanded ? 'Ẩn' : 'Xem'}
          <ChevronDown className={`h-4 w-4 transition-transform ${expanded ? 'rotate-180' : ''}`} />
        </button>
      )}
    >
      {expanded ? (
        <ol className="space-y-3">
          {history.map((entry, index) => {
            // Mốc của hãng vận chuyển dùng nội dung báo làm tiêu đề.
            const carrierTitle = entry.actor === 'CARRIER' && entry.note ? entry.note : null;
            return (
              <li key={`${entry.createdAt}-${index}`} className="flex gap-2.5 text-sm">
                {entry.toStatus === 'CANCELLED'
                  ? <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                  : <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />}
                <div>
                  <p className="text-slate-900">{index === 0 ? 'Đơn hàng được tạo' : carrierTitle ?? HISTORY_TITLES[entry.toStatus]}</p>
                  <p className="text-xs text-slate-500">{formatTime(entry.createdAt)} · {ORDER_ACTOR_LABELS[entry.actor]}</p>
                  {entry.note && !carrierTitle && <p className="text-xs text-slate-600">{entry.note}</p>}
                </div>
              </li>
            );
          })}
        </ol>
      ) : (
        <p className="text-sm text-slate-500">{history.length} mốc cập nhật</p>
      )}
    </OrderSectionCard>
  );
}
