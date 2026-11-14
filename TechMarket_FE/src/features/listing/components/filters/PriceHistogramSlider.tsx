import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/antd';
import type { PriceBucket } from '../../types';
import { formatPriceShort } from '../../utils/listingSearchUtils';

interface PriceHistogramSliderProps {
  buckets: PriceBucket[];
  average: number | null;
  minPrice: string;
  maxPrice: string;
  onChange: (minPrice: string, maxPrice: string) => void;
  // Có nút "Xem N sản phẩm" thì chỉ lọc khi bấm nút, không thì lọc ngay khi thả thanh kéo.
  withApplyButton?: boolean;
}

// Vị trí trên thanh kéo ứng với giá đang lọc, kéo hết hai đầu là không giới hạn.
function toRange(edges: number[], minPrice: string, maxPrice: string): [number, number] {
  const last = edges.length - 1;
  const low = minPrice ? Math.max(0, edges.findLastIndex((edge) => edge <= Number(minPrice))) : 0;
  const highIndex = maxPrice ? edges.findIndex((edge) => edge >= Number(maxPrice)) : last;
  return [low, highIndex < 0 ? last : Math.max(highIndex, low)];
}

// Biểu đồ phân bố giá kèm thanh kéo chọn khoảng giá.
export default function PriceHistogramSlider({
  buckets,
  average,
  minPrice,
  maxPrice,
  onChange,
  withApplyButton = false,
}: PriceHistogramSliderProps) {
  const edges = useMemo(
    () => (buckets.length ? [Number(buckets[0].from), ...buckets.map((bucket) => Number(bucket.to))] : []),
    [buckets],
  );
  const appliedRange = useMemo(() => toRange(edges, minPrice, maxPrice), [edges, minPrice, maxPrice]);
  // Khoảng đang kéo, chưa áp dụng.
  const [dragRange, setDragRange] = useState<[number, number] | null>(null);
  const [low, high] = dragRange ?? appliedRange;

  if (buckets.length === 0) return null;

  const last = edges.length - 1;
  const tallest = Math.max(...buckets.map((bucket) => bucket.count), 1);
  const countInRange = buckets.slice(low, high).reduce((sum, bucket) => sum + bucket.count, 0);
  const apply = (from: number, to: number) => {
    setDragRange(null);
    onChange(from === 0 ? '' : String(edges[from]), to === last ? '' : String(edges[to]));
  };

  return (
    <div>
      {average != null && (
        <p className="text-xs text-slate-500">Giá trung bình {formatPriceShort(String(average))}</p>
      )}

      <div className="mt-3 flex h-16 items-end gap-0.5 px-1.5" aria-hidden="true">
        {buckets.map((bucket, index) => (
          <div
            key={index}
            className={`flex-1 transition-colors ${
              index >= low && index < high ? 'bg-lavender-500' : 'bg-slate-200'
            }`}
            style={{ height: `${bucket.count === 0 ? 4 : 12 + (bucket.count / tallest) * 88}%` }}
          />
        ))}
      </div>

      <Slider
        range
        min={0}
        max={last}
        step={1}
        value={[low, high]}
        onChange={(value) => setDragRange(value as [number, number])}
        onChangeComplete={(value) => {
          if (!withApplyButton) apply(...(value as [number, number]));
        }}
        tooltip={{ formatter: (index) => (index == null ? '' : formatPriceShort(String(edges[index]))) }}
        className="tm-slider-lavender !mx-1.5 !mt-1"
      />

      <div className="flex justify-between text-xs font-medium text-slate-600">
        <span>{low === 0 ? 'Thấp nhất' : `Từ ${formatPriceShort(String(edges[low]))}`}</span>
        <span>{high === last ? 'Cao nhất' : `Đến ${formatPriceShort(String(edges[high]))}`}</span>
      </div>

      {withApplyButton && (
        <Button type="button" className="mt-4 w-full" disabled={countInRange === 0} onClick={() => apply(low, high)}>
          {countInRange === 0 ? 'Không có sản phẩm' : `Xem ${countInRange} sản phẩm`}
        </Button>
      )}
    </div>
  );
}
