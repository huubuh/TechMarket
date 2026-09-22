import { useCallback, useEffect, useRef, useState } from 'react';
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
import { useAuth } from '@/app/hooks';
import firebaseApp from '@/features/auth/firebase';
import { notificationApi, type NotificationItem } from '../notificationApi';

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
  const { isAuthenticated, user } = useAuth();
  const navigate = useNavigate();

  const [unreadCount, setUnreadCount] = useState(0);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const fetchUnreadCount = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const res = await notificationApi.getUnreadCount<{ unreadCount: number }>();
      if (res.data) {
        setUnreadCount(res.data.unreadCount || 0);
      }
    } catch {
      // Ignore count fetch errors
    }
  }, [isAuthenticated]);

  const fetchNotifications = useCallback(async () => {
    if (!isAuthenticated) return;
    setLoading(true);
    try {
      const res = await notificationApi.getNotifications<{ content: NotificationItem[] }>({
        page: 0,
        size: 15,
      });
      const items = Array.isArray(res.data) ? res.data : res.data?.content || [];
      setNotifications(items);
    } catch {
      setNotifications([]);
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  // Handle FCM Web Push setup
  useEffect(() => {
    if (!isAuthenticated || !user) return;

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
          unsubscribeOnMessage = onMessage(messaging, (_payload) => {
            void fetchUnreadCount();
            if (isOpen) {
              void fetchNotifications();
            }
          });
        }
      } catch (err) {
        // FCM setup log suppressed
      }
    };

    void setupFcm();
    void fetchUnreadCount();

    // Interval polling for unread notifications count every 30s
    const interval = setInterval(() => {
      void fetchUnreadCount();
    }, 30000);

    return () => {
      clearInterval(interval);
      if (unsubscribeOnMessage) unsubscribeOnMessage();
    };
  }, [isAuthenticated, user, fetchUnreadCount, fetchNotifications, isOpen]);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleToggle = () => {
    const nextState = !isOpen;
    setIsOpen(nextState);
    if (nextState) {
      void fetchNotifications();
    }
  };

  const handleNotificationClick = async (item: NotificationItem) => {
    if (!item.isRead) {
      try {
        await notificationApi.markAsRead(item.id);
        setNotifications((prev) =>
          prev.map((n) => (n.id === item.id ? { ...n, isRead: true } : n))
        );
        setUnreadCount((count) => Math.max(0, count - 1));
      } catch {
        // Ignore read mark error
      }
    }
    setIsOpen(false);
    if (item.targetUrl) {
      navigate(item.targetUrl);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await notificationApi.markAllAsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch {
      // Ignore
    }
  };

  if (!isAuthenticated) return null;

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Bell Button */}
      <button
        type="button"
        onClick={handleToggle}
        aria-label="Thông báo"
        className="relative inline-flex items-center justify-center rounded-xl p-2 text-slate-600 transition hover:bg-slate-100 hover:text-cyan-700 focus:outline-none"
      >
        <Bell className="h-5 w-5" />
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white shadow-xs">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div className="absolute right-0 z-50 mt-2 w-80 sm:w-96 rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden transition-all">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/80 px-4 py-3">
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-cyan-600" />
              <h3 className="text-sm font-bold text-slate-900">Thông báo</h3>
              {unreadCount > 0 && (
                <span className="rounded-full bg-cyan-100 px-2 py-0.5 text-[11px] font-semibold text-cyan-700">
                  {unreadCount} mới
                </span>
              )}
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAllAsRead}
                className="flex items-center gap-1 text-xs font-semibold text-cyan-600 hover:text-cyan-800 transition"
              >
                <CheckCheck className="h-3.5 w-3.5" /> Đọc tất cả
              </button>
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
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => void handleNotificationClick(item)}
                    className={`w-full flex items-start gap-3 p-3.5 text-left transition hover:bg-slate-50 ${
                      !item.isRead ? 'bg-cyan-50/40 font-medium' : 'bg-white'
                    }`}
                  >
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                        isOrderCreated
                          ? 'bg-amber-100 text-amber-700'
                          : isStatusChanged
                          ? 'bg-emerald-100 text-emerald-700'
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
                        <span className="text-[10px] text-slate-400 shrink-0">{timeAgo(item.createdAt)}</span>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-600 line-clamp-2 leading-relaxed">
                        {item.message}
                      </p>
                    </div>

                    {!item.isRead && (
                      <span className="h-2 w-2 shrink-0 rounded-full bg-cyan-600 mt-1.5" />
                    )}
                  </button>
                );
              })
            )}
          </div>

          {/* Footer */}
          <div className="border-t border-slate-100 bg-slate-50/50 p-2 text-center">
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                navigate('/profile?tab=orders');
              }}
              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-cyan-700"
            >
              Quản lý đơn hàng & Lịch sử <ExternalLink className="h-3 w-3" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
