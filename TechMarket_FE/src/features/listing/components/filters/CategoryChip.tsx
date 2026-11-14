import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';

interface CategoryChipProps {
  label: string;
  title?: string;
  icon?: ReactNode;
  active: boolean;
  onClick: () => void;
}

// Chip chọn danh mục.
export default function CategoryChip({ label, title, icon, active, onClick }: CategoryChipProps) {
  return (
    <Button variant="ghost"
      type="button"
      title={title}
      aria-pressed={active}
      onClick={onClick}
      className={`flex h-9 shrink-0 items-center gap-2 rounded-full px-4 text-sm font-medium transition ${
        active
          ? 'bg-sage-200 text-sage-900 ring-1 ring-sage-300 hover:bg-sage-300 hover:text-sage-900'
          : 'bg-white text-slate-800 ring-1 ring-slate-200 hover:bg-slate-50'
      }`}
    >
      {icon}
      <span>{label}</span>
    </Button>
  );
}
