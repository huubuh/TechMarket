import { ChevronRight, Ellipsis } from 'lucide-react';
import Link from '@/components/ui/Link';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

export default function BreadcrumbBar({ items }: { items: BreadcrumbItem[] }) {
  if (items.length < 2) return null;
  const compact = items.length > 3;

  return (
    <nav aria-label="Đường dẫn trang" className="border-b border-slate-200/70 bg-white">
      <ol className="marketplace-container flex items-center gap-2 py-3 text-xs text-slate-600 sm:text-sm">
        {items.map((item, index) => {
          const current = index === items.length - 1;
          const middle = index > 0 && !current;
          return (
            <li key={`${index}-${item.href ?? 'current'}`} className={
              `flex items-center gap-2 ${current ? 'min-w-0 flex-1' : index === 0 ? 'shrink-0' : 'min-w-0'} ${compact && middle ? 'hidden sm:flex' : ''}`
            }>
              {index > 0 && <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />}
              {current || !item.href ? (
                <span aria-current={current ? 'page' : undefined} title={item.label} className="truncate font-medium text-slate-900">
                  {item.label}
                </span>
              ) : (
                <Link href={item.href} title={item.label} className="max-w-40 truncate rounded-sm hover:text-slate-900 hover:underline underline-offset-4 xl:max-w-56">
                  {item.label}
                </Link>
              )}
              {/* Các cấp bị rút gọn vẫn có thể bấm từ menu trên mobile. */}
              {index === 0 && compact && (
                <div className="flex items-center gap-2 sm:hidden">
                  <ChevronRight className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button type="button" aria-label="Mở các cấp trước" className="inline-flex items-center justify-center rounded-sm px-1 hover:bg-slate-100">
                        <Ellipsis className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="start" className="max-w-64">
                      {items.slice(1, -1).map((parent, parentIndex) => (
                        <DropdownMenuItem key={parentIndex} asChild={Boolean(parent.href)}>
                          {parent.href ? <Link href={parent.href} className="block break-words">{parent.label}</Link> : <span>{parent.label}</span>}
                        </DropdownMenuItem>
                      ))}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
