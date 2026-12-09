import type { NavigateFunction } from 'react-router-dom';
import type { NotificationItem } from '../services/notificationApi';

export type NotificationCategory = 'ORDER' | 'MESSAGE' | 'LISTING' | 'SYSTEM';

// Chuyển đổi mốc thời gian tạo thông báo thành dạng thân thiện ("5 phút trước", "2 giờ trước"...)
export function formatNotificationTime(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const seconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (seconds < 60) return 'Vừa xong';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} phút trước`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} giờ trước`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} ngày trước`;
  return date.toLocaleDateString('vi-VN');
}

// Phân nhóm loại thông báo để phục vụ bộ lọc và tô màu biểu tượng
export function getNotificationCategory(type: NotificationItem['type']): NotificationCategory {
  if (type === 'ORDER_CREATED' || type === 'ORDER_STATUS_CHANGED') return 'ORDER';
  if (type === 'NEW_MESSAGE') return 'MESSAGE';
  if (type === 'LISTING_APPROVED' || type === 'LISTING_REJECTED' || type === 'LISTING_HIDDEN') {
    return 'LISTING';
  }
  return 'SYSTEM';
}

// Điều hướng an toàn khi người dùng bấm vào một thông báo (tự xử lý chuyển chế độ Cá nhân / Cửa hàng nếu cần)
export async function navigateToNotificationTarget({
  item,
  userId,
  isShop,
  setScope,
  activateShop,
  isCurrentAction,
  navigate,
}: {
  item: NotificationItem;
  userId?: string;
  isShop: boolean;
  setScope: (scope: 'PERSONAL' | 'SHOP') => void;
  activateShop: (
    isCurrentAction: () => boolean,
  ) => Promise<{ status: 'activated' } | { status: 'stale' } | { status: 'issue'; issue: string }>;
  isCurrentAction: () => boolean;
  navigate: NavigateFunction;
}): Promise<void> {
  if (!item.targetUrl) return;

  const target = new URL(item.targetUrl, window.location.origin);
  const pathname = target.pathname;
  const params = new URLSearchParams(target.search);
  const isOrderNotification =
    item.type === 'ORDER_CREATED' || item.type === 'ORDER_STATUS_CHANGED';
  const orderId = params.get('orderId');
  const appendOrderId = (url: string) =>
    orderId
      ? `${url}${url.includes('?') ? '&' : '?'}orderId=${encodeURIComponent(orderId)}`
      : url;

  const fallbackProfileUrl = userId ? `/users/${userId}` : '/my/listings';

  if (pathname === '/profile') {
    setScope('PERSONAL');
    if (params.get('tab') === 'orders') {
      navigate(appendOrderId('/my/orders'));
    } else {
      navigate(fallbackProfileUrl);
    }
    return;
  }

  if (pathname === '/my/orders') {
    setScope('PERSONAL');
    navigate(target.pathname + target.search);
    return;
  }

  if (pathname === '/my/sales') {
    const requestedScope = params.get('scope') === 'SHOP' ? 'SHOP' : 'PERSONAL';
    if (requestedScope === 'PERSONAL') setScope('PERSONAL');
    navigate(target.pathname + target.search);
    return;
  }

  if (pathname === '/shop/manage' || pathname === '/seller/dashboard') {
    const result = await activateShop(isCurrentAction);
    if (result.status === 'stale') return;
    if (result.status === 'issue') {
      navigate(
        result.issue === 'SHOP_MISSING'
          ? '/seller/register'
          : isOrderNotification
            ? `/my/sales?scope=SHOP${orderId ? `&orderId=${encodeURIComponent(orderId)}` : ''}`
            : fallbackProfileUrl,
      );
      return;
    }
    if (isOrderNotification) {
      navigate(appendOrderId('/my/sales?scope=SHOP'));
    } else if (pathname === '/seller/dashboard') {
      navigate(
        target.search || orderId
          ? `/my/listings?scope=SHOP${orderId ? `&orderId=${encodeURIComponent(orderId)}` : ''}`
          : '/my/listings?scope=SHOP',
      );
    } else {
      navigate(target.pathname + target.search);
    }
    return;
  }

  if (pathname === '/my/listings' && isOrderNotification) {
    const requestedScope = params.get('scope') ?? (isShop ? 'SHOP' : 'PERSONAL');
    if (requestedScope === 'SHOP') {
      const result = await activateShop(isCurrentAction);
      if (result.status === 'stale') return;
      if (result.status === 'issue') {
        navigate(
          result.issue === 'SHOP_MISSING'
            ? '/seller/register'
            : `/my/sales?scope=SHOP${orderId ? `&orderId=${encodeURIComponent(orderId)}` : ''}`,
        );
        return;
      }
    } else {
      setScope('PERSONAL');
    }
    navigate(appendOrderId(`/my/sales?scope=${requestedScope}`));
    return;
  }

  if (pathname === '/my/listings') {
    const requestedScope = params.get('scope') === 'SHOP' ? 'SHOP' : 'PERSONAL';
    if (requestedScope === 'PERSONAL') setScope('PERSONAL');
    navigate(target.pathname + target.search);
    return;
  }

  navigate(target.pathname + target.search);
}
