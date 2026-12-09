import { forwardRef } from 'react';
import { Search } from 'lucide-react';
import { Input, type InputProps } from '@/components/ui/input';
import { cn } from '@/lib/utils';

export const SearchInput = forwardRef<HTMLInputElement, InputProps>(
  ({ className, type = 'search', ...props }, ref) => (
    <div className="relative min-w-0 flex-1">
      <Search
        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
        aria-hidden="true"
      />
      <Input ref={ref} type={type} className={cn('rounded-xl pl-9', className)} {...props} />
    </div>
  ),
);
SearchInput.displayName = 'SearchInput';
