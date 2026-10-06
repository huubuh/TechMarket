import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { getMessaging, getToken, onMessage } from 'firebase/messaging';
import {
  Bell,
  CheckCheck,
  PackageCheck,
  ShoppingBag,
  MessageCircle,
  Info,
  Loader2,
  ExternalLink,
} from 'lucide-react';

import { useAuthStore } from '@/features/auth/authStore';
import { useActiveIdentity } from '@/features/identity/useActiveIdentity';
import { useActiveIdentityStore } from "@/features/identity/activeIdentityStore";
import { useRouteActionGuard } from '@/features/identity/hooks/useRouteActionGuard';
import { useShopScopeAction } from '@/features/identity/hooks/useShopScopeAction';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import firebaseApp from '@/features/auth/config/firebase';
import { notificationApi, type NotificationItem } from '../services/notificationApi';
import { notificationQueryKeys } from '../queryKeys';

function timeAgo(dateString: string) {
  const date = new Date(dateString);
  const now = new Date();
  const seconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (seconds < 60) return 'Vừa xong';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} phút trước`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} giờ trước`;
  const days = Math.floor(hours / 24);
  return `${days} ngày trước`;
}

export default function NotificationBell() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const user = useAuthStore((state) => state.user);
  const identity = useActiveIdentity();
  const setScope = useActiveIdentityStore((state) => state.setScope);
  const scope = useActiveIdentityStore((state) => state.scope);
  const isShop = scope === 'SHOP';
  const activateShop = useShopScopeAction({
    ensureShop: identity.ensureShop,
    setScope,
  });
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [isOpen, setIsOpen] = useState(false);
  const beginRouteAction = useRouteActionGuard();
  const userId = user?.id ?? 'anonymous';
  const unreadCountQuery = useQuery({
    queryKey: notificationQueryKeys.unreadCount(userId),
    enabled: isAuthenticated,
    refetchInterval: 30_000,
    queryFn: async () => {
      const response = await notificationApi.getUnreadCount<{ unreadCount: number }>();
      return response.data?.unreadCount ?? 0;
    },
  });
  const notificationsQuery = useQuery({
    queryKey: notificationQueryKeys.list(userId),
    enabled: isAuthenticated && isOpen,
    staleTime: 0,
    queryFn: async () => {
      const response = await notificationApi.getNotifications<{ content: NotificationItem[] }>({
        page: 0,
        size: 15,
      });
      return Array.isArray(response.data) ? response.data : response.data?.content ?? [];
    },
  });
  const unreadCount = unreadCountQuery.data ?? 0;
  const notifications = notificationsQuery.data ?? [];
  const loading = notificationsQuery.isPending;

  const markReadMutation = useMutation({
    mutationFn: (id: number) => notificationApi.markAsRead(id),
    onMutate: async (id) => {
      const listKey = notificationQueryKeys.list(userId);
      const countKey = notificationQueryKeys.unreadCount(userId);
      await Promise.all([
        queryClient.cancelQueries({ queryKey: listKey }),
        queryClient.cancelQueries({ queryKey: countKey }),
      ]);
      const previousList = queryClient.getQueryData<NotificationItem[]>(listKey);
      const previousCount = queryClient.getQueryData<number>(countKey);
      const target = previousList?.find((item) => item.id === id);
      if (!target || target.isRead) return { previousList, previousCount, alreadyRead: true };
      queryClient.setQueryData<NotificationItem[]>(listKey, (current) =>
        current?.map((item) => item.id === id ? { ...item, isRead: true } : item),
      );
      queryClient.setQueryData<number>(notificationQueryKeys.unreadCount(userId), (current) =>
        Math.max(0, (current ?? 0) - 1),
      );
      return { previousList, previousCount, alreadyRead: false };
    },
    onError: (_error, _id, context) => {
      if (!context) return;
      queryClient.setQueryData(notificationQueryKeys.list(userId), context.previousList);
      queryClient.setQueryData(notificationQueryKeys.unreadCount(userId), context.previousCount);
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: notificationQueryKeys.unreadCount(userId) });
      void queryClient.invalidateQueries({ queryKey: notificationQueryKeys.list(userId) });
    },
  });
  const markAllReadMutation = useMutation({
    mutationFn: () => notificationApi.markAllAsRead(),
    onMutate: async () => {
      const listKey = notificationQueryKeys.list(userId);
      const countKey = notificationQueryKeys.unreadCount(userId);
      await Promise.all([
        queryClient.cancelQueries({ queryKey: listKey }),
        queryClient.cancelQueries({ queryKey: countKey }),
      ]);
      const previousList = queryClient.getQueryData<NotificationItem[]>(listKey);
      const previousCount = queryClient.getQueryData<number>(countKey);
      queryClient.setQueryData<NotificationItem[]>(listKey, (current) =>
        current?.map((item) => ({ ...item, isRead: true })),
      );
      queryClient.setQueryData<number>(notificationQueryKeys.unreadCount(userId), 0);
      return { previousList, previousCount };
    },
    onError: (_error, _variables, context) => {
      if (!context) return;
      queryClient.setQueryData(notificationQueryKeys.list(userId), context.previousList);
      queryClient.setQueryData(notificationQueryKeys.unreadCount(userId), context.previousCount);
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: notificationQueryKeys.unreadCount(userId) });
      void queryClient.invalidateQueries({ queryKey: notificationQueryKeys.list(userId) });
    },
  });

  // Handle FCM Web Push setup
  useEffect(() => {
    if (!isAuthenticated || userId === 'anonymous') return;

    let unsubscribeOnMessage: (() => void) | null = null;

    const setupFcm = async () => {
      try {
        if (!('Notification' in window) || !('serviceWorker' in navigator)) return;

        const permission = await Notification.requestPermission();
        if (permission === 'granted') {
          const messaging = getMessaging(firebaseApp);
          const vapidKey = import.meta.env.VITE_FIREBASE_VAPID_KEY;

          const currentToken = await getToken(messaging, { vapidKey });
          if (currentToken) {
            await notificationApi.updateFcmToken(currentToken);
          }

          // Foreground message listener
          unsubscribeOnMessage = onMessage(messaging, () => {
            void queryClient.invalidateQueries({ queryKey: notificationQueryKeys.unreadCount(userId) });
            void queryClient.invalidateQueries({ queryKey: notificationQueryKeys.list(userId) });
          });
        }
      } catch {
        // FCM setup log suppressed
      }
    };

    void setupFcm();
    return () => {
      if (unsubscribeOnMessage) unsubscribeOnMessage();
    };
  }, [isAuthenticated, queryClient, userId]);

  const handleNotificationClick = async (item: NotificationItem) => {
    const isCurrentAction = beginRouteAction();
    if (!item.isRead) {
      try {
        await markReadMutation.mutateAsync(item.id);
      } catch {
        // Ignore read mark error
      }
    }
    if (!isCurrentAction()) return;
    setIsOpen(false);
    if (!item.targetUrl) return;

    const target = new URL(item.targetUrl, window.location.origin);
    const pathname = target.pathname;
    const params = new URLSearchParams(target.search);
    const isOrderNotification = item.type === 'ORDER_CREATED' || item.type === 'ORDER_STATUS_CHANGED';
    const orderId = params.get('orderId');
    const appendOrderId = (url: string) => orderId ? `${url}${url.includes('?') ? '&' : '?'}orderId=${encodeURIComponent(orderId)}` : url;

    if (pathname === '/profile' && params.get('tab') === 'orders') {
      setScope('PERSONAL');
      navigate(appendOrderId('/my/orders'));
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
        navigate(result.issue === 'SHOP_MISSING'
          ? '/seller/register'
          : isOrderNotification ? `/my/sales?scope=SHOP${orderId ? `&orderId=${encodeURIComponent(orderId)}` : ''}` : '/profile');
        return;
      }
      if (isOrderNotification) {
        navigate(appendOrderId(`/my/sales?scope=SHOP`));
      } else if (pathname === '/seller/dashboard') {
        navigate(target.search || orderId ? `/my/listings?scope=SHOP${orderId ? `&orderId=${encodeURIComponent(orderId)}` : ''}` : '/my/listings?scope=SHOP');
      } else navigate(target.pathname + target.search);
      return;
    }

    if (pathname === '/my/listings' && isOrderNotification) {
      const requestedScope = params.get('scope') ?? (isShop ? 'SHOP' : 'PERSONAL');
      if (requestedScope === 'SHOP') {
        const result = await activateShop(isCurrentAction);
        if (result.status === 'stale') return;
        if (result.status === 'issue') {
          navigate(result.issue === 'SHOP_MISSING'
            ? '/seller/register'
            : `/my/sales?scope=SHOP${orderId ? `&orderId=${encodeURIComponent(orderId)}` : ''}`);
          return;
        }
      } else setScope('PERSONAL');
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
  };

  const handleMarkAllAsRead = async () => {
    try {
      await markAllReadMutation.mutateAsync();
    } catch {
      // Ignore
    }
  };

  if (!isAuthenticated) return null;

  return (
    <DropdownMenu
      open={isOpen}
      onOpenChange={(open) => {
        setIsOpen(open);
      }}
    >
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Thông báo"
          className="relative rounded-xl p-2 text-slate-600 hover:bg-slate-100 hover:text-cyan-700"
        >
          <Bell className="!size-5" />
          {unreadCount > 0 && (
            <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-status-danger px-1 text-xs font-bold text-white shadow-xs">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-80 max-w-[calc(100vw-2rem)] p-0 sm:w-96">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/80 px-4 py-3">
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-cyan-600" />
              <h3 className="text-sm font-bold text-slate-900">Thông báo</h3>
              {unreadCount > 0 && (
                <span className="rounded-full bg-cyan-100 px-2 py-0.5 text-xs font-semibold text-cyan-700">
                  {unreadCount} mới
                </span>
              )}
            </div>
            {unreadCount > 0 && (
              <Button
                type="button"
                onClick={handleMarkAllAsRead}
                variant="ghost"
                size="sm"
                className="h-auto gap-1 px-1.5 py-1 text-xs font-semibold text-cyan-600 hover:bg-cyan-50 hover:text-cyan-800"
              >
                <CheckCheck className="h-3.5 w-3.5" /> Đọc tất cả
              </Button>
            )}
          </div>

          {/* List */}
          <div className="max-h-96 overflow-y-auto divide-y divide-slate-100">
            {loading ? (
              <div className="flex items-center justify-center gap-2 py-10 text-xs text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin text-cyan-600" /> Đang tải thông báo...
              </div>
            ) : notifications.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-400">
                Bạn chưa có thông báo nào.
              </div>
            ) : (
              notifications.map((item) => {
                const isOrderCreated = item.type === 'ORDER_CREATED';
                const isStatusChanged = item.type === 'ORDER_STATUS_CHANGED';
                const isMessage = item.type === 'NEW_MESSAGE';

                return (
                  <DropdownMenuItem
                    key={item.id}
                    onSelect={() => void handleNotificationClick(item)}
                    className={`w-full items-start gap-3 rounded-none border-b border-slate-100 px-3.5 py-3.5 text-left transition focus:bg-slate-50 ${
                      !item.isRead ? 'bg-cyan-50/40 font-medium' : 'bg-white'
                    }`}
                  >
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                        isOrderCreated
                          ? 'bg-status-warning-soft text-status-warning'
                          : isStatusChanged
                          ? 'bg-status-success-soft text-status-success'
                          : isMessage
                          ? 'bg-cyan-100 text-cyan-700'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {isOrderCreated ? (
                        <ShoppingBag className="h-4 w-4" />
                      ) : isStatusChanged ? (
                        <PackageCheck className="h-4 w-4" />
                      ) : isMessage ? (
                        <MessageCircle className="h-4 w-4" />
                      ) : (
                        <Info className="h-4 w-4" />
                      )}
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className={`text-xs font-semibold truncate ${!item.isRead ? 'text-slate-900' : 'text-slate-700'}`}>
                          {item.title}
                        </p>
                        <span className="text-xs text-slate-400 shrink-0">{timeAgo(item.createdAt)}</span>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-600 line-clamp-2 leading-relaxed">
                        {item.message}
                      </p>
                    </div>

                    {!item.isRead && (
                      <span className="h-2 w-2 shrink-0 rounded-full bg-cyan-600 mt-1.5" />
                    )}
                  </DropdownMenuItem>
                );
              })
            )}
          </div>

          {/* Footer */}
          <>
            <DropdownMenuSeparator className="my-0" />
            <DropdownMenuItem
              onSelect={() => {
                if (isShop) navigate('/my/sales?scope=SHOP');
                else navigate('/my/orders');
              }}
              className="justify-center gap-1 rounded-none bg-slate-50/50 py-2 text-xs font-semibold text-slate-600 focus:bg-slate-100 focus:text-cyan-700"
            >
              {isShop ? 'Đơn bán cửa hàng' : 'Đơn mua'} <ExternalLink className="h-3 w-3" />
            </DropdownMenuItem>
          </>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
