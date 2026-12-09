import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { KeyRound, MessageCircle } from 'lucide-react';

import Link from '@/components/ui/Link';
import { Button } from '@/components/ui/button';
import HandoverDialog from '@/features/order/components/HandoverDialog';
import MeetupDialog from '@/features/order/components/MeetupDialog';
import { orderQueryKeys } from '@/features/order/queryKeys';
import { orderApi, type MeetupPayload, type OrderItemData } from '@/features/order/services/orderApi';
import { needsMeetup } from '@/features/order/utils/meetup';
import { formatTime } from '@/features/order/utils/orderFormatters';

export default function OrderMeetupInfo({ order, isSeller }: { order: OrderItemData; isSeller: boolean }) {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [enteringCode, setEnteringCode] = useState(false);
  const refreshOrders = () => queryClient.invalidateQueries({ queryKey: orderQueryKeys.all });

  const meetupMutation = useMutation({
    mutationFn: async (meetup: MeetupPayload) => {
      const response = await orderApi.updateMeetup(order.id, meetup, order.listing.listingScope);
      if (!response.success) throw new Error(response.message || 'Không đổi được điểm hẹn.');
    },
    onSuccess: async () => {
      setEditing(false);
      await refreshOrders();
    },
  });
  const handoverMutation = useMutation({
    mutationFn: async (code: string) => {
      const response = await orderApi.confirmHandover(order.id, code, order.listing.listingScope);
      if (!response.success) throw new Error(response.message || 'Không xác nhận được mã bàn giao.');
    },
    onSuccess: async () => {
      setEnteringCode(false);
      await refreshOrders();
    },
  });

  const meetup = needsMeetup(order);
  const confirmed = order.status === 'CONFIRMED';
  const waitingForSeller = order.status === 'PENDING' || order.status === 'AWAITING_PAYMENT';
  const canChat = meetup && !isSeller && order.status !== 'CANCELLED' && order.status !== 'COMPLETED';

  return (
    <>
      {meetup && order.meetupLocation && order.meetupAt ? (
        <dl className="space-y-1 text-sm">
          <div>
            <dt className="text-xs text-slate-500">Địa điểm hẹn</dt>
            <dd className="font-medium text-slate-900">{order.meetupLocation}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Thời gian</dt>
            <dd className="font-medium text-slate-900">{formatTime(order.meetupAt)}</dd>
          </div>
        </dl>
      ) : (
        <p className="text-sm text-slate-600">
          {meetup && waitingForSeller ? 'Người bán sẽ hẹn địa điểm và giờ gặp khi xác nhận đơn.' : 'Hai bên tự gặp để giao nhận.'}
        </p>
      )}

      {/* Người mua giữ mã, chỉ đưa khi đã kiểm tra hàng. */}
      {!isSeller && confirmed && order.handoverCode && (
        <div className="mt-3 rounded-lg border border-cyan-100 bg-cyan-50/60 px-3 py-2.5">
          <p className="flex items-center gap-1.5 text-xs font-medium text-cyan-800">
            <KeyRound className="h-3.5 w-3.5" aria-hidden="true" /> Mã bàn giao
          </p>
          <p className="mt-1 font-mono text-2xl font-semibold tracking-[0.3em] text-slate-900">{order.handoverCode}</p>
          <p className="mt-1 text-xs text-slate-600">
            Chỉ đưa mã cho người bán sau khi đã kiểm tra hàng{order.paymentMethod === 'COD' ? ' và trả tiền' : ''}.
          </p>
        </div>
      )}

      {((isSeller && confirmed) || canChat) && (
        <div className="mt-3 flex flex-wrap gap-2">
          {canChat && (
            <Button asChild size="sm" variant="outline">
              <Link href={`/chat?sellerId=${order.seller.id}&listingId=${order.listing.id}&scope=PERSONAL`}>
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                Nhắn người bán
              </Link>
            </Button>
          )}
          {isSeller && confirmed && (
            <Button size="sm" onClick={() => { handoverMutation.reset(); setEnteringCode(true); }}>
              <KeyRound className="h-4 w-4" aria-hidden="true" />
              Nhập mã bàn giao
            </Button>
          )}
          {isSeller && confirmed && meetup && (
            <Button size="sm" variant="outline" onClick={() => setEditing(true)}>Đổi điểm hẹn</Button>
          )}
        </div>
      )}
      {meetupMutation.isError && (
        <p role="alert" className="mt-2 text-xs text-status-danger-strong">{meetupMutation.error.message}</p>
      )}

      <MeetupDialog
        order={editing ? order : null}
        editing
        submitting={meetupMutation.isPending}
        onClose={() => setEditing(false)}
        onSubmit={(next) => meetupMutation.mutate(next)}
      />
      <HandoverDialog
        open={enteringCode}
        orderCode={order.orderCode}
        submitting={handoverMutation.isPending}
        error={handoverMutation.isError ? handoverMutation.error.message : null}
        onClose={() => setEnteringCode(false)}
        onSubmit={(code) => handoverMutation.mutate(code)}
      />
    </>
  );
}
