import { useEffect, useRef, useState } from 'react';
import { AlertCircle, Loader2, RefreshCw, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAuthStore } from '@/features/auth/authStore';
import { authApi } from '@/features/auth/services/authApi';

const OTP_LIFETIME_SECONDS = 600;

function formatTime(seconds: number) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
}

interface VerifyOtpFormProps {
  email: string;
  onVerified: () => void;
}

export default function VerifyOtpForm({ email, onVerified }: VerifyOtpFormProps) {
  const setAuth = useAuthStore((state) => state.setAuth);
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [timer, setTimer] = useState(OTP_LIFETIME_SECONDS);
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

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
    if (value && index < 5) inputRefs.current[index + 1]?.focus();
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    const otpCode = otp.join('');
    if (otpCode.length !== 6) {
      setError('Nhập đủ 6 số.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await authApi.verifyEmail({ email, otpCode });
      if (res.success && res.data) {
        setSuccessMsg('Xác minh thành công');
        setAuth(res.data);
        onVerified();
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Mã không đúng hoặc đã hết hạn.');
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
        setSuccessMsg('Đã gửi mã mới');
        setTimer(OTP_LIFETIME_SECONDS);
        setOtp(['', '', '', '', '', '']);
      }
    } catch {
      setError('Gửi lại mã thất bại, thử lại sau.');
    } finally {
      setResending(false);
    }
  };

  return (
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

      {timer === 0 && (
        <div role="alert" className="space-y-3 rounded-lg border border-status-warning-border bg-status-warning-soft p-3 text-sm text-status-warning-strong">
          <p className="font-semibold">Mã đã hết hạn</p>
          <Button variant="ghost"
            type="button"
            onClick={handleResend}
            disabled={resending}
            className="flex min-h-10 w-full items-center justify-center gap-2 rounded-lg border border-status-warning-border bg-white px-3 py-2 text-sm font-semibold text-status-warning-strong transition-colors hover:bg-status-warning-soft-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-status-warning disabled:cursor-not-allowed disabled:opacity-50"
          >
            {resending ? <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" /> : <RefreshCw aria-hidden="true" className="h-4 w-4" />}
            <span>Gửi lại mã</span>
          </Button>
        </div>
      )}

      <form onSubmit={handleVerify} className="space-y-5">
        <fieldset className="space-y-2.5">
          <legend className="sr-only">Mã xác minh</legend>
          <div className="flex items-center justify-center gap-2">
            {otp.map((digit, index) => (
              <Input
                key={index}
                ref={(el) => {
                  inputRefs.current[index] = el;
                }}
                type="text"
                inputMode="numeric"
                aria-label={`Số thứ ${index + 1}`}
                maxLength={1}
                disabled={timer === 0}
                value={digit}
                onChange={(e) => handleChange(index, e.target.value)}
                onKeyDown={(e) => handleKeyDown(index, e)}
                className="h-11 min-w-0 flex-1 rounded-lg border border-slate-300 bg-white text-center text-lg font-semibold text-slate-900 outline-none transition focus:border-slate-900 focus:ring-2 focus:ring-slate-200 disabled:bg-slate-100 disabled:text-slate-400 sm:h-12 sm:max-w-12"
              />
            ))}
          </div>
        </fieldset>

        <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-slate-500">
          <strong className={timer === 0 ? 'font-semibold text-status-warning' : 'font-semibold text-slate-700'}>{formatTime(timer)}</strong>
          <Button variant="ghost"
            type="button"
            onClick={handleResend}
            disabled={resending || (timer > OTP_LIFETIME_SECONDS - 60 && timer < OTP_LIFETIME_SECONDS)}
            className="flex items-center gap-1.5 font-semibold text-slate-900 underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {resending ? <Loader2 aria-hidden="true" className="h-3.5 w-3.5 animate-spin" /> : <RefreshCw aria-hidden="true" className="h-3.5 w-3.5" />}
            Gửi lại mã
          </Button>
        </div>

        <Button variant="ghost"
          type="submit"
          disabled={loading || otp.join('').length !== 6 || timer === 0}
          className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? <Loader2 aria-label="Đang xử lý" className="h-4 w-4 animate-spin" /> : 'Xác nhận'}
        </Button>
      </form>
    </div>
  );
}
