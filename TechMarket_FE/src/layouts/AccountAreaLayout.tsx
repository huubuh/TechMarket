import { Suspense, useId } from 'react';
import { LayoutGroup, motion, useReducedMotion } from 'framer-motion';
import { Outlet, useLocation } from 'react-router-dom';
import Link from '@/components/ui/Link';
import { useActiveIdentityStore } from '@/features/identity/activeIdentityStore';

export default function AccountAreaLayout() {
  const { pathname, search } = useLocation();
  const animationId = useId();
  const shouldReduceMotion = useReducedMotion();
  const activeScope = useActiveIdentityStore((state) => state.scope);
  const requestedScope = new URLSearchParams(search).get('scope');
  const scope = requestedScope === 'SHOP' || requestedScope === 'PERSONAL'
    ? requestedScope
    : activeScope;
  const tabs = [
    { label: 'Hồ sơ', path: '/profile', href: '/profile' },
    { label: 'Tin đăng', path: '/my/listings', href: `/my/listings?scope=${scope}` },
    // Đơn mua thuộc tài khoản cá nhân nên ẩn khi đang ở chế độ cửa hàng.
    ...(scope === 'SHOP' ? [] : [{ label: 'Đơn mua', path: '/my/orders', href: '/my/orders' }]),
    { label: 'Đơn bán', path: '/my/sales', href: `/my/sales?scope=${scope}` },
    { label: 'Yêu thích', path: '/favorites', href: '/favorites' },
  ];

  // Trang con như thống kê đơn bán vẫn đánh dấu tab cha.
  const isActive = (path: string) => pathname === path || pathname.startsWith(`${path}/`);

  return (
    <main className="marketplace-container min-h-screen bg-slate-50 py-6 text-slate-900">
      <div className="space-y-6">
        {/* Layout được giữ giữa các trang để underline trượt liên tục giữa tab cũ và mới. */}
        <LayoutGroup id={animationId}>
          <motion.nav layoutScroll aria-label="Quản lý tài khoản" className="overflow-x-auto border-b border-slate-200">
            <div className="flex w-max min-w-full gap-6 sm:gap-8">
              {tabs.map((tab) => (
                <Link
                  key={tab.path}
                  href={tab.href}
                  aria-current={isActive(tab.path) ? 'page' : undefined}
                  className={`relative inline-flex border-b-2 border-transparent px-1 py-3 text-sm font-semibold whitespace-nowrap transition-colors focus-visible:outline-offset-4 ${
                    isActive(tab.path)
                      ? 'text-slate-900'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                  {isActive(tab.path) && (
                    shouldReduceMotion ? (
                      <span aria-hidden="true" className="pointer-events-none absolute -bottom-0.5 inset-x-0 h-0.5 bg-slate-900" />
                    ) : (
                      <motion.span
                        aria-hidden="true"
                        layoutId="account-tab-underline"
                        className="pointer-events-none absolute -bottom-0.5 inset-x-0 h-0.5 bg-slate-900"
                        transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                      />
                    )
                  )}
                </Link>
              ))}
            </div>
          </motion.nav>
        </LayoutGroup>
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
    </main>
  );
}
