import { useState } from 'react';
import Link from '@/components/ui/Link';
import { useRouter } from '@/app/hooks';
import { AlertCircle, Loader2, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { authApi } from '@/features/auth/services/authApi';

export default function ForgotPasswordPage() {
  const router = useRouter();

  const [step, setStep] = useState<1 | 2>(1); // 1: Send OTP, 2: Enter OTP & New Password
  const [email, setEmail] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccessMsg(null);

    try {
      const res = await authApi.forgotPassword(email);

      if (res.success) {
        setSuccessMsg('Mã OTP khôi phục mật khẩu đã được gửi đến email của bạn.');
        setStep(2);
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

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccessMsg(null);

    try {
      const res = await authApi.resetPassword({ email, otpCode, newPassword });

      if (res.success) {
        setSuccessMsg('Đặt lại mật khẩu thành công! Đang chuyển đến trang đăng nhập...');
        setTimeout(() => {
          router.push('/login');
        }, 2000);
      }
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('Mã OTP không đúng hoặc đã hết hạn.');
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

        <section aria-labelledby="forgot-password-title" className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <header className="mb-6 space-y-2 text-center">
            <h1 id="forgot-password-title" className="text-2xl font-bold tracking-tight text-slate-900">Khôi phục mật khẩu</h1>
            <p className="text-sm leading-6 text-slate-500">Nhận mã OTP qua email để đặt lại mật khẩu mới</p>
          </header>

          <div className="space-y-5">
            {error && (
              <div role="alert" className="flex items-start gap-2 rounded-lg border border-status-danger-border bg-status-danger-soft p-3 text-sm text-status-danger-strong">
                <AlertCircle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {successMsg && (
              <div role="status" className="flex items-start gap-2 rounded-lg border border-status-success-border bg-status-success-soft p-3 text-sm text-status-success">
                <CheckCircle2 aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{successMsg}</span>
              </div>
            )}

            {step === 1 ? (
              <form onSubmit={handleRequestOtp} className="space-y-4">
                <div className="space-y-1.5">
                  <label htmlFor="forgot-email" className="block text-sm font-medium text-slate-700">Nhập Email tài khoản</label>
                  <Input
                    id="forgot-email"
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

                <Button variant="ghost"
                  type="submit"
                  disabled={loading}
                  className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-cyan-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-cyan-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {loading && <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />}
                  <span>{loading ? 'Đang gửi OTP...' : 'Gửi mã OTP qua Email'}</span>
                </Button>
              </form>
            ) : (
              <form onSubmit={handleResetPassword} className="space-y-4">
                <div className="space-y-1.5">
                  <label htmlFor="reset-email" className="block text-sm font-medium text-slate-700">Email</label>
                  <Input
                    id="reset-email"
                    name="email"
                    type="email"
                    disabled
                    value={email}
                    className="w-full rounded-lg border border-slate-200 bg-slate-100 px-3.5 py-2.5 text-sm text-slate-500 outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="reset-otp" className="block text-sm font-medium text-slate-700">Mã OTP 6 chữ số</label>
                  <Input
                    id="reset-otp"
                    name="otp"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    required
                    maxLength={6}
                    placeholder="123456"
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold tracking-widest text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-cyan-600 focus:ring-2 focus:ring-cyan-100"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="reset-password" className="block text-sm font-medium text-slate-700">Mật khẩu mới</label>
                  <Input
                    id="reset-password"
                    name="new-password"
                    type="password"
                    autoComplete="new-password"
                    required
                    placeholder="Mật khẩu mới tối thiểu 6 ký tự"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-cyan-600 focus:ring-2 focus:ring-cyan-100"
                  />
                </div>

                <Button variant="ghost"
                  type="submit"
                  disabled={loading}
                  className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-cyan-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-cyan-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {loading && <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />}
                  <span>{loading ? 'Đang cập nhật...' : 'Đặt lại mật khẩu'}</span>
                </Button>
              </form>
            )}

            <p className="border-t border-slate-100 pt-5 text-center text-sm text-slate-500">
              Quay lại{' '}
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
