import type { FormEventHandler } from 'react';
import { AlertCircle, CheckCircle2, KeyRound, Lock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

interface PasswordTabProps {
  oldPassword: string;
  setOldPassword: (value: string) => void;
  newPassword: string;
  setNewPassword: (value: string) => void;
  changingPassword: boolean;
  success: string | null;
  error: string | null;
  onSubmit: FormEventHandler<HTMLFormElement>;
}

export default function PasswordTab({
  oldPassword,
  setOldPassword,
  newPassword,
  setNewPassword,
  changingPassword,
  success,
  error,
  onSubmit,
}: PasswordTabProps) {
  return (
    <div className="max-w-md space-y-6 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
      <h2 className="flex items-center gap-2 border-b border-slate-100 pb-3 text-base font-semibold text-slate-900">
        <KeyRound className="h-5 w-5 text-cyan-600" />
        <span>Đổi mật khẩu</span>
      </h2>

      {success && (
        <div className="flex items-center gap-2 rounded-xl border border-status-success-border bg-status-success-soft p-3.5 text-xs font-medium text-status-success">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{success}</span>
        </div>
      )}
      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-status-danger-border bg-status-danger-soft p-3.5 text-xs text-status-danger-strong">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={onSubmit} className="space-y-4">
        <label className="block space-y-1">
          <span className="text-xs font-semibold text-slate-700">Mật khẩu hiện tại</span>
          <span className="relative block">
            <Input
              type="password"
              required
              value={oldPassword}
              onChange={(event) => setOldPassword(event.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 transition focus:border-cyan-600 focus:bg-white focus:outline-none"
            />
            <Lock className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          </span>
        </label>

        <label className="block space-y-1">
          <span className="text-xs font-semibold text-slate-700">Mật khẩu mới</span>
          <span className="relative block">
            <Input
              type="password"
              required
              minLength={6}
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 transition focus:border-cyan-600 focus:bg-white focus:outline-none"
            />
            <Lock className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          </span>
        </label>

        <Button
          variant="ghost"
          type="submit"
          disabled={changingPassword}
          className="w-full rounded-lg border border-slate-200 bg-white py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          {changingPassword ? 'Đang cập nhật...' : 'Cập nhật mật khẩu'}
        </Button>
      </form>
    </div>
  );
}
