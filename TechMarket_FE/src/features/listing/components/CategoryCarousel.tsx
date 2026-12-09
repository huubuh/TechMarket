import {
  type PointerEvent,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Box,
  Cpu,
  Disc3,
  HardDrive,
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
import {
  flattenCategories,
  type CategoryOption,
} from "@/features/listing/types";

// Icons and colors are presentation concerns; category names/slugs come from
// the API so newly-added categories do not require a frontend release.
const CATEGORY_PRESENTATION: Record<
  string,
  { icon: LucideIcon; tone: string }
> = {
  cpu: { icon: Cpu, tone: "bg-indigo-50 text-indigo-600" },
  mainboard: { icon: HardDrive, tone: "bg-sky-50 text-sky-600" },
  vga: { icon: Zap, tone: "bg-rose-50 text-rose-600" },
  ram: { icon: MemoryStick, tone: "bg-emerald-50 text-emerald-600" },
  storage: { icon: Disc3, tone: "bg-amber-50 text-amber-600" },
  psu: { icon: Box, tone: "bg-orange-50 text-orange-600" },
  "case-vo-may-tinh": { icon: Monitor, tone: "bg-violet-50 text-violet-600" },
  "tan-nhiet-cpu": { icon: Snowflake, tone: "bg-cyan-50 text-cyan-700" },
  laptop: { icon: Laptop, tone: "bg-blue-50 text-blue-600" },
  "man-hinh": { icon: Monitor, tone: "bg-violet-50 text-violet-600" },
  "ban-phim": { icon: Keyboard, tone: "bg-slate-100 text-slate-600" },
  chuot: { icon: Mouse, tone: "bg-slate-100 text-slate-600" },
  "tai-nghe": { icon: Headphones, tone: "bg-pink-50 text-pink-600" },
  loa: { icon: Speaker, tone: "bg-orange-50 text-orange-600" },
  webcam: { icon: Webcam, tone: "bg-rose-50 text-rose-600" },
  "thiet-bi-mang": { icon: Router, tone: "bg-teal-50 text-teal-600" },
  "pc-nguyen-bo": { icon: PcCase, tone: "bg-indigo-50 text-indigo-600" },
  network: { icon: Network, tone: "bg-teal-50 text-teal-600" },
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
  const categoryDragRef = useRef({
    active: false,
    dragging: false,
    startX: 0,
    startY: 0,
    lastX: 0,
    moved: false,
  });
  const categoryLoopRef = useRef({ groupWidth: 0 });
  const suppressCategoryClickRef = useRef(false);
  const [isCategoryDragging, setIsCategoryDragging] = useState(false);

  const leafCategories = useMemo(
    () => flattenCategories(categories),
    [categories],
  );

  const handleCategoryPointerDown = (
    event: PointerEvent<HTMLDivElement>,
  ) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;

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
      // Let normal page scrolling win when the gesture is primarily vertical.
      if (
        Math.abs(verticalDistance) > 8 &&
        Math.abs(verticalDistance) > Math.abs(distance)
      ) {
        drag.active = false;
        return;
      }
      // A small tolerance keeps a normal click from becoming a drag.
      if (Math.abs(distance) <= 8) return;

      drag.dragging = true;
      drag.moved = true;
      drag.lastX = event.clientX;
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
      // A drag also generates a click on an anchor in some browsers. Ignore
      // that synthetic click so dragging never opens a category accidentally.
      suppressCategoryClickRef.current = true;
      window.setTimeout(() => {
        suppressCategoryClickRef.current = false;
      }, 300);
    }
  };

  const handleCategoryScroll = () => {
    const container = categoryScrollRef.current;
    const groupWidth = categoryLoopRef.current.groupWidth;
    if (!container || groupWidth <= 0) return;

    // The middle copy is the visible starting point. Re-centering by one
    // copy makes the list appear infinite in either direction.
    if (container.scrollLeft < groupWidth) {
      container.scrollLeft += groupWidth;
    } else if (container.scrollLeft >= groupWidth * 2) {
      container.scrollLeft -= groupWidth;
    }
  };

  useLayoutEffect(() => {
    const container = categoryScrollRef.current;
    if (!container || leafCategories.length === 0) return;

    const firstGroup = container.querySelector<HTMLElement>(
      '[data-category-group="0"]',
    );
    const middleGroup = container.querySelector<HTMLElement>(
      '[data-category-group="1"]',
    );
    if (!firstGroup || !middleGroup) return;

    const groupWidth = middleGroup.offsetLeft - firstGroup.offsetLeft;
    if (groupWidth <= 0) return;

    categoryLoopRef.current.groupWidth = groupWidth;
    container.scrollLeft = groupWidth;
  }, [leafCategories.length]);

  const handleCategoryClickCapture = (
    event: React.MouseEvent<HTMLDivElement>,
  ) => {
    if (!suppressCategoryClickRef.current) return;
    event.preventDefault();
    event.stopPropagation();
    suppressCategoryClickRef.current = false;
  };

  return (
    <div
      ref={categoryScrollRef}
      aria-label="Danh mục linh kiện, kéo ngang để xem thêm"
      onPointerDown={handleCategoryPointerDown}
      onPointerMove={handleCategoryPointerMove}
      onPointerUp={finishCategoryDrag}
      onPointerCancel={finishCategoryDrag}
      onClickCapture={handleCategoryClickCapture}
      onScroll={handleCategoryScroll}
      className={`tm-horizontal-scroll overflow-x-auto overscroll-x-contain rounded-2xl border border-slate-200 bg-white shadow-sm touch-pan-y ${isCategoryDragging ? "cursor-grabbing select-none" : "cursor-grab"}`}
    >
      <div className="flex w-max flex-nowrap">
        {leafCategories.length > 0 ? (
          Array.from({ length: 3 }, (_, groupIndex) => (
            <div
              key={groupIndex}
              data-category-group={groupIndex}
              className="flex shrink-0 flex-nowrap gap-1 p-3 sm:gap-2 sm:p-4"
            >
              {leafCategories.map((category) => {
                const presentation =
                  CATEGORY_PRESENTATION[category.slug] ??
                  DEFAULT_CATEGORY_PRESENTATION;
                const Icon = presentation.icon;
                return (
                  <Link
                    key={`${groupIndex}-${category.id}`}
                    href={`/listings?categorySlug=${encodeURIComponent(category.slug)}`}
                    className="flex w-[120px] shrink-0 flex-col items-center gap-2 rounded-xl px-1 py-3 text-center transition hover:bg-slate-50 sm:w-[140px]"
                  >
                    <span
                      className={`flex h-11 w-11 items-center justify-center rounded-xl ${presentation.tone}`}
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="w-full truncate text-[11px] font-medium text-slate-700 sm:text-xs">
                      {category.name}
                    </span>
                  </Link>
                );
              })}
            </div>
          ))
        ) : (
          <p className="w-full py-4 text-center text-xs text-slate-500">
            {error
              ? "Không thể tải danh mục. Vui lòng thử lại sau."
              : loading
                ? "Đang tải danh mục..."
                : "Chưa có danh mục nào."}
          </p>
        )}
      </div>
    </div>
  );
}
