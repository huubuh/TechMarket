import { useMemo, useState } from 'react';
import { ArrowUpRight, ImageIcon, Scale, Sparkles, X } from 'lucide-react';
import Link from '@/components/ui/Link';
import { Modal } from '@/components/ui/antd';
import { formatPrice } from '@/lib/format';
import { conditionLabel } from '@/features/listing/config/listingFormConfig';
import type { ListingCardItem } from './ListingCard';

const IGNORED_SPEC_KEYS = new Set(['videoUrl', 'video_url', 'videoPublicId']);

const SPEC_KEY_LABELS: Record<string, string> = {
  brand: 'Thương hiệu',
  socket: 'Socket',
  cores: 'Số nhân',
  threads: 'Số luồng',
  tdp: 'TDP (W)',
  integrated_gpu: 'Đồ họa tích hợp (iGPU)',
  ram_type: 'Chuẩn RAM',
  type: 'Loại',
  capacity: 'Dung lượng',
  speed: 'Tốc độ / Bus',
  vram: 'VRAM',
  length_mm: 'Chiều dài (mm)',
  wattage: 'Công suất (W)',
  efficiency: 'Chuẩn hiệu suất',
  modular: 'Modular',
  form_factor: 'Chuẩn kích thước',
  max_gpu_length: 'Hỗ trợ VGA tối đa (mm)',
  max_cpu_cooler_height: 'Hỗ trợ tản khí tối đa (mm)',
  height_mm: 'Chiều cao (mm)',
  socket_support: 'Hỗ trợ Socket',
  tdp_support: 'TDP hỗ trợ (W)',
  cpu: 'CPU',
  gpu: 'Card đồ họa',
  ram: 'RAM',
  storage: 'Ổ cứng',
  screen_size: 'Kích thước màn hình',
  refresh_rate: 'Tần số quét',
  resolution: 'Độ phân giải',
  panel_type: 'Tấm nền',
  interface: 'Giao tiếp',
  switch_type: 'Switch',
  connection: 'Kết nối',
};

function formatSpecKey(key: string): string {
  if (SPEC_KEY_LABELS[key]) return SPEC_KEY_LABELS[key];
  return key.replace(/_/g, ' ').replace(/\b\w/g, (ch) => ch.toUpperCase());
}

function formatSpecValue(value: unknown): string {
  if (value === null || value === undefined || value === '') return '—';
  if (typeof value === 'boolean') return value ? 'Có' : 'Không';
  if (Array.isArray(value)) return value.join(', ') || '—';
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}

interface ListingCompareBarProps {
  items: ListingCardItem[];
  categoryLabel?: string;
  onRemove: (id: string) => void;
  onClear: () => void;
}

