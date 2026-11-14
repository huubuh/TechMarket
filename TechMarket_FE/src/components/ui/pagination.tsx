import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface PaginationProps {
  /** Chỉ số trang bắt đầu từ 0, giống API. */
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  disabled?: boolean;
  className?: string;
}

function getPageItems(current: number, total: number): Array<number | null> {
  if (total <= 7) return Array.from({ length: total }, (_, index) => index);
  const pages = new Set([0, total - 1, current - 1, current, current + 1]);
  const sorted = [...pages].filter((page) => page >= 0 && page < total).sort((a, b) => a - b);
  return sorted.flatMap((page, index) => (index > 0 && page - sorted[index - 1] > 1 ? [null, page] : [page]));
}

export function Pagination({ page, totalPages, onPageChange, disabled = false, className }: PaginationProps) {
  if (totalPages <= 1) return null;

  const arrowClass = 'h-8 w-8 rounded-xl border border-slate-200 bg-white p-0 text-slate-700 shadow-sm hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40 sm:h-9 sm:w-9';
  return (
    <nav aria-label="Phân trang" className={cn('flex flex-wrap items-center justify-center gap-1 sm:gap-3', className)}>
      <Button type="button" variant="ghost" disabled={disabled || page <= 0} onClick={() => onPageChange(page - 1)} aria-label="Trang trước" className={arrowClass}>
        <ChevronLeft aria-hidden="true" />
      </Button>
      {getPageItems(page, totalPages).map((item, index) => item === null ? (
        <span key={`gap-${index}`} className="px-1 text-xs text-slate-400" aria-hidden="true">…</span>
      ) : (
        <Button key={item} type="button" variant="ghost" disabled={disabled} aria-label={`Trang ${item + 1}`} aria-current={item === page ? 'page' : undefined}
          onClick={() => { if (item !== page) onPageChange(item); }}
          className={cn('h-8 min-w-8 rounded-xl border px-2 text-sm font-semibold sm:h-9 sm:min-w-9 sm:px-3',
            item === page ? 'border-cyan-600 bg-cyan-600 text-white hover:bg-cyan-700 hover:text-white' : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50')}>
          {item + 1}
        </Button>
      ))}
      <Button type="button" variant="ghost" disabled={disabled || page + 1 >= totalPages} onClick={() => onPageChange(page + 1)} aria-label="Trang sau" className={arrowClass}>
        <ChevronRight aria-hidden="true" />
      </Button>
    </nav>
  );
}
