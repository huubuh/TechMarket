import { Check, X } from 'lucide-react';

import type { OrderItemData, OrderStatus } from '@/features/order/services/orderApi';
import { carrierReportedAt, DELIVERING_STATUSES, PICKED_STATUSES } from '@/features/order/utils/carrierProgress';

interface Step {
  label: string;
  time?: string | null;
  cancelled?: boolean;
}

function reachedAt(order: OrderItemData, status: OrderStatus) {
  return order.history?.find((entry) => entry.toStatus === status)?.createdAt ?? null;
}

function buildSteps(order: OrderItemData): Step[] {
  const delivery = order.shippingMethod === 'DELIVERY';
  const steps: Step[] = [{ label: 'Đặt hàng', time: order.createdAt }];
  if (order.paymentMethod === 'VNPAY') steps.push({ label: 'Thanh toán', time: order.paidAt });
  steps.push({ label: 'Xác nhận', time: reachedAt(order, 'CONFIRMED') });
  if (delivery) {
    // Chỉ tính đã lấy hàng khi hãng báo về.
    steps.push({ label: 'Lấy hàng', time: carrierReportedAt(order, PICKED_STATUSES) });
    steps.push({ label: 'Đang giao', time: carrierReportedAt(order, DELIVERING_STATUSES) });
    steps.push({ label: 'Đã giao', time: reachedAt(order, 'DELIVERED') ?? order.deliveredAt });
  }
  steps.push({ label: delivery ? 'Hoàn tất' : 'Đã nhận hàng', time: reachedAt(order, 'COMPLETED') });

  if (order.status !== 'CANCELLED') return steps;
  // Đơn hủy: giữ các bước đã qua rồi kết thúc bằng bước hủy.
  return [...steps.filter((step) => step.time), { label: 'Đã hủy', time: reachedAt(order, 'CANCELLED'), cancelled: true }];
}

export default function OrderStepper({ order }: { order: OrderItemData }) {
  const steps = buildSteps(order);
  // Bước sau xong thì các bước trước cũng tính là xong.
  const lastDoneIndex = steps.reduce((last, step, index) => (step.time ? index : last), 0);
  const currentIndex = order.status === 'CANCELLED' || order.status === 'COMPLETED' ? -1 : lastDoneIndex + 1;

  return (
    <div className="overflow-x-auto">
      <ol className="flex min-w-[32rem]">
        {steps.map((step, index) => {
          const done = index <= lastDoneIndex;
          const current = index === currentIndex;
          return (
            <li key={step.label} className="relative flex flex-1 flex-col items-center text-center">
              {index < steps.length - 1 && (
                <span
                  aria-hidden="true"
                  className={`absolute left-1/2 top-4 h-0.5 w-full ${index < lastDoneIndex ? (steps[index + 1].cancelled ? 'bg-status-danger' : 'bg-cyan-600') : 'bg-slate-200'}`}
                />
              )}
              <span
                aria-current={current ? 'step' : undefined}
                className={`relative z-10 flex h-8 w-8 items-center justify-center rounded-full border-2 text-xs font-semibold ${
                  step.cancelled
                    ? 'border-status-danger bg-status-danger text-white'
                    : done
                      ? 'border-cyan-600 bg-cyan-600 text-white'
                      : current
                        ? 'border-cyan-600 bg-white text-cyan-600'
                        : 'border-slate-200 bg-white text-slate-300'
                }`}
              >
                {step.cancelled ? <X className="h-4 w-4" /> : done ? <Check className="h-4 w-4" /> : index + 1}
              </span>
              <span className={`mt-2 text-xs ${step.cancelled ? 'font-semibold text-status-danger-strong' : current ? 'font-semibold text-slate-900' : done ? 'text-slate-700' : 'text-slate-400'}`}>
                {step.label}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
