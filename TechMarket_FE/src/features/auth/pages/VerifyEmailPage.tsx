import { useState, useEffect, useRef, Suspense } from 'react';
import Link from '@/components/ui/Link';
import { useRouter, useSearchParams } from '@/app/hooks';
import { useAuthStore } from '@/features/auth/authStore';
import { ShieldCheck, AlertCircle, Loader2, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { authApi } from '@/features/auth/services/authApi';

function VerifyEmailContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const emailParam = searchParams.get('email') || '';

  const setAuth = useAuthStore((state) => state.setAuth);

  const [email] = useState(emailParam);
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [timer, setTimer] = useState(600); // 10 minutes (600 seconds)

  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  // 10-minute countdown timer
  useEffect(() => {
    const countdown = setInterval(() => {
      setTimer((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(countdown);
  }, []);

  const handleChange = (index: number, value: string) => {
    if (isNaN(Number(value))) return;
    const newOtp = [...otp];
    newOtp[index] = value.substring(value.length - 1);
    setOtp(newOtp);

    // Auto advance to next input
    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleVerify = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const otpCode = otp.join('');
    if (otpCode.length !== 6) {
      setError('Vui lòng nhập đủ 6 chữ số mã OTP.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await authApi.verifyEmail({ email, otpCode });

      if (res.success && res.data) {
        setSuccessMsg('Xác thực mã OTP thành công! Đang tự động đăng nhập...');
        setAuth(res.data);
        setTimeout(() => {
          router.push('/');
        }, 1200);
      }
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('Mã OTP không hợp lệ hoặc đã hết hạn (sau 10 phút).');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setResending(true);
    setError(null);
    setSuccessMsg(null);

    try {
      const res = await authApi.resendOtp(email);

      if (res.success) {
        setSuccessMsg('Đã gửi lại Mã OTP mới về Gmail của bạn (hiệu lực 10 phút).');
        setTimer(600); // Reset 10-minute timer
        setOtp(['', '', '', '', '', '']);
      }
    } catch {
      setError('Gửi lại mã OTP thất bại. Vui lòng thử lại sau.');
    } finally {
      setResending(false);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  return (
    <section aria-labelledby="verify-email-title" className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
      <header className="mb-6 space-y-2 text-center">
        <h1 id="verify-email-title" className="text-2xl font-bold tracking-tight text-slate-900">Xác thực mã OTP Email</h1>
        <p className="text-sm leading-6 text-slate-500">
          Mã OTP 6 chữ số đã được gửi tới Gmail{' '}
          <strong className="break-all font-semibold text-slate-700">{email}</strong>
        </p>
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
            <ShieldCheck aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {timer === 0 ? (
          <div role="alert" className="space-y-3 rounded-lg border border-status-warning-border bg-status-warning-soft p-3 text-sm text-status-warning-strong">
            <p className="font-semibold">Mã OTP đã hết hạn (sau 10 phút)!</p>
            <p className="text-xs leading-5 text-status-warning">
              Vui lòng bấm nút <strong>"Gửi lại mã OTP"</strong> bên dưới để nhận mã xác thực 6 chữ số mới.
            </p>
            <Button variant="ghost"
              type="button"
              onClick={handleResend}
              disabled={resending}
              className="flex min-h-10 w-full items-center justify-center gap-2 rounded-lg border border-status-warning-border bg-white px-3 py-2 text-sm font-semibold text-status-warning-strong transition-colors hover:bg-status-warning-soft-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-status-warning disabled:cursor-not-allowed disabled:opacity-50"
            >
              {resending ? <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" /> : <RefreshCw aria-hidden="true" className="h-4 w-4" />}
              <span>Gửi lại mã OTP ngay</span>
            </Button>
          </div>
        ) : null}

        <form onSubmit={handleVerify} className="space-y-5">
          <fieldset className="space-y-2.5">
            <legend className="w-full text-center text-sm font-medium text-slate-700">
              Nhập mã OTP 6 chữ số gửi về hòm thư Gmail của bạn:
            </legend>
            <div className="flex items-center justify-center gap-2">
              {otp.map((digit, index) => (
                <Input
                  key={index}
                  ref={(el) => {
                    inputRefs.current[index] = el;
                  }}
                  type="text"
                  inputMode="numeric"
                  aria-label={`Chữ số OTP thứ ${index + 1}`}
                  maxLength={1}
                  disabled={timer === 0}
                  value={digit}
                  onChange={(e) => handleChange(index, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(index, e)}
                  className="h-11 min-w-0 flex-1 rounded-lg border border-slate-300 bg-white text-center text-lg font-semibold text-slate-900 outline-none transition focus:border-cyan-600 focus:ring-2 focus:ring-cyan-100 disabled:bg-slate-100 disabled:text-slate-400 sm:h-12 sm:max-w-12"
                />
              ))}
            </div>
          </fieldset>

          <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-slate-500">
            <span>Hiệu lực OTP: <strong className={timer === 0 ? 'font-semibold text-status-warning' : 'font-semibold text-slate-700'}>{formatTime(timer)}</strong></span>
            <Button variant="ghost"
              type="button"
              onClick={handleResend}
              disabled={resending || (timer > 540 && timer < 600)}
              className="flex items-center gap-1.5 font-semibold text-cyan-600 underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-600 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {resending ? <Loader2 aria-hidden="true" className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw aria-hidden="true" className="h-3.5 w-3.5" />}
              Gửi lại mã OTP
            </Button>
          </div>

          <Button variant="ghost"
            type="submit"
            disabled={loading || otp.join('').length !== 6 || timer === 0}
            className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-cyan-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-cyan-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading && <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />}
            <span>{loading ? 'Đang xác thực...' : 'Xác nhận mã OTP'}</span>
          </Button>
        </form>

        <p className="border-t border-slate-100 pt-5 text-center text-sm leading-6 text-slate-500">
          Chưa nhận được email? Kiểm tra thư mục Spams hoặc{' '}
          <Link href="/register" className="font-semibold text-cyan-600 underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-600">
            Đăng ký lại
          </Link>
        </p>
      </div>
    </section>
  );
}

export default function VerifyEmailPage() {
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

        <Suspense
          fallback={
            <div className="flex min-h-40 items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white text-sm text-slate-500 shadow-sm">
              <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin text-cyan-600" /> Đang tải trang xác thực...
            </div>
          }
        >
          <VerifyEmailContent />
        </Suspense>
      </main>
    </div>
  );
}
