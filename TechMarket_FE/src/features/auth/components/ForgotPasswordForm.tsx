import { useState } from 'react';
import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { authApi } from '@/features/auth/services/authApi';
import { INPUT_CLASS, SUBMIT_CLASS } from './authFormStyles';

interface ForgotPasswordFormProps {
  defaultEmail: string;
  onReset: (email: string) => void;
}

export default function ForgotPasswordForm({ defaultEmail, onReset }: ForgotPasswordFormProps) {
  const [step, setStep] = useState<'email' | 'reset'>('email');
  const [email, setEmail] = useState(defaultEmail);
  const [otpCode, setOtpCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await authApi.forgotPassword(email);
      if (res.success) setStep('reset');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Đã có lỗi xảy ra. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await authApi.resetPassword({ email, otpCode, newPassword });
      if (res.success) onReset(email);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Mã OTP không đúng hoặc đã hết hạn.');
    } finally {
      setLoading(false);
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

      {step === 'reset' && !error && (
        <div role="status" className="flex items-start gap-2 rounded-lg border border-status-success-border bg-status-success-soft p-3 text-sm text-status-success">
          <CheckCircle2 aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
          <span>Mã OTP đã được gửi đến email của bạn.</span>
        </div>
      )}

      {step === 'email' ? (
        <form onSubmit={handleRequestOtp} className="space-y-4">
          <Input
            id="forgot-email"
            name="email"
            type="email"
            autoComplete="email"
            required
            aria-label="Email tài khoản"
            placeholder="Email tài khoản"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={INPUT_CLASS}
          />
          <Button variant="ghost" type="submit" disabled={loading} className={SUBMIT_CLASS}>
            {loading ? <Loader2 aria-label="Đang gửi" className="h-4 w-4 animate-spin" /> : 'Gửi mã OTP'}
          </Button>
        </form>
      ) : (
        <form onSubmit={handleReset} className="space-y-4">
          <p className="break-all text-center text-sm text-slate-500">{email}</p>
          <Input
            id="reset-otp"
            name="otp"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            required
            maxLength={6}
            aria-label="Mã OTP 6 chữ số"
            placeholder="Mã OTP 6 chữ số"
            value={otpCode}
            onChange={(e) => setOtpCode(e.target.value)}
            className={`${INPUT_CLASS} tracking-widest`}
          />
          <Input
            id="reset-password"
            name="new-password"
            type="password"
            autoComplete="new-password"
            required
            aria-label="Mật khẩu mới"
            placeholder="Mật khẩu mới, tối thiểu 6 ký tự"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className={INPUT_CLASS}
          />
          <Button variant="ghost" type="submit" disabled={loading} className={SUBMIT_CLASS}>
            {loading ? <Loader2 aria-label="Đang cập nhật" className="h-4 w-4 animate-spin" /> : 'Đặt lại mật khẩu'}
          </Button>
        </form>
      )}
    </div>
  );
}
