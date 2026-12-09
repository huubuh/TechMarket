import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { useListingActions, type OwnerListingAction } from '../hooks/useListingActions';
import type { ListingScope, ListingStatus } from '../types';
import ListingHistoryPanel from './ListingHistoryPanel';

const ACTION_LABELS: Record<OwnerListingAction, string> = {
  submit: 'Gửi duyệt', withdraw: 'Rút về nháp', hide: 'Ẩn tin', restore: 'Hiển thị lại', sold: 'Hết hàng', archive: 'Gỡ tin',
};
const CONFIRM_TITLES: Partial<Record<OwnerListingAction, string>> = { sold: 'Đánh dấu hết hàng?' };
const DONE_TEXT: Partial<Record<OwnerListingAction, string>> = { submit: 'Đã gửi duyệt.', sold: 'Đã đánh dấu hết hàng.' };
const CONFIRM_TEXT: Partial<Record<OwnerListingAction, string>> = {
  hide: 'Tin tạm ngừng hiển thị và nhận đơn mới. Bạn có thể hiển thị lại sau.',
  sold: 'Tồn kho sẽ về 0 và tin ngừng nhận đơn mới.',
  archive: 'Tin được gỡ và không thể hiển thị lại. Đơn hàng, đánh giá và lịch sử vẫn được giữ.',
};
// Rút bản sửa là bỏ bản sửa nên phải xác nhận; rút tin mới gửi duyệt chỉ đưa tin về nháp.
const WITHDRAW_REVISION_LABEL = 'Rút bản sửa';
const WITHDRAW_REVISION_CONFIRM = 'Bản sửa sẽ bị bỏ. Tin giữ nguyên nội dung đã duyệt.';

export default function ListingManagementActions({ id, status, pendingStatus, scope, adminRestricted, disabled = false, showSubmit = true, onChanged }: {
  id: string; status: ListingStatus; pendingStatus?: ListingStatus | null;
  scope: ListingScope; adminRestricted?: boolean; disabled?: boolean; showSubmit?: boolean; onChanged?: () => void | Promise<void>;
}) {
  const mutation = useListingActions(id, scope);
  const [confirm, setConfirm] = useState<OwnerListingAction | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [feedback, setFeedback] = useState('');
  const revisionPending = pendingStatus === 'MODERATION';
  const published = ['ACTIVE', 'SOLD', 'HIDDEN'].includes(status);
  const actions: OwnerListingAction[] = [];
  if (status === 'MODERATION' || revisionPending) actions.push('withdraw');
  else if (showSubmit && ['DRAFT', 'REJECTED', 'ADMIN_HIDDEN'].includes(status)) actions.push('submit');
  // Chỉ tin cửa hàng hết hàng mới cần ẩn.
  if (status === 'ACTIVE' || (status === 'SOLD' && scope === 'SHOP')) actions.push('hide');
  if (status === 'HIDDEN' && !adminRestricted) actions.push('restore');
  // Số lượng tin cá nhân do đơn hàng quản lý; chỉ tin cửa hàng tự đánh dấu hết hàng.
  if (scope === 'SHOP' && published && status !== 'SOLD') actions.push('sold');
  if (status !== 'ARCHIVED') actions.push('archive');

  const labelOf = (action: OwnerListingAction) =>
    action === 'withdraw' && revisionPending ? WITHDRAW_REVISION_LABEL : ACTION_LABELS[action];
  const confirmTextOf = (action: OwnerListingAction) =>
    action === 'withdraw' && revisionPending ? WITHDRAW_REVISION_CONFIRM : CONFIRM_TEXT[action];

  const perform = async (action: OwnerListingAction) => {
    setFeedback('');
    try {
      await mutation.mutateAsync(action);
      setConfirm(null);
      setFeedback(DONE_TEXT[action] ?? `${labelOf(action)} thành công.`);
      await onChanged?.();
    } catch { /* Lỗi từ API được hiển thị ngay bên dưới. */ }
  };
  return <div className="space-y-3">
    <div className="flex flex-wrap gap-2">
      {actions.map((action) => <Button key={action} type="button" variant="outline" size="sm" disabled={disabled || mutation.isPending}
        onClick={() => { mutation.reset(); setFeedback(''); if (confirmTextOf(action)) setConfirm(action); else void perform(action); }}>
        {mutation.isPending && mutation.variables === action ? 'Đang xử lý…' : labelOf(action)}
      </Button>)}
      <Button type="button" variant="ghost" size="sm" onClick={() => setHistoryOpen(true)}>Lịch sử</Button>
    </div>
    {mutation.isError && <p role="alert" className="text-sm text-status-danger-strong">{mutation.error.message}</p>}
    {feedback && <p role="status" className="text-sm text-status-success-strong">{feedback}</p>}
    <AlertDialog open={Boolean(confirm)} onOpenChange={(open) => { if (!open && !mutation.isPending) setConfirm(null); }}>
      <AlertDialogContent><AlertDialogHeader><AlertDialogTitle>{confirm ? CONFIRM_TITLES[confirm] ?? `${labelOf(confirm)}?` : ''}</AlertDialogTitle><AlertDialogDescription>{confirm ? confirmTextOf(confirm) : ''}</AlertDialogDescription></AlertDialogHeader>
        {mutation.isError && <p role="alert" className="text-sm text-status-danger-strong">{mutation.error.message}</p>}
        <AlertDialogFooter><AlertDialogCancel disabled={mutation.isPending}>Hủy</AlertDialogCancel><AlertDialogAction disabled={mutation.isPending} onClick={(event) => { event.preventDefault(); if (confirm) void perform(confirm); }}>{mutation.isPending ? 'Đang xử lý…' : 'Xác nhận'}</AlertDialogAction></AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
    <AlertDialog open={historyOpen} onOpenChange={setHistoryOpen}>
      <AlertDialogContent className="max-h-[85vh] overflow-y-auto"><AlertDialogHeader><AlertDialogTitle>Lịch sử tin đăng</AlertDialogTitle><AlertDialogDescription>Các lần cập nhật và xử lý tin.</AlertDialogDescription></AlertDialogHeader>
        {historyOpen && <ListingHistoryPanel listingId={id} />}<AlertDialogFooter><AlertDialogCancel>Đóng</AlertDialogCancel></AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </div>;
}
