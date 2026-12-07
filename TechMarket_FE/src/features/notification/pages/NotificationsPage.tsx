import { useEffect, useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  Check,
  CheckCheck,
  ChevronRight,
  Info,
  Loader2,
  MessageCircle,
  Package,
  PackageCheck,
  ShoppingBag,
  Store,
  User as UserIcon,
} from 'lucide-react';
import { Pagination } from '@/components/ui/pagination';
import { message } from '@/components/ui/antd';
import { useAuthStore } from '@/features/auth/authStore';
import { useActiveIdentity } from '@/features/identity/useActiveIdentity';
import { useActiveIdentityStore } from '@/features/identity/activeIdentityStore';
import { useRouteActionGuard } from '@/features/identity/hooks/useRouteActionGuard';
import { useShopScopeAction } from '@/features/identity/hooks/useShopScopeAction';
import { notificationApi, type NotificationItem } from '../services/notificationApi';
import { notificationQueryKeys } from '../queryKeys';
import {
  formatNotificationTime,
  getNotificationCategory,
  navigateToNotificationTarget,
} from '../utils/notificationHelpers';

interface PagedNotifications {
  content: NotificationItem[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  last: boolean;
}

type NotificationFilter = 'ALL' | 'UNREAD' | 'ORDER' | 'MESSAGE' | 'LISTING';

const PAGE_SIZE = 15;

// Biểu tượng và màu nền tương ứng từng loại thông báo
function NotificationTypeBadge({ type }: { type: NotificationItem['type'] }) {
  if (type === 'ORDER_CREATED') {
    return (
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600 ring-1 ring-amber-200/70">
        <ShoppingBag className="h-4 w-4" aria-hidden="true" />
      </span>
    );
  }
  if (type === 'ORDER_STATUS_CHANGED') {
    return (
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200/70">
        <PackageCheck className="h-4 w-4" aria-hidden="true" />
      </span>
    );
  }
  if (type === 'NEW_MESSAGE') {
    return (
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600 ring-1 ring-sky-200/70">
        <MessageCircle className="h-4 w-4" aria-hidden="true" />
      </span>
    );
  }
  if (type === 'LISTING_APPROVED' || type === 'LISTING_REJECTED' || type === 'LISTING_HIDDEN') {
    return (
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600 ring-1 ring-violet-200/70">
        <Package className="h-4 w-4" aria-hidden="true" />
      </span>
    );
  }
  return (
    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
      <Info className="h-4 w-4" aria-hidden="true" />
    </span>
  );
}

// Trang Thông báo đầy đủ cho người dùng theo dõi đơn hàng, tin đăng, cộng đồng và hệ thống
export default function NotificationsPage() {
  const user = useAuthStore((state) => state.user);
  const identity = useActiveIdentity();
  const scope = useActiveIdentityStore((state) => state.scope);
  const setScope = useActiveIdentityStore((state) => state.setScope);
  const isShop = scope === 'SHOP';
  const activateShop = useShopScopeAction({
    ensureShop: identity.ensureShop,
    setScope,
  });
  const beginRouteAction = useRouteActionGuard();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const userId = user?.id ?? 'anonymous';
  const [page, setPage] = useState(0);
  const [filter, setFilter] = useState<NotificationFilter>('ALL');

  // Reset trang và bộ lọc khi người dùng chuyển giữa chế độ Cá nhân và Cửa hàng
  useEffect(() => {
    setPage(0);
    setFilter('ALL');
  }, [scope]);

  const unreadCountQuery = useQuery({
    queryKey: notificationQueryKeys.unreadCount(userId, scope),
    queryFn: async () => {
      const res = await notificationApi.getUnreadCount<{ unreadCount: number }>(scope);
      return res.data?.unreadCount ?? 0;
    },
  });

  const pageQuery = useQuery({
    queryKey: [...notificationQueryKeys.list(userId, scope), 'page', page],
    queryFn: async (): Promise<PagedNotifications> => {
      const res = await notificationApi.getNotifications<PagedNotifications>({
        page,
        size: PAGE_SIZE,
        scope,
      });
      if (res.data && !Array.isArray(res.data)) {
        return res.data;
      }
      const fallback = Array.isArray(res.data) ? (res.data as NotificationItem[]) : [];
      return {
        content: fallback,
        page: 0,
        size: PAGE_SIZE,
        totalElements: fallback.length,
        totalPages: 1,
        last: true,
      };
    },
  });

  const markReadMutation = useMutation({
    mutationFn: (id: number) => notificationApi.markAsRead(id),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: notificationQueryKeys.unreadCount(userId, scope) }),
        queryClient.invalidateQueries({ queryKey: notificationQueryKeys.list(userId, scope) }),
      ]);
    },
  });

  const markAllReadMutation = useMutation({
    mutationFn: () => notificationApi.markAllAsRead(scope),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: notificationQueryKeys.unreadCount(userId, scope) }),
        queryClient.invalidateQueries({ queryKey: notificationQueryKeys.list(userId, scope) }),
      ]);
      message.success('Đã đánh dấu tất cả thông báo là đã đọc.');
    },
    onError: () => {
      message.error('Không thể cập nhật trạng thái thông báo.');
    },
  });

  const items = pageQuery.data?.content ?? [];
  const totalPages = pageQuery.data?.totalPages ?? 0;
  const totalElements = pageQuery.data?.totalElements ?? 0;
  const unreadCount = unreadCountQuery.data ?? 0;

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (filter === 'UNREAD') return !item.isRead;
      if (filter === 'ORDER') return getNotificationCategory(item.type) === 'ORDER';
      if (filter === 'MESSAGE') return getNotificationCategory(item.type) === 'MESSAGE';
      if (filter === 'LISTING') {
        const cat = getNotificationCategory(item.type);
        return cat === 'LISTING' || cat === 'SYSTEM';
      }
      return true;
    });
  }, [items, filter]);

  const handleOpenNotification = async (item: NotificationItem) => {
    const isCurrentAction = beginRouteAction();
    if (!item.isRead) {
      try {
        await markReadMutation.mutateAsync(item.id);
      } catch {
        // Bỏ qua lỗi đánh dấu đã đọc để vẫn điều hướng mượt
      }
    }
    if (!isCurrentAction()) return;
    await navigateToNotificationTarget({
      item,
      userId: user?.id,
      isShop,
      setScope,
      activateShop,
      isCurrentAction,
      navigate,
    });
  };

  const filterOptions: Array<{ key: NotificationFilter; label: string }> = isShop
    ? [
        { key: 'ALL', label: `Tất cả (${totalElements})` },
        { key: 'UNREAD', label: `Chưa đọc${unreadCount > 0 ? ` (${unreadCount})` : ''}` },
        { key: 'ORDER', label: 'Đơn hàng Cửa hàng' },
        { key: 'LISTING', label: 'Sản phẩm & Cửa hàng' },
      ]
    : [
        { key: 'ALL', label: `Tất cả (${totalElements})` },
        { key: 'UNREAD', label: `Chưa đọc${unreadCount > 0 ? ` (${unreadCount})` : ''}` },
        { key: 'ORDER', label: 'Đơn hàng' },
        { key: 'MESSAGE', label: 'Tin nhắn & Cộng đồng' },
        { key: 'LISTING', label: 'Tin đăng & Hệ thống' },
      ];

  return (
    <main className="marketplace-container min-h-[70vh] py-6 text-slate-900">
      <div className="mx-auto max-w-4xl space-y-5">
        {/* Header trang thông báo tách biệt rõ theo chế độ Cá nhân / Cửa hàng */}
        <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="flex flex-wrap items-center gap-2.5 text-2xl font-bold tracking-tight text-slate-900">
              <Bell className="h-6 w-6 text-slate-800" aria-hidden="true" />
              Thông báo
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                  isShop
                    ? 'bg-lavender-100 text-lavender-900 ring-1 ring-lavender-200/80'
                    : 'bg-slate-100 text-slate-700'
                }`}
              >
                {isShop ? (
                  <Store className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <UserIcon className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {isShop ? 'Cửa hàng' : 'Cá nhân'}
              </span>
              {unreadCount > 0 && (
                <span className="rounded-full bg-slate-900 px-2.5 py-0.5 text-xs font-semibold text-white">
                  {unreadCount} chưa đọc
                </span>
              )}
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              {isShop
                ? 'Cập nhật đơn đặt hàng mới, trạng thái sản phẩm gian hàng và thông báo từ Ban Quản Trị.'
                : 'Cập nhật đơn mua, đơn bán cá nhân, phản hồi cộng đồng và kết quả xử lý báo cáo của bạn.'}
            </p>
          </div>

          {unreadCount > 0 && (
            <button
              type="button"
              disabled={markAllReadMutation.isPending}
              onClick={() => markAllReadMutation.mutate()}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-2xs transition hover:bg-slate-50 hover:text-slate-900 disabled:opacity-50"
            >
              <CheckCheck className="h-4 w-4 text-emerald-600" aria-hidden="true" />
              Đánh dấu tất cả đã đọc
            </button>
          )}
        </header>

        {/* Dải lọc gọn theo nhóm thông báo */}
        <div className="flex flex-wrap items-center gap-2">
          {filterOptions.map((opt) => {
            const active = filter === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() => setFilter(opt.key)}
                className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'border-slate-900 bg-slate-900 text-white shadow-2xs'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {/* Danh sách thông báo */}
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          {pageQuery.isPending ? (
            <div className="flex items-center justify-center gap-2 py-16 text-sm text-slate-500">
              <Loader2 className="h-5 w-5 animate-spin text-slate-600" aria-hidden="true" />
              Đang tải thông báo...
            </div>
          ) : pageQuery.isError ? (
            <div className="p-8 text-center text-sm text-status-danger-strong">
              <p>Không thể tải danh sách thông báo.</p>
              <button
                type="button"
                onClick={() => void pageQuery.refetch()}
                className="mt-3 rounded-xl border border-slate-200 px-4 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Thử lại
              </button>
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 px-4 py-16 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                <Bell className="h-6 w-6" aria-hidden="true" />
              </span>
              <p className="text-sm font-semibold text-slate-700">
                {filter === 'UNREAD'
                  ? 'Bạn đã đọc hết tất cả thông báo.'
                  : 'Chưa có thông báo nào trong mục này.'}
              </p>
              <p className="text-xs text-slate-400">
                Khi có đơn hàng mới, tin nhắn hoặc cập nhật tin đăng, thông báo sẽ hiện tại đây.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {filteredItems.map((item) => (
                <li
                  key={item.id}
                  className={`group flex items-start gap-3.5 px-4 py-4 transition sm:px-5 ${
                    !item.isRead
                      ? 'bg-slate-50/90 hover:bg-slate-100/70'
                      : 'bg-white hover:bg-slate-50/70'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => void handleOpenNotification(item)}
                    className="flex min-w-0 flex-1 items-start gap-3.5 text-left"
                  >
                    <NotificationTypeBadge type={item.type} />
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p
                          className={`text-sm leading-snug ${
                            !item.isRead
                              ? 'font-bold text-slate-900'
                              : 'font-semibold text-slate-700'
                          }`}
                        >
                          {item.title}
                        </p>
                        {!item.isRead && (
                          <span
                            aria-label="Chưa đọc"
                            className="h-2 w-2 shrink-0 rounded-full bg-slate-900"
                          />
                        )}
                      </div>
                      <p className="text-xs leading-relaxed text-slate-600 sm:text-sm">
                        {item.message}
                      </p>
                      <p className="text-[11px] font-medium text-slate-400">
                        {formatNotificationTime(item.createdAt)} ·{' '}
                        {new Date(item.createdAt).toLocaleString('vi-VN', {
                          hour: '2-digit',
                          minute: '2-digit',
                          day: '2-digit',
                          month: '2-digit',
                          year: 'numeric',
                        })}
                      </p>
                    </div>
                  </button>

                  <div className="flex shrink-0 items-center gap-1 self-center">
                    {!item.isRead && (
                      <button
                        type="button"
                        title="Đánh dấu đã đọc"
                        aria-label="Đánh dấu đã đọc"
                        onClick={() => markReadMutation.mutate(item.id)}
                        className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-200/70 hover:text-slate-900"
                      >
                        <Check className="h-4 w-4" aria-hidden="true" />
                      </button>
                    )}
                    {item.targetUrl && (
                      <ChevronRight
                        className="h-4 w-4 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-slate-600"
                        aria-hidden="true"
                      />
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}

          {totalPages > 1 && (
            <div className="border-t border-slate-100 px-4 py-3.5">
              <Pagination
                page={page}
                totalPages={totalPages}
                disabled={pageQuery.isFetching}
                onPageChange={(nextPage) => setPage(nextPage)}
              />
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
