import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import Link from '@/components/ui/Link';
import { useRouter } from '@/app/hooks';
import { useAuthStore } from '@/features/auth/authStore';
import { AlertCircle, Loader2 } from 'lucide-react';
import { GoogleLogin } from '@react-oauth/google';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { authApi } from '@/features/auth/services/authApi';

export default function LoginPage() {
  const router = useRouter();
  const location = useLocation();
  const setAuth = useAuthStore((state) => state.setAuth);
  const from = (location.state as {
    from?: { pathname?: string; search?: string; hash?: string };
  } | null)?.from;
  const returnTo = from?.pathname?.startsWith('/') && !from.pathname.startsWith('//')
    ? `${from.pathname}${from.search ?? ''}${from.hash ?? ''}`
    : '/';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isUnverified, setIsUnverified] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setIsUnverified(false);

    try {
      const res = await authApi.login({ email, password });

      if (res.success && res.data) {
        setAuth(res.data);
        router.replace(returnTo);
      }
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
        if (err.message.toLowerCase().includes('chưa xác thực') || err.message.toLowerCase().includes('otp')) {
          setIsUnverified(true);
        }
      } else {
        setError('Đã có lỗi xảy ra. Vui lòng thử lại.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSuccess = async (credentialResponse: { credential?: string }) => {
    if (!credentialResponse.credential) return;
    setLoading(true);
    setError(null);

    try {
      const res = await authApi.googleLogin(credentialResponse.credential);

      if (res.success && res.data) {
        setAuth(res.data);
        router.replace(returnTo);
      }
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('Đăng nhập Google thất bại');
      }
    } finally {
      setLoading(false);
    }
  };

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

          <div className="space-y-5">
            {error && (
              <div role="alert" className="space-y-2 rounded-lg border border-status-danger-border bg-status-danger-soft p-3 text-sm text-status-danger-strong">
                <div className="flex items-start gap-2">
                  <AlertCircle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
                {isUnverified && (
                  <Link
                    href={`/verify-email?email=${encodeURIComponent(email)}`}
                    className="inline-block font-semibold text-cyan-600 underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-600"
                  >
                    Nhập mã OTP để xác thực ngay
                  </Link>
                )}
              </div>
            )}

            <div className="flex w-full justify-center">
              <GoogleLogin
                onSuccess={handleGoogleSuccess}
                onError={() => setError('Đăng nhập Google thất bại')}
                shape="rectangular"
                theme="outline"
                text="continue_with"
              />
            </div>

            <div className="flex items-center gap-3 text-xs text-slate-400">
              <span className="h-px flex-1 bg-slate-200" />
              <span>Hoặc với Email</span>
              <span className="h-px flex-1 bg-slate-200" />
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="login-email" className="block text-sm font-medium text-slate-700">Địa chỉ Email</label>
                <Input
                  id="login-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-cyan-600 focus:ring-2 focus:ring-cyan-100"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-3">
                  <label htmlFor="login-password" className="block text-sm font-medium text-slate-700">Mật khẩu</label>
                  <Link href="/forgot-password" className="text-sm text-cyan-600 underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-600">
                    Quên mật khẩu?
                  </Link>
                </div>
                <Input
                  id="login-password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-cyan-600 focus:ring-2 focus:ring-cyan-100"
                />
              </div>

              <Button variant="ghost"
                type="submit"
                disabled={loading}
                className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-cyan-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-cyan-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loading && <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />}
                <span>{loading ? 'Đang xử lý...' : 'Đăng nhập'}</span>
              </Button>
            </form>

            <p className="border-t border-slate-100 pt-5 text-center text-sm text-slate-500">
              Chưa có tài khoản?{' '}
              <Link href="/register" className="font-semibold text-cyan-600 underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-600">
                Đăng ký ngay
              </Link>
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
