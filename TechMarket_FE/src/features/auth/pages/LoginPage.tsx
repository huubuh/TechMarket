import { useLocation } from 'react-router-dom';
import Link from '@/components/ui/Link';
import { useRouter } from '@/app/hooks';
import LoginForm from '@/features/auth/components/LoginForm';

export default function LoginPage() {
  const router = useRouter();
  const location = useLocation();
  const from = (location.state as {
    from?: { pathname?: string; search?: string; hash?: string };
  } | null)?.from;
  const returnTo = from?.pathname?.startsWith('/') && !from.pathname.startsWith('//')
    ? `${from.pathname}${from.search ?? ''}${from.hash ?? ''}`
    : '/';

  return (
    <div className="flex min-h-screen bg-slate-50 px-4 py-8 sm:py-12">
      <main className="mx-auto my-auto w-full max-w-md space-y-4">
        <Link
          href="/"
          aria-label="Về trang chủ TechMarket.AI"
          className="mx-auto flex w-fit items-center text-sm font-semibold text-slate-600 transition-colors hover:text-cyan-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-600 focus-visible:ring-offset-2"
        >
          &larr;&nbsp; TechMarket.AI
        </Link>

        <section aria-labelledby="login-title" className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <header className="mb-6 space-y-2 text-center">
            <h1 id="login-title" className="text-2xl font-bold tracking-tight text-slate-900">Đăng nhập tài khoản</h1>
            <p className="text-sm leading-6 text-slate-500">Truy cập chợ linh kiện & sử dụng trợ lý AI tư vấn PC</p>
          </header>

          <LoginForm
            onSuccess={() => router.replace(returnTo)}
            onVerifyEmail={(email) => router.push(`/verify-email?email=${encodeURIComponent(email)}`)}
          />

          <p className="mt-5 border-t border-slate-100 pt-5 text-center text-sm text-slate-500">
            Chưa có tài khoản?{' '}
            <Link href="/register" className="font-semibold text-cyan-600 underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-600">
              Đăng ký ngay
            </Link>
          </p>
        </section>
      </main>
    </div>
  );
}
