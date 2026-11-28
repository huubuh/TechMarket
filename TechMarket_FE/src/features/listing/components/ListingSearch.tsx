import { Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import SearchAutocomplete from '@/components/ui/SearchAutocomplete';
import { cn } from '@/lib/utils';
import { listingQueryKeys } from '../queryKeys';
import { listingApi } from '../services/listingApi';
import type { ListingPage, ManagedListing } from '../types';
import { toListingSuggestion } from '../utils/listingSearchUtils';

interface ListingSearchProps {
  id: string;
  variant: 'desktop' | 'mobile';
  value: string;
  onChange: (value: string) => void;
  resultsHref: string;
  resultsLabel?: string;
}

type ListingPreview = Pick<ManagedListing, 'id' | 'title' | 'primaryImageUrl'>;

export default function ListingSearch({ id, variant, value, onChange, resultsHref, resultsLabel }: ListingSearchProps) {
  return (
    <SearchAutocomplete
      id={id}
      label="Tìm kiếm tin đăng"
      className={variant === 'desktop' ? 'hidden min-w-0 max-w-[620px] flex-1 lg:block' : 'mb-3'}
      value={value}
      onChange={onChange}
      queryKey={listingQueryKeys.lists}
      loadSuggestions={async (term, signal, limit) => {
        const params = new URLSearchParams({ search: term, page: '0', size: String(limit) });
        const response = await listingApi.getListings<ListingPage<ListingPreview>>(params, signal);
        return (response.data?.content ?? []).map((listing) => ({
          ...toListingSuggestion(listing),
          href: `/listings/${listing.id}`,
        }));
      }}
      resultsHref={resultsHref}
      resultsLabel={resultsLabel}
      noResultsMessage="Không tìm thấy tin phù hợp."
      renderInput={(props) => (
        <>
          <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2 text-slate-500" />
          <Input
            {...props}
            placeholder="Tìm sản phẩm..."
            className={cn(
              'h-11 pl-10 pr-10 font-medium placeholder:text-slate-500',
              variant === 'desktop' ? 'rounded-full border-transparent bg-[var(--tm-search-bg)] text-base' : 'rounded-xl bg-slate-50',
            )}
          />
        </>
      )}
    />
  );
}
