import { Suspense, useId, useState } from 'react';
import { LayoutGroup, motion, useReducedMotion } from 'framer-motion';
import { Outlet, useLocation } from 'react-router-dom';
import { ArrowRight, Pencil, Store, User as UserIcon } from 'lucide-react';
import Link from '@/components/ui/Link';
import { useAuthStore } from '@/features/auth/authStore';
import { normalizeUserRole } from '@/features/auth/types';
import { useActiveIdentityStore } from '@/features/identity/activeIdentityStore';
import EditProfileModal from '@/features/auth/components/EditProfileModal';

export default function AccountAreaLayout() {
  const { pathname } = useLocation();
  const animationId = useId();
  const shouldReduceMotion = useReducedMotion();
  const user = useAuthStore((state) => state.user);
  const userRole = normalizeUserRole(user?.role);
  const activeScope = useActiveIdentityStore((state) => state.scope);
  const isShop = activeScope === 'SHOP';
  const [editProfileOpen, setEditProfileOpen] = useState(false);

  const tabs = [
    { label: 'Tin đăng cá nhân', path: '/my/listings', href: '/my/listings?scope=PERSONAL' },
    { label: 'Đơn mua', path: '/my/orders', href: '/my/orders' },
    { label: 'Đơn bán cá nhân', path: '/my/sales', href: '/my/sales?scope=PERSONAL' },
    { label: 'Yêu thích', path: '/favorites', href: '/favorites' },
    { label: 'Báo cáo của tôi', path: '/my/reports', href: '/my/reports' },
  ];

  // Trang con như thống kê đơn bán vẫn đánh dấu tab cha.
  const isActive = (path: string) => pathname === path || pathname.startsWith(`${path}/`);

  return (
    <main className="marketplace-container min-h-screen py-6 text-slate-900">
      <div className="space-y-6">
        {/* Gom thông tin tài khoản và thanh tab vào cùng 1 khối gọn gàng */}
        <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs">
          <div className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-3">
              <Link
                href={user?.id ? `/users/${user.id}` : '/my/listings'}
                className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-slate-900 text-sm font-bold text-white transition hover:opacity-90"
              >
                {user?.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                ) : (
                  (user?.fullName || 'U').charAt(0).toUpperCase()
                )}
              </Link>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={user?.id ? `/users/${user.id}` : '/my/listings'}
                    className="truncate text-sm font-bold text-slate-900 hover:underline"
                  >
                    {user?.fullName || 'Tài khoản cá nhân'}
                  </Link>
                  <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                    <UserIcon className="h-3 w-3" aria-hidden="true" />
                    Cá nhân
                  </span>
                </div>
                <p className="truncate text-xs text-slate-500">
                  {user?.email || 'Quản lý tin đăng, đơn hàng và danh sách yêu thích'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setEditProfileOpen(true)}
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                Sửa hồ sơ
              </button>

              {(isShop || userRole === 'SELLER') ? (
                <Link
                  href="/seller-center"
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-lavender-200 bg-lavender-100/70 px-3 py-1.5 text-xs font-semibold text-lavender-900 transition hover:bg-lavender-100"
                >
                  <Store className="h-3.5 w-3.5" aria-hidden="true" />
                  Kênh Cửa hàng
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              ) : userRole === 'USER' ? (
                <Link
                  href="/seller/register"
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-lavender-200 bg-lavender-100/70 px-3 py-1.5 text-xs font-semibold text-lavender-900 transition hover:bg-lavender-100"
                >
                  <Store className="h-3.5 w-3.5" aria-hidden="true" />
                  Mở cửa hàng
                </Link>
              ) : null}
            </div>
          </div>

          {/* Layout được giữ giữa các trang để underline trượt liên tục giữa tab cũ và mới. */}
          <LayoutGroup id={animationId}>
            <motion.nav
              layoutScroll
              aria-label="Quản lý tài khoản"
              className="overflow-x-auto border-t border-slate-100 px-5"
            >
              <div className="flex w-max min-w-full gap-6">
                {tabs.map((tab) => (
                  <Link
                    key={tab.path}
                    href={tab.href}
                    aria-current={isActive(tab.path) ? 'page' : undefined}
                    className={`relative inline-flex border-b-2 border-transparent py-3 text-xs font-semibold whitespace-nowrap transition-colors focus-visible:outline-offset-4 sm:text-sm ${
                      isActive(tab.path)
                        ? 'text-slate-900'
                        : 'text-slate-500 hover:text-slate-900'
                    }`}
                  >
                    {tab.label}
                    {isActive(tab.path) && (
                      shouldReduceMotion ? (
                        <span aria-hidden="true" className="pointer-events-none absolute -bottom-px inset-x-0 h-0.5 bg-slate-900" />
                      ) : (
                        <motion.span
                          aria-hidden="true"
                          layoutId="account-tab-underline"
                          className="pointer-events-none absolute -bottom-px inset-x-0 h-0.5 bg-slate-900"
                          transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                        />
                      )
                    )}
                  </Link>
                ))}
              </div>
            </motion.nav>
          </LayoutGroup>
        </div>
        {/* Chỉ đổi pathname mới chạy fade; lọc, phân trang và đổi scope không chạy lại. */}
        <Suspense fallback={<div role="status" className="flex min-h-32 items-center justify-center text-sm text-slate-500">Đang tải trang...</div>}>
          <motion.div
            key={pathname}
            className="space-y-6"
            initial={{ opacity: shouldReduceMotion ? 1 : 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: shouldReduceMotion ? 0 : 0.18, ease: [0.22, 1, 0.36, 1] }}
          >
            <Outlet />
          </motion.div>
        </Suspense>
      </div>
      <EditProfileModal open={editProfileOpen} onClose={() => setEditProfileOpen(false)} />
    </main>
  );
}
