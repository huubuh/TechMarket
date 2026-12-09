import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface LoadingStateProps {
  label?: string;
  className?: string;
}

export function LoadingState({ label = 'Đang tải...', className }: LoadingStateProps) {
  return (
    <div role="status" className={cn('flex items-center justify-center gap-2 py-12 text-sm text-slate-500', className)}>
      <Loader2 className="h-5 w-5 shrink-0 animate-spin text-cyan-600" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}
