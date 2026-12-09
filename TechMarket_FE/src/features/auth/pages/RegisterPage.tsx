import { useState } from 'react';
import Link from '@/components/ui/Link';
import { useRouter } from '@/app/hooks';
import { useAuthStore } from '@/features/auth/authStore';
import { AlertCircle, Loader2 } from 'lucide-react';
import { GoogleLogin } from '@react-oauth/google';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { authApi } from '@/features/auth/services/authApi';

export default function RegisterPage() {
  const router = useRouter();
  const setAuth = useAuthStore((state) => state.setAuth);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await authApi.register({ fullName, email, password, phone });

      if (res.success) {
        // Redirect to OTP verification page with email parameter
        router.push(`/verify-email?email=${encodeURIComponent(email)}`);
      }
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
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
        router.push('/');
      }
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('Đăng ký / Đăng nhập Google thất bại');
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

        <section aria-labelledby="register-title" className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <header className="mb-6 space-y-2 text-center">
            <h1 id="register-title" className="text-2xl font-bold tracking-tight text-slate-900">Tạo tài khoản mới</h1>
            <p className="text-sm leading-6 text-slate-500">Tham gia cộng đồng mua bán & tư vấn linh kiện PC</p>
          </header>

          <div className="space-y-5">
            {error && (
              <div role="alert" className="flex items-start gap-2 rounded-lg border border-status-danger-border bg-status-danger-soft p-3 text-sm text-status-danger-strong">
                <AlertCircle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="flex w-full justify-center">
              <GoogleLogin
                onSuccess={handleGoogleSuccess}
                onError={() => setError('Đăng nhập Google thất bại')}
                shape="rectangular"
                theme="outline"
                text="signup_with"
              />
            </div>

            <div className="flex items-center gap-3 text-xs text-slate-400">
              <span className="h-px flex-1 bg-slate-200" />
              <span>Hoặc đăng ký với Email</span>
              <span className="h-px flex-1 bg-slate-200" />
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label htmlFor="register-name" className="block text-sm font-medium text-slate-700">Họ và tên</label>
                <Input
                  id="register-name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  required
                  placeholder="Nguyễn Văn A"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-cyan-600 focus:ring-2 focus:ring-cyan-100"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="register-email" className="block text-sm font-medium text-slate-700">Địa chỉ Email</label>
                <Input
                  id="register-email"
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
                <label htmlFor="register-phone" className="block text-sm font-medium text-slate-700">Số điện thoại (tùy chọn)</label>
                <Input
                  id="register-phone"
                  name="tel"
                  type="tel"
                  autoComplete="tel"
                  placeholder="0912345678"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-cyan-600 focus:ring-2 focus:ring-cyan-100"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="register-password" className="block text-sm font-medium text-slate-700">Mật khẩu</label>
                <Input
                  id="register-password"
                  name="password"
                  type="password"
                  autoComplete="new-password"
                  required
                  placeholder="Tối thiểu 6 ký tự"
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
                <span>{loading ? 'Đang gửi mã OTP...' : 'Tạo tài khoản & Nhận OTP'}</span>
              </Button>
            </form>

            <p className="border-t border-slate-100 pt-5 text-center text-sm text-slate-500">
              Đã có tài khoản?{' '}
              <Link href="/login" className="font-semibold text-cyan-600 underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-600">
                Đăng nhập
              </Link>
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
