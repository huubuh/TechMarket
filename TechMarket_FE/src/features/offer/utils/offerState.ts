import type { OfferStatus } from '../types';

// Đề nghị đang mở mà đã quá hạn thì hiển thị là hết hạn.
export function currentStatus(status: OfferStatus, expiresAt: string): OfferStatus {
  const open = status === 'PENDING' || status === 'ACCEPTED';
  return open && new Date(expiresAt).getTime() <= Date.now() ? 'EXPIRED' : status;
}

export function formatDeadline(value: string) {
  return new Date(value).toLocaleString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
  });
}
