import type { ListingAction, ListingStatus } from '../types';

export const LISTING_STATUS_LABELS: Record<ListingStatus, string> = {
  DRAFT: 'Bản nháp', MODERATION: 'Chờ duyệt', ACTIVE: 'Đang hiển thị',
  REJECTED: 'Bị từ chối', HIDDEN: 'Tự ẩn', ADMIN_HIDDEN: 'Admin ẩn',
  SOLD: 'Đã bán', EXPIRED: 'Hết hạn', ARCHIVED: 'Đã gỡ',
};

export const LISTING_ACTION_LABELS: Record<ListingAction, string> = {
  DRAFT_SAVED: 'Lưu nháp', SUBMITTED: 'Gửi duyệt', PUBLISHED: 'Đăng tin',
  WITHDRAWN: 'Rút tin / bỏ bản sửa', UPDATED: 'Cập nhật', APPROVED: 'Duyệt tin',
  REJECTED: 'Từ chối', HIDDEN: 'Người đăng ẩn tin', RESTORED: 'Hiển thị lại',
  ADMIN_HIDDEN: 'Admin ẩn tin', SOLD: 'Đánh dấu hết hàng', ARCHIVED: 'Gỡ tin',
};
