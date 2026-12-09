import type { ReactNode } from 'react';

export function IdentityEditorLayout({ children }: { children: ReactNode }) {
  return (
    <div className="space-y-6">{children}</div>
  );
}

export function IdentityEditorHeader({
  name,
  email,
  avatarUrl,
  badges,
  details,
  actions,
  fallback,
}: {
  name: string;
  email?: ReactNode;
  avatarUrl?: string | null;
  badges?: ReactNode;
  details?: ReactNode;
  actions?: ReactNode;
  fallback?: ReactNode;
}) {
  return (
    <header className="flex flex-col items-center justify-between gap-5 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-start sm:p-6">
      <div className="flex flex-col items-center gap-4 sm:flex-row">
        <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 text-xl font-semibold text-cyan-700">
          {avatarUrl ? (
            <img src={avatarUrl} alt={`Ảnh đại diện ${name}`} className="h-full w-full object-cover" />
          ) : fallback ?? (
            <span aria-hidden="true">{name ? name.charAt(0).toUpperCase() : 'U'}</span>
          )}
        </div>
        <div className="space-y-1.5 text-center sm:text-left">
          <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
            <h1 className="text-xl font-semibold text-slate-900">{name}</h1>
            {badges}
          </div>
          {email && <div className="flex items-center justify-center gap-1.5 text-xs text-slate-500 sm:justify-start">{email}</div>}
          {details && (
            <div className="flex flex-wrap items-center justify-center gap-3 pt-1 text-xs text-slate-500 sm:justify-start">
              {details}
            </div>
          )}
        </div>
      </div>
      {actions && <div className="flex items-center gap-2 sm:flex-col">{actions}</div>}
    </header>
  );
}
