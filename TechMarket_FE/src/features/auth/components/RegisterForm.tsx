import { useState } from 'react';
import { AlertCircle, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import GoogleIconButton from './GoogleIconButton';
import { useAuthStore } from '@/features/auth/authStore';
import { authApi } from '@/features/auth/services/authApi';

const INPUT_CLASS = 'w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-slate-900 focus:ring-2 focus:ring-slate-200';

interface RegisterFormProps {
  onRegistered: (email: string) => void;
  onGoogleSuccess: () => void;
}

export default function RegisterForm({ onRegistered, onGoogleSuccess }: RegisterFormProps) {
  const setAuth = useAuthStore((state) => state.setAuth);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      setError('Mật khẩu nhập lại không khớp.');
      return;
    }
    setLoading(true);
    setError(null);

    try {
      const res = await authApi.register({ fullName, email, password });
      if (res.success) onRegistered(email);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Đã có lỗi xảy ra. Vui lòng thử lại.');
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
        onGoogleSuccess();
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Đăng ký / Đăng nhập Google thất bại');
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

      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          id="register-name"
          name="name"
          type="text"
          autoComplete="name"
          required
          aria-label="Họ và tên"
          placeholder="Họ và tên"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          className={INPUT_CLASS}
        />

        <Input
          id="register-email"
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

        <Input
          id="register-password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          aria-label="Mật khẩu"
          placeholder="Mật khẩu"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className={INPUT_CLASS}
        />

        <Input
          id="register-confirm-password"
          name="confirm-password"
          type="password"
          autoComplete="new-password"
          required
          aria-label="Nhập lại mật khẩu"
          placeholder="Nhập lại mật khẩu"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          className={INPUT_CLASS}
        />

        <Button variant="ghost"
          type="submit"
          disabled={loading}
          className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? <Loader2 aria-label="Đang xử lý" className="h-4 w-4 animate-spin" /> : 'Đăng ký'}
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
