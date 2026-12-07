import { useEffect, useRef, useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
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

// Ô tìm và chọn sản phẩm đang bán trên sàn để đính kèm vào bài viết cộng đồng
export default function ListingPickerField({ value, onChange }: ListingPickerFieldProps) {
  const [query, setQuery] = useState('');
  const [debounced, setDebounced] = useState('');
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(query.trim()), 260);
    return () => clearTimeout(timer);
  }, [query]);

  // Tự đóng danh sách gợi ý khi người dùng bấm ra ngoài
  useEffect(() => {
    if (!open) return;
    const handleOutsideClick = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [open]);

  const searchQuery = useQuery({
    queryKey: ['community', 'listing-picker', debounced],
    enabled: open,
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const params = new URLSearchParams({ size: '8', page: '0' });
      // Backend ListingFilterRequest dùng tham số `search` để tìm theo tiêu đề/mô tả
      if (debounced) params.set('search', debounced);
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
      <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-2.5 shadow-2xs">
        <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-slate-100 ring-1 ring-slate-200/80">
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
          <p className="text-xs font-medium text-slate-600">
            {formatPrice(value.price)}
            {value.categoryName ? ` • ${value.categoryName}` : ''}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onChange(null)}
          aria-label="Bỏ sản phẩm đính kèm"
          className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-800"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    );
  }

  const results = searchQuery.data ?? [];
  const isInitialLoading = searchQuery.isPending && !searchQuery.isPlaceholderData;

  return (
    <div ref={containerRef} className="space-y-2">
      <div className="relative">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
          aria-hidden="true"
        />
        <input
          type="text"
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(event) => {
            setQuery(event.target.value);
            if (!open) setOpen(true);
          }}
          placeholder="Nhập tên linh kiện/sản phẩm (VD: RTX 4060, i5-14600K, RAM DDR5)..."
          className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-9 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-slate-900"
        />
        <div className="absolute right-2.5 top-1/2 flex -translate-y-1/2 items-center gap-1">
          {searchQuery.isFetching && (
            <Loader2 className="h-4 w-4 animate-spin text-slate-400" aria-hidden="true" />
          )}
          {query && (
            <button
              type="button"
              aria-label="Xóa từ khóa tìm kiếm"
              onClick={() => {
                setQuery('');
                setDebounced('');
              }}
              className="rounded-full p-0.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Giữ chiều cao cố định (h-52) để modal không bị giật lên xuống khi gõ tìm kiếm */}
      {open && (
        <div className="h-52 overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xs">
          {isInitialLoading ? (
            <div className="flex h-full items-center justify-center gap-2 text-xs text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Đang tìm sản phẩm trên sàn...
            </div>
          ) : results.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center px-4 text-center text-xs text-slate-500">
              <Package className="mb-1.5 h-5 w-5 text-slate-300" aria-hidden="true" />
              <p>
                {debounced
                  ? `Không tìm thấy sản phẩm nào khớp với "${debounced}".`
                  : 'Chưa có sản phẩm đang bán nào trên sàn.'}
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {results.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => {
                      onChange(item);
                      setOpen(false);
                      setQuery('');
                      setDebounced('');
                    }}
                    className="flex w-full items-center gap-3 px-3 py-2.5 text-left transition hover:bg-slate-50"
                  >
                    <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-slate-100 ring-1 ring-slate-200/60">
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
                      <p className="mt-0.5 text-xs text-slate-500">
                        <span className="font-semibold text-slate-800">{formatPrice(item.price)}</span>
                        {item.categoryName ? ` • ${item.categoryName}` : ''}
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
