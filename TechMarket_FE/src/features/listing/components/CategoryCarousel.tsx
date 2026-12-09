import {
  type MouseEvent,
  type PointerEvent,
  useCallback,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Box,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Disc3,
  HardDrive,
  Grid2X2,
  Headphones,
  Keyboard,
  Laptop,
  MemoryStick,
  Monitor,
  Mouse,
  Network,
  PcCase,
  Router,
  Snowflake,
  Speaker,
  Zap,
  type LucideIcon,
  Webcam,
} from "lucide-react";
import Link from "@/components/ui/Link";
import CategoryIcon from "@/features/listing/components/CategoryIcon";
import {
  flattenCategories,
  type CategoryOption,
} from "@/features/listing/types";

// Chỉ gán icon dự phòng và màu nền ở frontend; danh mục và ảnh lấy từ API.
const GREEN_TONE = "bg-sage-100 text-sage-900";
const PURPLE_TONE = "bg-lavender-100 text-lavender-900";

const CATEGORY_PRESENTATION: Record<
  string,
  { icon: LucideIcon; tone: string }
> = {
  cpu: {
    icon: Cpu,
    tone: GREEN_TONE,
  },
  mainboard: {
    icon: HardDrive,
    tone: PURPLE_TONE,
  },
  vga: {
    icon: Zap,
    tone: GREEN_TONE,
  },
  ram: {
    icon: MemoryStick,
    tone: PURPLE_TONE,
  },
  storage: {
    icon: Disc3,
    tone: GREEN_TONE,
  },
  psu: {
    icon: Box,
    tone: PURPLE_TONE,
  },
  "case-vo-may-tinh": {
    icon: Monitor,
    tone: GREEN_TONE,
  },
  "tan-nhiet-cpu": { icon: Snowflake, tone: PURPLE_TONE },
  "laptop-gaming": { icon: Laptop, tone: GREEN_TONE },
  "laptop-van-phong": { icon: Laptop, tone: PURPLE_TONE },
  "laptop-sinh-vien": { icon: Laptop, tone: GREEN_TONE },
  "laptop-mong-nhe": { icon: Laptop, tone: PURPLE_TONE },
  "laptop-do-hoa": { icon: Laptop, tone: GREEN_TONE },
  macbook: { icon: Laptop, tone: PURPLE_TONE },
  "man-hinh": { icon: Monitor, tone: PURPLE_TONE },
  "ban-phim": { icon: Keyboard, tone: GREEN_TONE },
  chuot: { icon: Mouse, tone: PURPLE_TONE },
  "tai-nghe": {
    icon: Headphones,
    tone: GREEN_TONE,
  },
  loa: {
    icon: Speaker,
    tone: PURPLE_TONE,
  },
  webcam: {
    icon: Webcam,
    tone: GREEN_TONE,
  },
  "thiet-bi-mang": {
    icon: Router,
    tone: PURPLE_TONE,
  },
  "pc-gaming": { icon: PcCase, tone: GREEN_TONE },
  "pc-van-phong": { icon: PcCase, tone: PURPLE_TONE },
  "pc-do-hoa": { icon: PcCase, tone: GREEN_TONE },
  "mini-pc": { icon: PcCase, tone: PURPLE_TONE },
  "pc-all-in-one": { icon: Monitor, tone: GREEN_TONE },
  network: {
    icon: Network,
    tone: PURPLE_TONE,
  },
};

const DEFAULT_CATEGORY_PRESENTATION = {
  icon: Box,
  tone: "bg-slate-100 text-slate-600",
};

interface CategoryCarouselProps {
  categories: CategoryOption[];
  loading?: boolean;
  error?: boolean;
}

