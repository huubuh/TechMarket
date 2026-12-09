import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface EmptyStateProps {
  children: ReactNode;
  icon?: ReactNode;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({ children, icon, action, className }: EmptyStateProps) {
  return (
    <div className={cn('flex flex-col items-center justify-center gap-3 px-5 py-12 text-center text-sm text-slate-500', className)}>
      {icon && <span aria-hidden="true" className="text-slate-300">{icon}</span>}
      <div>{children}</div>
      {action}
    </div>
  );
}
