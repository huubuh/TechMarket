import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface CategoryChipRailProps {
  // Đổi giá trị này khi chip đang chọn thay đổi để cuộn tới chip đó.
  activeKey: string;
  children: ReactNode;
}

// Hàng chip cuộn ngang, có mũi tên khi còn chip bị khuất.
export default function CategoryChipRail({ activeKey, children }: CategoryChipRailProps) {
  const railRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateScrollState = useCallback(() => {
    const rail = railRef.current;
    if (!rail) return;
    setCanScrollLeft(rail.scrollLeft > 0);
    setCanScrollRight(rail.scrollLeft + rail.clientWidth < rail.scrollWidth - 1);
  }, []);

  useEffect(() => {
    updateScrollState();
    const rail = railRef.current;
    if (!rail) return;
    const observer = new ResizeObserver(updateScrollState);
    observer.observe(rail);
    return () => observer.disconnect();
  }, [updateScrollState, children]);

  // Cuộn tới chip đang chọn một lần mỗi khi đổi lựa chọn, kể cả khi danh mục tải xong sau.
  const scrolledKeyRef = useRef<string | null>(null);
  useEffect(() => {
    if (scrolledKeyRef.current === activeKey) return;
    const activeChip = railRef.current?.querySelector('[aria-pressed="true"]');
    if (!activeChip) return;
    activeChip.scrollIntoView({ block: 'nearest', inline: 'center' });
    scrolledKeyRef.current = activeKey;
  }, [activeKey, children]);

  const scrollByPage = (direction: 1 | -1) => {
    const rail = railRef.current;
    rail?.scrollBy({ left: direction * rail.clientWidth * 0.8, behavior: 'smooth' });
  };

  return (
    <div className="relative">
      <div
        ref={railRef}
        onScroll={updateScrollState}
        className="tm-horizontal-scroll flex items-center gap-2 overflow-x-auto"
      >
        {children}
      </div>

      {canScrollLeft && (
        <div className="pointer-events-none absolute inset-y-0 left-0 flex w-16 items-center bg-gradient-to-r from-[var(--tm-page)] via-[var(--tm-page)] to-transparent">
          <Button variant="ghost"
            type="button"
            aria-label="Xem danh mục phía trước"
            onClick={() => scrollByPage(-1)}
            className="pointer-events-auto h-8 w-8 rounded-full border border-slate-200 bg-white p-0 text-slate-700 shadow-sm hover:bg-slate-50"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
        </div>
      )}

      {canScrollRight && (
        <div className="pointer-events-none absolute inset-y-0 right-0 flex w-16 items-center justify-end bg-gradient-to-l from-[var(--tm-page)] via-[var(--tm-page)] to-transparent">
          <Button variant="ghost"
            type="button"
            aria-label="Xem thêm danh mục"
            onClick={() => scrollByPage(1)}
            className="pointer-events-auto h-8 w-8 rounded-full border border-slate-200 bg-white p-0 text-slate-700 shadow-sm hover:bg-slate-50"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      )}
    </div>
  );
}
