import type { ListingStatus } from '../types';

export const LISTING_STATUS_LABELS: Record<ListingStatus, string> = {
  DRAFT: 'Bản nháp', MODERATION: 'Chờ duyệt', ACTIVE: 'Đang hiển thị',
  REJECTED: 'Bị từ chối', HIDDEN: 'Tự ẩn', ADMIN_HIDDEN: 'Admin ẩn',
  SOLD: 'Hết hàng', ARCHIVED: 'Đã gỡ',
};