export default function ListingCompareBar({ items, categoryLabel, onRemove, onClear }: ListingCompareBarProps) {
  const [modalOpen, setModalOpen] = useState(false);

  const lowestPrice = useMemo(() => {
    if (items.length < 2) return null;
    return Math.min(...items.map((item) => item.price));
  }, [items]);

  const specRows = useMemo(() => {
    const keys = new Set<string>();
    for (const item of items) {
      if (!item.specifications) continue;
      for (const key of Object.keys(item.specifications)) {
        if (!IGNORED_SPEC_KEYS.has(key)) keys.add(key);
      }
    }
    return Array.from(keys).map((key) => {
      const values = items.map((item) => formatSpecValue(item.specifications?.[key]));
      const allSame = values.every((v) => v === values[0]);
      return { key, label: formatSpecKey(key), values, differs: !allSame };
    });
  }, [items]);

  if (items.length === 0) return null;

  const handleAskAiCompare = () => {
    const listText = items
      .map((item, idx) => `${idx + 1}) ${item.title} (${formatPrice(item.price)})`)
      .join('; ');
    setModalOpen(false);
    window.dispatchEvent(
      new CustomEvent('techmarket:open-ai-assistant', {
        detail: { prompt: `So sánh giúp mình các sản phẩm này và tư vấn nên chọn món nào: ${listText}` },
      }),
    );
  };

  return (
    <>
      <div className="fixed bottom-4 left-1/2 z-40 w-[calc(100vw-2rem)] max-w-2xl -translate-x-1/2 rounded-2xl border border-slate-200 bg-white/95 p-3 shadow-xl backdrop-blur">
        {categoryLabel && (
          <p className="mb-2 text-[11px] font-medium text-slate-500">
            Đang chọn so sánh cùng danh mục: <span className="font-semibold text-slate-800">{categoryLabel}</span>
          </p>
        )}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 flex-1 items-center gap-2 overflow-x-auto">
            {items.map((item) => (
              <div
                key={item.id}
                className="flex shrink-0 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 py-1 pl-1.5 pr-2"
              >
                <div className="h-8 w-8 overflow-hidden rounded-lg bg-white">
                  {item.primaryImageUrl ? (
                    <img src={item.primaryImageUrl} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-slate-300">
                      <ImageIcon className="h-4 w-4" />
                    </div>
                  )}
                </div>
                <span className="max-w-[110px] truncate text-xs font-medium text-slate-800">{item.title}</span>
                <button
                  type="button"
                  onClick={() => onRemove(item.id)}
                  aria-label={`Bỏ ${item.title} khỏi danh sách so sánh`}
                  className="rounded-full p-0.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>

          <div className="flex shrink-0 items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClear}
              className="rounded-xl px-2.5 py-2 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-800"
            >
              Xóa hết
            </button>
            <button
              type="button"
              disabled={items.length < 2}
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:opacity-50"
            >
              <Scale className="h-3.5 w-3.5" aria-hidden="true" />
              So sánh ({items.length}/3)
            </button>
          </div>
        </div>
      </div>

      {modalOpen && (
        <Modal
          open
          centered
          width={880}
          onCancel={() => setModalOpen(false)}
          title={
            <div className="flex items-center gap-2 text-base font-bold text-slate-900">
              <Scale className="h-5 w-5 text-slate-700" aria-hidden="true" />
              So sánh sản phẩm ({items.length})
            </div>
          }
          footer={
            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={handleAskAiCompare}
                className="inline-flex items-center gap-1.5 rounded-xl border border-ai-border bg-ai-button px-4 py-2 text-xs font-semibold text-ai-accent transition hover:bg-ai-button-hover"
              >
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                Nhờ AI Mortal tư vấn chọn giúp
              </button>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
              >
                Đóng
              </button>
            </div>
          }
          styles={{ body: { maxHeight: '72vh', overflowY: 'auto' } }}
        >
          <div className="overflow-x-auto pt-2">
            <table className="w-full min-w-[600px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 align-top">
                  <th className="w-40 py-3 pr-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Tiêu chí
                  </th>
                  {items.map((item) => (
                    <th key={item.id} className="w-1/3 px-3 pb-4 pt-1 font-normal">
                      <div className="space-y-2">
                        <div className="relative h-28 w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                          {item.primaryImageUrl ? (
                            <img src={item.primaryImageUrl} alt={item.title} className="h-full w-full object-cover" />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-slate-300">
                              <ImageIcon className="h-7 w-7" />
                            </div>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              onRemove(item.id);
                              if (items.length <= 2) setModalOpen(false);
                            }}
                            aria-label="Xóa khỏi bảng so sánh"
                            className="absolute right-2 top-2 rounded-full bg-white/90 p-1 text-slate-600 shadow-xs hover:bg-white hover:text-slate-900"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        <Link
                          href={`/listings/${item.id}`}
                          className="line-clamp-2 text-sm font-semibold text-slate-900 hover:underline"
                        >
                          {item.title}
                        </Link>
                        <Link
                          href={`/listings/${item.id}`}
                          className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900"
                        >
                          Xem chi tiết
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                <tr>
                  <td className="py-2.5 pr-3 font-semibold text-slate-600">Giá bán</td>
                  {items.map((item) => {
                    const isCheapest = lowestPrice !== null && item.price === lowestPrice;
                    return (
                      <td key={item.id} className="px-3 py-2.5">
                        <span className={`text-sm font-bold ${isCheapest ? 'text-emerald-700' : 'text-slate-900'}`}>
                          {formatPrice(item.price)}
                        </span>
                        {isCheapest && (
                          <span className="ml-1.5 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                            Giá tốt nhất
                          </span>
                        )}
                      </td>
                    );
                  })}
                </tr>
                <tr>
                  <td className="py-2.5 pr-3 font-semibold text-slate-600">Tình trạng</td>
                  {items.map((item) => (
                    <td key={item.id} className="px-3 py-2.5 text-slate-700">
                      {conditionLabel(item.itemCondition) ?? '—'}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-2.5 pr-3 font-semibold text-slate-600">Danh mục</td>
                  {items.map((item) => (
                    <td key={item.id} className="px-3 py-2.5 text-slate-700">
                      {item.categoryName || '—'}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-2.5 pr-3 font-semibold text-slate-600">Người bán</td>
                  {items.map((item) => (
                    <td key={item.id} className="px-3 py-2.5 text-slate-700">
                      {item.sellerName || '—'} ({item.listingScope === 'SHOP' ? 'Cửa hàng' : 'Cá nhân'})
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-2.5 pr-3 font-semibold text-slate-600">Khu vực</td>
                  {items.map((item) => (
                    <td key={item.id} className="px-3 py-2.5 text-slate-700">
                      {item.city || '—'}
                    </td>
                  ))}
                </tr>

                {specRows.map((row) => (
                  <tr key={row.key} className={row.differs ? 'bg-amber-50/40' : ''}>
                    <td className="py-2.5 pr-3 font-semibold text-slate-600">{row.label}</td>
                    {row.values.map((val, idx) => (
                      <td key={`${row.key}-${items[idx].id}`} className="px-3 py-2.5 text-slate-800">
                        {val}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Modal>
      )}
    </>
  );
}
