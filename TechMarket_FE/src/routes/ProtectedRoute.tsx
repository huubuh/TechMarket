import { useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import Link from '@/components/ui/Link';
import { Button } from '@/components/ui/button';
import { useAuthStore } from '@/features/auth/authStore';
import { useAuthModalStore } from '@/features/auth/authModalStore';

// Chưa đăng nhập thì giữ nguyên địa chỉ và mở modal; đăng nhập xong trang tự hiện.
export default function ProtectedRoute() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const openAuthModal = useAuthModalStore((state) => state.openAuthModal);

  // Chỉ mở khi vào trang lúc chưa đăng nhập; đăng xuất tại chỗ thì không bật lại modal.
  useEffect(() => {
    if (!useAuthStore.getState().isAuthenticated) openAuthModal();
  }, [openAuthModal]);

  if (!isAuthenticated) {
    return (
      <section className="flex min-h-screen items-center justify-center bg-slate-50 px-4 text-center">
        <div className="max-w-sm">
          <h1 className="text-xl font-semibold text-slate-900">Vui lòng đăng nhập để tiếp tục</h1>
          <div className="mt-5 flex justify-center gap-3">
            <Button onClick={() => openAuthModal()}>Đăng nhập</Button>
            <Button variant="outline" asChild>
              <Link href="/">Về trang chủ</Link>
            </Button>
          </div>
        </div>
      </section>
    );
  }

  return <Outlet />;
}