export default function CategoryCarousel({
  categories,
  loading = false,
  error = false,
}: CategoryCarouselProps) {
  const categoryScrollRef = useRef<HTMLDivElement>(null);
  const categoryContentRef = useRef<HTMLDivElement>(null);
  const scrollId = useId();
  const categoryDragRef = useRef({
    active: false,
    dragging: false,
    startX: 0,
    startY: 0,
    lastX: 0,
    moved: false,
  });
  const suppressCategoryClickRef = useRef(false);
  const [isCategoryDragging, setIsCategoryDragging] = useState(false);
  const [scrollState, setScrollState] = useState({ previous: false, next: false });

  const leafCategories = useMemo(
    () => flattenCategories(categories),
    [categories],
  );

  const updateScrollState = useCallback(() => {
    const container = categoryScrollRef.current;
    if (!container) return;

    const maximum = container.scrollWidth - container.clientWidth;
    const previous = maximum > 1 && container.scrollLeft > 1;
    const next = maximum > 1 && container.scrollLeft < maximum - 1;
    setScrollState((current) =>
      current.previous === previous && current.next === next
        ? current
        : { previous, next },
    );
  }, []);

  useLayoutEffect(() => {
    const container = categoryScrollRef.current;
    const content = categoryContentRef.current;
    if (!container || !content) return;

    // Theo dõi cả vùng nhìn thấy và nội dung để nút/fade đúng sau resize hoặc đổi dữ liệu.
    const observer = new ResizeObserver(updateScrollState);
    observer.observe(container);
    observer.observe(content);
    updateScrollState();
    return () => observer.disconnect();
  }, [leafCategories, loading, updateScrollState]);

  const scrollCategories = (direction: number) => {
    const container = categoryScrollRef.current;
    if (!container) return;
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    container.scrollBy({
      left: direction * container.clientWidth,
      behavior: reduceMotion ? "auto" : "smooth",
    });
  };

  const handleCategoryPointerDown = (
    event: PointerEvent<HTMLDivElement>,
  ) => {
    suppressCategoryClickRef.current = false;
    // Thiết bị cảm ứng dùng cuộn tự nhiên, giữ cả swipe ngang và cuộn dọc trang.
    if (event.pointerType !== "mouse" || event.button !== 0) return;

    const container = categoryScrollRef.current;
    if (!container) return;

    categoryDragRef.current = {
      active: true,
      dragging: false,
      startX: event.clientX,
      startY: event.clientY,
      lastX: event.clientX,
      moved: false,
    };
  };

  const handleCategoryPointerMove = (
    event: PointerEvent<HTMLDivElement>,
  ) => {
    const drag = categoryDragRef.current;
    const container = categoryScrollRef.current;
    if (!drag.active || !container) return;

    const distance = event.clientX - drag.startX;
    const verticalDistance = event.clientY - drag.startY;

    if (!drag.dragging) {
      // Không bắt đầu kéo ngang khi thao tác chủ yếu theo chiều dọc.
      if (
        Math.abs(verticalDistance) > 8 &&
        Math.abs(verticalDistance) > Math.abs(distance)
      ) {
        drag.active = false;
        return;
      }
      // Ngưỡng nhỏ giúp phân biệt click thông thường với thao tác kéo.
      if (Math.abs(distance) <= 8) return;

      drag.dragging = true;
      drag.moved = true;
      setIsCategoryDragging(true);
      container.setPointerCapture(event.pointerId);
    }

    event.preventDefault();
    container.scrollLeft -= event.clientX - drag.lastX;
    drag.lastX = event.clientX;
  };

  const finishCategoryDrag = (event: PointerEvent<HTMLDivElement>) => {
    const drag = categoryDragRef.current;
    const container = categoryScrollRef.current;
    if (!drag.active) return;

    categoryDragRef.current.active = false;
    setIsCategoryDragging(false);
    if (container?.hasPointerCapture(event.pointerId)) {
      container.releasePointerCapture(event.pointerId);
    }

    if (drag.moved) {
      // Chặn click phát sinh sau kéo; lần nhấn tiếp theo hoặc bàn phím vẫn điều hướng.
      suppressCategoryClickRef.current = true;
    }
  };

  const handleCategoryClickCapture = (
    event: MouseEvent<HTMLDivElement>,
  ) => {
    if (!suppressCategoryClickRef.current || event.detail === 0) return;
    event.preventDefault();
    event.stopPropagation();
    suppressCategoryClickRef.current = false;
  };

  return (
    <div>
      <div className="mb-5 flex items-center justify-between gap-4">
        <h2 id="category-title" className="text-xl font-semibold text-slate-900">
          Khám phá linh kiện
        </h2>
        <div className="flex shrink-0 items-center gap-2">
          {[-1, 1].map((direction) => {
            const canScroll = direction < 0
              ? scrollState.previous
              : scrollState.next;
            const Arrow = direction < 0 ? ChevronLeft : ChevronRight;
            return (
              <button
                key={direction}
                type="button"
                aria-label={direction < 0
                  ? "Cuộn danh mục sang trái"
                  : "Cuộn danh mục sang phải"}
                aria-controls={scrollId}
                disabled={!canScroll}
                onClick={() => scrollCategories(direction)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 transition-colors enabled:hover:border-slate-300 enabled:hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-600/30"
              >
                <Arrow className="h-4 w-4" aria-hidden="true" />
              </button>
            );
          })}
        </div>
      </div>

      <div className="relative">
        <div
          id={scrollId}
          ref={categoryScrollRef}
          role="group"
          aria-label="Danh mục linh kiện, kéo ngang để xem thêm"
          aria-busy={loading}
          onPointerDown={handleCategoryPointerDown}
          onPointerMove={handleCategoryPointerMove}
          onPointerUp={finishCategoryDrag}
          onPointerCancel={finishCategoryDrag}
          onLostPointerCapture={finishCategoryDrag}
          onPointerLeave={() => {
            if (!categoryDragRef.current.dragging) {
              categoryDragRef.current.active = false;
            }
          }}
          onDragStart={(event) => event.preventDefault()}
          onClickCapture={handleCategoryClickCapture}
          onScroll={updateScrollState}
          className={`tm-horizontal-scroll overflow-x-auto overscroll-x-contain touch-auto ${isCategoryDragging ? "cursor-grabbing select-none" : "cursor-grab"}`}
        >
          <div
            ref={categoryContentRef}
            className="flex w-max items-start gap-4 py-1 lg:gap-6"
          >
            <Link
              href="/listings"
              title="Tất cả linh kiện"
              className="group flex w-[132px] shrink-0 flex-col items-center gap-3 rounded-[12px] text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-cyan-600/30 lg:w-[140px]"
            >
              <span className="flex h-[120px] w-full items-center justify-center rounded-[12px] bg-lavender-200 text-lavender-900 transition-transform duration-[180ms] ease-out group-hover:-translate-y-0.5 motion-reduce:transform-none motion-reduce:transition-none lg:h-[128px]">
                <Grid2X2 className="h-9 w-9" aria-hidden="true" />
              </span>
              <span className="line-clamp-2 min-h-10 w-full text-sm font-semibold leading-5 text-slate-700">
                Tất cả linh kiện
              </span>
            </Link>

            {loading && leafCategories.length === 0 ? (
              Array.from({ length: 6 }, (_, index) => (
                <div
                  key={index}
                  aria-hidden="true"
                  className="flex w-[132px] shrink-0 animate-pulse flex-col items-center gap-3 motion-reduce:animate-none lg:w-[140px]"
                >
                  <span className="h-[120px] w-full rounded-[12px] bg-slate-200 lg:h-[128px]" />
                  <span className="min-h-10 w-3/4 rounded-md bg-slate-200" />
                </div>
              ))
            ) : (
              leafCategories.map((category) => {
                const presentation = CATEGORY_PRESENTATION[category.slug]
                  ?? DEFAULT_CATEGORY_PRESENTATION;
                return (
                  <Link
                    key={category.id}
                    href={`/listings?categorySlug=${encodeURIComponent(category.slug)}`}
                    title={category.name}
                    className="group flex w-[132px] shrink-0 flex-col items-center gap-3 rounded-[12px] text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-cyan-600/30 lg:w-[140px]"
                  >
                    <span
                      className={`flex h-[120px] w-full items-center justify-center rounded-[12px] transition-transform duration-[180ms] ease-out group-hover:-translate-y-0.5 motion-reduce:transform-none motion-reduce:transition-none lg:h-[128px] ${presentation.tone}`}
                    >
                      <CategoryIcon
                        iconUrl={category.imageUrl?.trim() || category.iconUrl}
                        fallbackIcon={presentation.icon}
                        className="pointer-events-none h-[96px] w-[96px] select-none object-contain lg:h-[104px] lg:w-[104px]"
                        fallbackClassName="pointer-events-none h-9 w-9"
                      />
                    </span>
                    <span className="line-clamp-2 min-h-10 w-full text-sm font-semibold leading-5 text-slate-700">
                      {category.name}
                    </span>
                  </Link>
                );
              })
            )}
          </div>
        </div>

        {/* Fade chỉ gợi ý phần còn khuất; không bắt sự kiện click/hover trên item. */}
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute inset-y-0 left-0 w-[32px] bg-gradient-to-r from-[var(--tm-page)] to-transparent transition-opacity duration-200 motion-reduce:transition-none ${scrollState.previous ? "opacity-100" : "opacity-0"}`}
        />
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute inset-y-0 right-0 w-[32px] bg-gradient-to-l from-[var(--tm-page)] to-transparent transition-opacity duration-200 motion-reduce:transition-none ${scrollState.next ? "opacity-100" : "opacity-0"}`}
        />
      </div>

      {error ? (
        <p role="status" className="mt-3 text-sm text-slate-500">
          Không thể tải danh mục. Vui lòng thử lại sau.
        </p>
      ) : !loading && leafCategories.length === 0 ? (
        <p className="mt-3 text-sm text-slate-500">
          Chưa có danh mục nào.
        </p>
      ) : null}
    </div>
  );
}
