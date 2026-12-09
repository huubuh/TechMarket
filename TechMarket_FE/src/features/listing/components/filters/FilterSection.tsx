import type { ReactNode } from 'react';

interface FilterSectionProps {
  title: string;
  first?: boolean;
  children: ReactNode;
}

// Một nhóm lọc trong cửa sổ bộ lọc.
export default function FilterSection({ title, first, children }: FilterSectionProps) {
  return (
    <div className={first ? '' : 'border-t border-slate-100 pt-4'}>
      <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">{title}</h3>
      {children}
    </div>
  );
}
