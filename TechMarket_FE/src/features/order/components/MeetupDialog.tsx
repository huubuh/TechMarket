import { useState } from 'react';
import dayjs, { type Dayjs } from 'dayjs';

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
import { Input } from '@/components/ui/input';
import { DatePicker, datePickerViVN } from '@/components/ui/antd';
import type { MeetupPayload, OrderItemData } from '@/features/order/services/orderApi';

interface MeetupDialogProps {
  order: OrderItemData | null;
  editing?: boolean;
  submitting?: boolean;
  onClose: () => void;
  onSubmit: (meetup: MeetupPayload) => void;
}

export default function MeetupDialog({ order, editing = false, submitting = false, onClose, onSubmit }: MeetupDialogProps) {
  return (
    <AlertDialog open={Boolean(order)} onOpenChange={(open) => { if (!open) onClose(); }}>
      {order && <MeetupForm key={order.id} order={order} editing={editing} submitting={submitting} onSubmit={onSubmit} />}
    </AlertDialog>
  );
}

function MeetupForm({ order, editing, submitting, onSubmit }: {
  order: OrderItemData;
  editing: boolean;
  submitting: boolean;
  onSubmit: (meetup: MeetupPayload) => void;
}) {
  const [location, setLocation] = useState(order.meetupLocation ?? '');
  const [meetupAt, setMeetupAt] = useState<Dayjs | null>(() => {
    const initial = order.meetupAt ? dayjs(order.meetupAt) : null;
    return initial?.isAfter(dayjs()) ? initial : null;
  });
  const valid = location.trim() !== '' && meetupAt !== null && meetupAt.isAfter(dayjs());

  // Hôm nay thì khóa các giờ, phút đã qua.
  const disabledTime = (current: Dayjs | null) => {
    const now = dayjs();
    if (!current?.isSame(now, 'day')) return {};
    return {
      disabledHours: () => Array.from({ length: now.hour() }, (_, hour) => hour),
      disabledMinutes: (hour: number) => (hour === now.hour() ? Array.from({ length: now.minute() + 1 }, (_, minute) => minute) : []),
    };
  };

  return (
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>{editing ? 'Đổi điểm hẹn' : 'Xác nhận đơn và hẹn gặp'} #{order.orderCode}</AlertDialogTitle>
        <AlertDialogDescription>
          Người mua sẽ nhận thông báo kèm địa điểm và giờ hẹn. Nên chọn nơi công cộng, đã thống nhất với người mua qua tin nhắn.
        </AlertDialogDescription>
      </AlertDialogHeader>

      <form
        id="meetup-form"
        className="space-y-3"
        onSubmit={(event) => {
          event.preventDefault();
          if (valid) onSubmit({ location: location.trim(), meetupAt: meetupAt.format('YYYY-MM-DDTHH:mm') });
        }}
      >
        <label className="block space-y-1.5 text-sm font-medium text-slate-700">
          <span>Địa điểm hẹn</span>
          <Input
            value={location}
            maxLength={255}
            onChange={(event) => setLocation(event.target.value)}
            placeholder="Ví dụ: Highlands Coffee, 123 Lê Lợi, Quận 1"
            autoFocus
          />
        </label>
        <div className="space-y-1.5 text-sm font-medium text-slate-700">
          <span>Thời gian hẹn</span>
          <DatePicker
            className="!h-10 w-full"
            aria-label="Thời gian hẹn"
            locale={datePickerViVN}
            showTime={{ format: 'HH:mm', minuteStep: 15 }}
            format="HH:mm, DD/MM/YYYY"
            placeholder="Chọn ngày và giờ hẹn"
            value={meetupAt}
            onChange={setMeetupAt}
            disabledDate={(current) => current.isBefore(dayjs(), 'day')}
            disabledTime={disabledTime}
            // Hiện lịch trong hộp thoại để không bị che.
            getPopupContainer={(trigger) => trigger.parentElement ?? document.body}
          />
        </div>
      </form>

      <AlertDialogFooter>
        <AlertDialogCancel>Quay lại</AlertDialogCancel>
        <Button type="submit" form="meetup-form" disabled={!valid || submitting}>
          {editing ? 'Lưu điểm hẹn' : 'Xác nhận đơn'}
        </Button>
      </AlertDialogFooter>
    </AlertDialogContent>
  );
}
