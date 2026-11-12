import { useState } from 'react';
import { AlertCircle, Loader2 } from 'lucide-react';
import Link from '@/components/ui/Link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import GoogleIconButton from './GoogleIconButton';
import { useAuthStore } from '@/features/auth/authStore';
import { authApi } from '@/features/auth/services/authApi';

const INPUT_CLASS = 'w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-slate-900 focus:ring-2 focus:ring-slate-200';

interface LoginFormProps {
  onSuccess: () => void;
  onVerifyEmail: (email: string) => void;
}

export default function LoginForm({ onSuccess, onVerifyEmail }: LoginFormProps) {
  const setAuth = useAuthStore((state) => state.setAuth);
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
        onSuccess();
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
        onSuccess();
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Đăng nhập Google thất bại');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      {error && (
        <div role="alert" className="space-y-2 rounded-lg border border-status-danger-border bg-status-danger-soft p-3 text-sm text-status-danger-strong">
          <div className="flex items-start gap-2">
            <AlertCircle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
          {isUnverified && (
            <button
              type="button"
              onClick={() => onVerifyEmail(email)}
              className="inline-block font-semibold text-slate-900 underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900"
            >
              Xác minh ngay
            </button>
          )}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          id="login-email"
          name="email"
          type="email"
          autoComplete="email"
          required
          aria-label="Email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className={INPUT_CLASS}
        />

        <div className="space-y-1.5">
          <Input
            id="login-password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            aria-label="Mật khẩu"
            placeholder="Mật khẩu"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={INPUT_CLASS}
          />
          <Link href="/forgot-password" className="block text-right text-xs font-medium !text-slate-900 underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900">
            Quên mật khẩu?
          </Link>
        </div>

        <Button variant="ghost"
          type="submit"
          disabled={loading}
          className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? <Loader2 aria-label="Đang xử lý" className="h-4 w-4 animate-spin" /> : 'Đăng nhập'}
        </Button>
      </form>

      <div className="flex items-center gap-3 text-xs text-slate-400">
        <span className="h-px flex-1 bg-slate-200" />
        <span>hoặc</span>
        <span className="h-px flex-1 bg-slate-200" />
      </div>

      <div className="flex w-full justify-center">
        <GoogleIconButton onSuccess={handleGoogleSuccess} onError={() => setError('Đăng nhập Google thất bại')} />
      </div>
    </div>
  );
}
