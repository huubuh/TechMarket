import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Loader2, Package, Search, X } from 'lucide-react';
import { listingApi } from '@/features/listing/services/listingApi';
import type { LinkedListingSummary } from '../types';

interface ListingSearchResponse {
  content?: Array<{
    id: string;
    title: string;
    price: number | null;
    images?: Array<{ url: string; isPrimary?: boolean }>;
    primaryImageUrl?: string | null;
    itemCondition?: string | null;
    condition?: string | null;
    status?: string | null;
    city?: string | null;
    category?: { name?: string } | null;
    categoryName?: string | null;
  }>;
}

interface ListingPickerFieldProps {
  value: LinkedListingSummary | null;
  onChange: (listing: LinkedListingSummary | null) => void;
}

function formatPrice(price: number | null) {
  if (price == null) return 'Liên hệ';
  return `${new Intl.NumberFormat('vi-VN').format(price)} ₫`;
}

export default function ListingPickerField({ value, onChange }: ListingPickerFieldProps) {
  const [query, setQuery] = useState('');
  const [debounced, setDebounced] = useState('');
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(query.trim()), 280);
    return () => clearTimeout(timer);
  }, [query]);

  const searchQuery = useQuery({
    queryKey: ['community', 'listing-picker', debounced],
    enabled: open,
    queryFn: async () => {
      const params = new URLSearchParams({ size: '6', page: '0' });
      if (debounced) params.set('keyword', debounced);
      const response = await listingApi.getListings<ListingSearchResponse>(params);
      const items = response.success ? response.data?.content ?? [] : [];
      return items.map<LinkedListingSummary>((item) => {
        const imageUrl =
          item.primaryImageUrl ??
          item.images?.find((img) => img.isPrimary)?.url ??
          item.images?.[0]?.url ??
          null;
        return {
          id: item.id,
          title: item.title,
          price: item.price,
          imageUrl,
          condition: item.itemCondition ?? item.condition ?? null,
          status: item.status ?? 'ACTIVE',
          city: item.city ?? null,
          categoryName: item.category?.name ?? item.categoryName ?? null,
        };
      });
    },
  });

  if (value) {
    return (
      <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-2.5">
        <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-white ring-1 ring-slate-200">
          {value.imageUrl ? (
            <img src={value.imageUrl} alt={value.title} className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-slate-400">
              <Package className="h-5 w-5" aria-hidden="true" />
            </div>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-slate-900">{value.title}</p>
          <p className="text-xs font-medium text-slate-600">{formatPrice(value.price)}</p>
        </div>
        <button
          type="button"
          onClick={() => onChange(null)}
          aria-label="Bỏ sản phẩm đính kèm"
          className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-200 hover:text-slate-900"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
        <input
          type="text"
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
          }}
          placeholder="Tìm sản phẩm đang bán trên sàn (VD: RTX 3060, i5 12400F, B660)..."
          className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-slate-900"
        />
      </div>

      {open && (
        <div className="max-h-56 overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-sm">
          {searchQuery.isPending ? (
            <div className="flex items-center justify-center gap-2 py-5 text-xs text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Đang tìm sản phẩm trên sàn...
            </div>
          ) : (searchQuery.data?.length ?? 0) === 0 ? (
            <p className="px-3 py-4 text-center text-xs text-slate-500">
              Không tìm thấy tin đăng phù hợp.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {searchQuery.data!.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => {
                      onChange(item);
                      setOpen(false);
                      setQuery('');
                    }}
                    className="flex w-full items-center gap-3 px-3 py-2 text-left transition hover:bg-slate-50"
                  >
                    <div className="h-10 w-10 shrink-0 overflow-hidden rounded-md bg-slate-100">
                      {item.imageUrl ? (
                        <img src={item.imageUrl} alt="" className="h-full w-full object-cover" />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-slate-400">
                          <Package className="h-4 w-4" aria-hidden="true" />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-slate-900">{item.title}</p>
                      <p className="text-xs text-slate-500">
                        <span className="font-semibold text-slate-800">{formatPrice(item.price)}</span>
                        {item.city ? ` • ${item.city}` : ''}
                      </p>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
