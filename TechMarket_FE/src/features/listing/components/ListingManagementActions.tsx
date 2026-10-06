import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { useListingActions, type OwnerListingAction } from '../hooks/useListingActions';
import type { ListingScope, ListingStatus } from '../types';
import ListingHistoryPanel from './ListingHistoryPanel';

const ACTION_LABELS: Record<OwnerListingAction, string> = {
  submit: 'Gửi đăng / duyệt', withdraw: 'Rút về nháp', discard: 'Bỏ bản sửa',
  hide: 'Ẩn tin', restore: 'Hiển thị lại', sold: 'Hết hàng', archive: 'Gỡ tin',
};
const CONFIRM_TITLES: Partial<Record<OwnerListingAction, string>> = { sold: 'Đánh dấu hết hàng?' };
const DONE_TEXT: Partial<Record<OwnerListingAction, string>> = { sold: 'Đã đánh dấu hết hàng.' };
const CONFIRM_TEXT: Partial<Record<OwnerListingAction, string>> = {
  hide: 'Tin tạm ngừng hiển thị và nhận đơn mới. Bạn có thể hiển thị lại sau.',
  sold: 'Tồn kho sẽ về 0 và tin ngừng nhận đơn mới.',
  archive: 'Tin được gỡ và không thể hiển thị lại. Đơn hàng, đánh giá và lịch sử vẫn được giữ.',
  discard: 'Nội dung bản sửa sẽ được bỏ. Bản đã duyệt được giữ nguyên.',
};

export default function ListingManagementActions({ id, status, pendingStatus, scope, adminRestricted, disabled = false, showSubmit = true, onChanged }: {
  id: string; status: ListingStatus; pendingStatus?: ListingStatus | null;
  scope: ListingScope; adminRestricted?: boolean; disabled?: boolean; showSubmit?: boolean; onChanged?: () => void | Promise<void>;
}) {
  const mutation = useListingActions(id, scope);
  const [confirm, setConfirm] = useState<OwnerListingAction | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [feedback, setFeedback] = useState('');
  const actions: OwnerListingAction[] = [];
  const awaitingReview = status === 'MODERATION' || pendingStatus === 'MODERATION';
  const published = ['ACTIVE', 'SOLD', 'HIDDEN'].includes(status);
  const submitLabel = scope === 'SHOP' && !pendingStatus
    ? adminRestricted === false ? 'Đăng tin' : adminRestricted || status === 'ADMIN_HIDDEN' ? 'Gửi duyệt' : 'Gửi tin'
    : 'Gửi duyệt';
  if (awaitingReview) actions.push('withdraw');
  else if (showSubmit && (['DRAFT', 'REJECTED', 'ADMIN_HIDDEN'].includes(status) || pendingStatus === 'DRAFT' || pendingStatus === 'REJECTED')) actions.push('submit');
  if (pendingStatus === 'DRAFT' || pendingStatus === 'REJECTED') actions.push('discard');
  if (status === 'ACTIVE' || status === 'SOLD') actions.push('hide');
  if (status === 'HIDDEN' && !adminRestricted) actions.push('restore');
  if (published && status !== 'SOLD') actions.push('sold');
  if (status !== 'ARCHIVED') actions.push('archive');

  const perform = async (action: OwnerListingAction) => {
    setFeedback('');
    try {
      const response = await mutation.mutateAsync(action);
      setConfirm(null);
      const result = response.data;
      setFeedback(action === 'submit' && result && 'status' in result
        ? result.pendingStatus === 'MODERATION' || result.status === 'MODERATION' ? 'Đã gửi duyệt.' : 'Tin đã được đăng.'
        : DONE_TEXT[action] ?? `${ACTION_LABELS[action]} thành công.`);
      await onChanged?.();
    } catch { /* Lỗi từ API được hiển thị ngay bên dưới. */ }
  };
  return <div className="space-y-3">
    <div className="flex flex-wrap gap-2">
      {actions.map((action) => <Button key={action} type="button" variant="outline" size="sm" disabled={disabled || mutation.isPending}
        onClick={() => { mutation.reset(); setFeedback(''); if (CONFIRM_TEXT[action]) setConfirm(action); else void perform(action); }}>
        {mutation.isPending && mutation.variables === action ? 'Đang xử lý…' : action === 'submit' ? submitLabel : ACTION_LABELS[action]}
      </Button>)}
      <Button type="button" variant="ghost" size="sm" onClick={() => setHistoryOpen(true)}>Lịch sử</Button>
    </div>
    {mutation.isError && <p role="alert" className="text-sm text-status-danger-strong">{mutation.error.message}</p>}
    {feedback && <p role="status" className="text-sm text-status-success-strong">{feedback}</p>}
    <AlertDialog open={Boolean(confirm)} onOpenChange={(open) => { if (!open && !mutation.isPending) setConfirm(null); }}>
      <AlertDialogContent><AlertDialogHeader><AlertDialogTitle>{confirm ? CONFIRM_TITLES[confirm] ?? `${ACTION_LABELS[confirm]}?` : ''}</AlertDialogTitle><AlertDialogDescription>{confirm ? CONFIRM_TEXT[confirm] : ''}</AlertDialogDescription></AlertDialogHeader>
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
