import type { StatusTone } from '@/components/ui/StatusBadge';
import type { ListingStatus } from '../types';

export const LISTING_STATUS_LABELS: Record<ListingStatus, string> = {
  DRAFT: 'Bản nháp', MODERATION: 'Chờ duyệt', ACTIVE: 'Đang hiển thị',
  REJECTED: 'Bị từ chối', HIDDEN: 'Tự ẩn', ADMIN_HIDDEN: 'Admin ẩn',
  SOLD: 'Hết hàng', ARCHIVED: 'Đã gỡ',
};

export const LISTING_STATUS_TONES: Record<ListingStatus, StatusTone> = {
  DRAFT: 'neutral', MODERATION: 'warning', ACTIVE: 'success',
  REJECTED: 'danger', HIDDEN: 'neutral', ADMIN_HIDDEN: 'danger',
  SOLD: 'neutral', ARCHIVED: 'neutral',
};
