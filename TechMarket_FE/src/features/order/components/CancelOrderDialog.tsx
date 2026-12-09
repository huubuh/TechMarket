import { useState } from 'react';

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { CANCEL_REASONS } from '@/features/order/config/orderStatus';
import type { OrderItemData } from '@/features/order/services/orderApi';

const OTHER = 'Khác';

interface CancelOrderDialogProps {
  order: OrderItemData | null;
  isSeller: boolean;
  onClose: () => void;
  onSubmit: (reason: string) => void;
}

export default function CancelOrderDialog({ order, isSeller, onClose, onSubmit }: CancelOrderDialogProps) {
  return (
    <AlertDialog open={Boolean(order)} onOpenChange={(open) => { if (!open) onClose(); }}>
      {order && <CancelOrderForm key={order.id} order={order} isSeller={isSeller} onSubmit={onSubmit} />}
    </AlertDialog>
  );
}

function CancelOrderForm({ order, isSeller, onSubmit }: { order: OrderItemData; isSeller: boolean; onSubmit: (reason: string) => void }) {
  const [choice, setChoice] = useState('');
  const [detail, setDetail] = useState('');
  const rejecting = isSeller && order.status === 'PENDING';
  const reasons = [...(isSeller ? CANCEL_REASONS.seller : CANCEL_REASONS.buyer), OTHER];
  const reason = choice === OTHER ? detail.trim() : choice;

  return (
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>{rejecting ? 'Từ chối' : 'Hủy'} đơn hàng #{order.orderCode}?</AlertDialogTitle>
        <AlertDialogDescription>
          {order.paymentStatus === 'PAID'
            ? 'Đơn đã thanh toán sẽ được chuyển sang chờ hoàn tiền cho người mua.'
            : 'Đơn hàng sẽ bị hủy và không thể khôi phục.'}
        </AlertDialogDescription>
      </AlertDialogHeader>

      <form
        id="cancel-order-form"
        className="space-y-2"
        onSubmit={(event) => {
          event.preventDefault();
          if (reason) onSubmit(reason);
        }}
      >
        <p className="text-sm font-medium text-slate-700">Lý do {rejecting ? 'từ chối' : 'hủy'}</p>
        <div role="radiogroup" className="space-y-1.5">
          {reasons.map((item) => (
            <label
              key={item}
              className={`flex cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2 text-sm ${choice === item ? 'border-cyan-600 bg-cyan-50/50' : 'border-slate-200 hover:border-slate-300'}`}
            >
              <input
                type="radio"
                name="cancel-reason"
                checked={choice === item}
                onChange={() => setChoice(item)}
                className="h-4 w-4 accent-cyan-600"
              />
              {item}
            </label>
          ))}
        </div>
        {choice === OTHER && (
          <Textarea
            aria-label="Lý do khác"
            value={detail}
            maxLength={255}
            onChange={(event) => setDetail(event.target.value)}
            placeholder="Nhập lý do"
            rows={2}
            autoFocus
          />
        )}
      </form>

      <AlertDialogFooter>
        <AlertDialogCancel>Quay lại</AlertDialogCancel>
        <Button type="submit" form="cancel-order-form" variant="destructive" disabled={!reason}>
          {rejecting ? 'Từ chối đơn' : 'Hủy đơn'}
        </Button>
      </AlertDialogFooter>
    </AlertDialogContent>
  );
}
