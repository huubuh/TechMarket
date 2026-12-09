import * as NavigationMenuPrimitive from "@radix-ui/react-navigation-menu";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ChevronDown, Grid2X2, RotateCcw } from "lucide-react";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { useLocation } from "react-router-dom";

import Link from "@/components/ui/Link";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import type { CategoryOption } from "@/features/listing/types";
import CategoryIcon from "@/features/listing/components/CategoryIcon";

interface CategoryMegaMenuProps {
  categories: CategoryOption[];
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  variant: "desktop" | "mobile";
  closeSignal?: string;
}

interface CategoryMenuContentProps {
  category: CategoryOption;
  activeSlug: string;
  onNavigate: () => void;
}

function categoryContainsSlug(category: CategoryOption, slug: string): boolean {
  if (!slug) return false;
  if (category.slug === slug) return true;
  return (
    category.children?.some((child) => categoryContainsSlug(child, slug)) ??
    false
  );
}

function categoryLink(category: CategoryOption) {
  return `/listings?categorySlug=${encodeURIComponent(category.slug)}`;
}

function CategoryBranch({
  category,
  depth,
  activeSlug,
  onNavigate,
}: {
  category: CategoryOption;
  depth: number;
  activeSlug: string;
  onNavigate: () => void;
}) {
  const children = category.children ?? [];
  const active = categoryContainsSlug(category, activeSlug);

  return (
    <div className={depth > 0 ? "pl-4" : ""}>
      <Link
        href={categoryLink(category)}
        onClick={onNavigate}
        className={`inline-block py-2 text-sm leading-6 outline-none underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:ring-cyan-600/30 ${
          depth === 0 || active
            ? "font-semibold text-slate-900"
            : "text-slate-600"
        }`}
      >
        {category.name}
      </Link>
      {children.length > 0 && (
        <div className="mt-1">
          {children.map((child) => (
            <CategoryBranch
              key={child.id}
              category={child}
              depth={depth + 1}
              activeSlug={activeSlug}
              onNavigate={onNavigate}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function CategoryMenuContent({
  category,
  activeSlug,
  onNavigate,
}: CategoryMenuContentProps) {
  const gridRef = useRef<HTMLDivElement>(null);
  const [gridMaxHeight, setGridMaxHeight] = useState<number>();

  useLayoutEffect(() => {
    const grid = gridRef.current;
    if (!grid) return;
    const measureRows = () => {
      const rows = [...new Set(Array.from(grid.children, (card) => (card as HTMLElement).offsetTop))];
      const gap = parseFloat(getComputedStyle(grid).rowGap) || 0;
      // Đầu hàng thứ ba trừ gap là cuối hàng thứ hai; ít hàng hơn thì lấy toàn grid.
      const height = rows[2] !== undefined ? rows[2] - rows[0] - gap : grid.scrollHeight;
      setGridMaxHeight(Math.ceil(height));
    };

    const observer = new ResizeObserver(measureRows);
    observer.observe(grid);
    measureRows();
    return () => observer.disconnect();
  }, [category.children]);

  return (
    <div className="marketplace-container py-7">
      <div className="flex items-center justify-between gap-6 mb-6">
        <h2
          id="header-category-title"
          className="text-base font-semibold text-slate-900"
        >
          {category.name}
        </h2>
        <Link
          href={categoryLink(category)}
          onClick={onNavigate}
          className="text-sm font-medium underline outline-none shrink-0 text-slate-900 underline-offset-4 focus-visible:ring-2 focus-visible:ring-cyan-600/30"
        >
          Xem tất cả
        </Link>
      </div>

      {/* Chỉ grid cuộn; tiêu đề và Xem tất cả luôn nằm ngoài vùng scroll. */}
      <div className="overflow-y-auto overscroll-contain" style={{ maxHeight: gridMaxHeight }}>
        <div ref={gridRef} className="relative grid grid-cols-4 gap-x-6 gap-y-8 xl:grid-cols-5">
          {(category.children ?? []).map((child) => (
            <div key={child.id} className="min-w-0">
              <Link
                href={categoryLink(child)}
                onClick={onNavigate}
                aria-current={child.slug === activeSlug ? "page" : undefined}
                className="group block rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-cyan-600/30"
              >
                <div className="flex aspect-[4/3] items-center justify-center overflow-hidden rounded-xl bg-slate-100 transition-colors group-hover:bg-slate-200/70">
                  {/* API hiện trả ảnh qua iconUrl; ưu tiên imageUrl nếu có, thiếu ảnh mới dùng icon. */}
                  <CategoryIcon
                    iconUrl={child.imageUrl?.trim() || child.iconUrl}
                    fallbackIcon={Grid2X2}
                    className="h-full w-full object-contain p-4 mix-blend-multiply"
                    fallbackClassName="h-12 w-12 text-slate-400"
                  />
                </div>
                <span className={`mt-3 block break-words text-sm font-semibold leading-6 text-slate-900 underline-offset-4 group-hover:underline ${
                  categoryContainsSlug(child, activeSlug) ? "underline" : ""
                }`}>
                  {child.name}
                </span>
              </Link>
              {/* Giữ các nhánh sâu hơn có thể điều hướng bên dưới card của nhóm cha. */}
              {Boolean(child.children?.length) && (
                <div className="mt-2">
                  {child.children?.map((descendant) => (
                    <CategoryBranch
                      key={descendant.id}
                      category={descendant}
                      depth={1}
                      activeSlug={activeSlug}
                      onNavigate={onNavigate}
                    />
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function DesktopCategoryMenu({
  categories,
  isLoading,
  isError,
  onRetry,
  closeSignal,
}: Omit<CategoryMegaMenuProps, "variant">) {
  const location = useLocation();
  const menuRef = useRef<HTMLDivElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const openValueRef = useRef("");
  const [openValue, setOpenValue] = useState("");
  const [scrollState, setScrollState] = useState({
    previous: false,
    next: false,
  });
  const shouldReduceMotion = useReducedMotion();
  const currentParams = new URLSearchParams(location.search);
  const activeSlug =
    currentParams.get("categorySlug") ?? currentParams.get("category") ?? "";
  const openCategory =
    !isLoading && !isError
      ? categories.find((category) => category.slug === openValue)
      : undefined;

  const cancelClose = useCallback(() => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const setMenuValue = useCallback((value: string) => {
    openValueRef.current = value;
    setOpenValue(value);
  }, []);

  const closeMenu = useCallback(() => {
    cancelClose();
    if (openValueRef.current) setMenuValue("");
  }, [cancelClose, setMenuValue]);

  const scheduleClose = useCallback(() => {
    cancelClose();
    closeTimerRef.current = setTimeout(() => {
      closeTimerRef.current = null;
      closeMenu();
    }, 100);
  }, [cancelClose, closeMenu]);

  const openMenu = (category: CategoryOption) => {
    cancelClose();
    if (category.children?.length) {
      setMenuValue(category.slug);
    } else {
      closeMenu();
    }
  };

  const handlePanelEnter = useCallback(() => {
    cancelClose();
  }, [cancelClose]);

  const updateScrollState = useCallback(() => {
    const rail = railRef.current;
    if (!rail) return;
    const previous = rail.scrollLeft > 1;
    const next = rail.scrollLeft + rail.clientWidth < rail.scrollWidth - 1;
    setScrollState((current) =>
      current.previous === previous && current.next === next
        ? current
        : { previous, next },
    );
  }, []);

  useLayoutEffect(() => {
    const rail = railRef.current;
    if (!rail) return;
    const observer = new ResizeObserver(updateScrollState);
    observer.observe(rail);
    if (rail.firstElementChild) observer.observe(rail.firstElementChild);
    updateScrollState();
    return () => observer.disconnect();
  }, [categories, isLoading, isError, updateScrollState]);

  useEffect(() => {
    const handlePointerDown = (event: PointerEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) closeMenu();
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      const focusWasInPanel = panelRef.current?.contains(
        document.activeElement,
      );
      if (focusWasInPanel) {
        const controls = menuRef.current?.querySelectorAll<HTMLElement>(
          "[data-category-link]",
        );
        Array.from(controls ?? [])
          .find((control) => control.dataset.categoryLink === openValue)
          ?.focus();
      }
      closeMenu();
    };
    const desktop = window.matchMedia("(min-width: 1024px)");
    const handleBreakpointChange = () => {
      if (!desktop.matches) closeMenu();
    };
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    desktop.addEventListener("change", handleBreakpointChange);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
      desktop.removeEventListener("change", handleBreakpointChange);
      cancelClose();
    };
  }, [closeMenu, cancelClose, openValue]);

  useEffect(() => {
    closeMenu();
  }, [location.pathname, location.search, closeMenu]);

  useEffect(() => {
    closeMenu();
  }, [closeSignal, closeMenu]);

  return (
    <div
      ref={menuRef}
      className="flex-1 min-w-0"
      onPointerLeave={scheduleClose}
      onPointerEnter={cancelClose}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null))
          scheduleClose();
      }}
    >
      {isLoading ? (
        <div
          className="flex items-center h-10 gap-6 overflow-hidden"
          aria-label="Đang tải danh mục"
        >
          {[1, 2, 3, 4].map((item) => (
            <span
              key={item}
              className="w-24 h-4 shrink-0 animate-pulse bg-slate-100"
            />
          ))}
        </div>
      ) : isError ? (
        <div className="flex items-center h-10 gap-3 text-xs text-status-danger">
          <span>Không thể tải danh mục.</span>
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-1 font-semibold underline underline-offset-4"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Thử lại
          </button>
        </div>
      ) : (
        <NavigationMenuPrimitive.Root
          aria-label="Danh mục sản phẩm"
          className="flex items-center h-10 min-w-0"
        >
          <div className="relative flex-1 min-w-0">
            <div
              ref={railRef}
              onScroll={updateScrollState}
              className="min-w-0 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
              <NavigationMenuPrimitive.List className="flex items-center gap-6 w-max">
                {categories.map((category) => {
                  const active = categoryContainsSlug(category, activeSlug);
                  const open = openCategory?.slug === category.slug;
                  return (
                    <NavigationMenuPrimitive.Item
                      key={category.id}
                      className="shrink-0"
                    >
                      <NavigationMenuPrimitive.Link asChild active={active}>
                        <Link
                          href={categoryLink(category)}
                          data-category-link={category.slug}
                          aria-expanded={
                            category.children?.length ? open : undefined
                          }
                          aria-controls={
                            open ? "header-category-panel" : undefined
                          }
                          onPointerEnter={() => openMenu(category)}
                          onFocus={(event) => {
                            event.currentTarget.scrollIntoView({
                              block: "nearest",
                              inline: "nearest",
                            });
                            openMenu(category);
                          }}
                          onKeyDown={(event) => {
                            if (
                              event.key === "ArrowDown" &&
                              category.children?.length
                            ) {
                              event.preventDefault();
                              openMenu(category);
                              requestAnimationFrame(() =>
                                panelRef.current
                                  ?.querySelector<HTMLAnchorElement>("a")
                                  ?.focus(),
                              );
                            }
                          }}
                          onClick={closeMenu}
                          className={`inline-flex h-10 items-center border-b-2 whitespace-nowrap text-sm font-semibold text-slate-900 outline-none transition-colors hover:border-slate-900 focus-visible:ring-2 focus-visible:ring-cyan-600/30 ${
                            open || active
                              ? "border-slate-900"
                              : "border-transparent"
                          }`}
                        >
                          {category.name}
                        </Link>
                      </NavigationMenuPrimitive.Link>
                    </NavigationMenuPrimitive.Item>
                  );
                })}
              </NavigationMenuPrimitive.List>
            </div>
            {scrollState.previous && (
              <span
                aria-hidden="true"
                className="absolute inset-y-0 left-0 z-10 w-12 pointer-events-none bg-gradient-to-r from-white via-white/80 to-transparent"
              />
            )}
            {scrollState.next && (
              <span
                aria-hidden="true"
                className="absolute inset-y-0 right-0 z-10 w-12 pointer-events-none bg-gradient-to-l from-white via-white/80 to-transparent"
              />
            )}
          </div>
        </NavigationMenuPrimitive.Root>
      )}

      {/*
       * Mỗi category có một key riêng để Framer Motion nhận biết lúc chuyển
       * category là panel cũ cần đóng và panel mới cần mở, thay vì chỉ thay
       * dữ liệu bên trong cùng một panel.
       * mode="wait" giữ panel mới chờ panel cũ đóng xong, giúp hai nội dung
       * không chồng lên nhau và không tạo cảm giác flicker khi rê chuột.
       */}
      <AnimatePresence initial={false} mode="wait">
        {openCategory && (
          <motion.div
            key={openCategory.slug}
            ref={panelRef}
            id="header-category-panel"
            role="region"
            aria-labelledby="header-category-title"
            onPointerEnter={handlePanelEnter}
            onPointerLeave={scheduleClose}
            className="absolute z-40 w-screen bg-white border-t shadow-lg category-mega-menu-panel top-full max-w-none border-slate-200"
            style={{
              left: "calc(50% - 50vw)",
              transformOrigin: "top center",
            }}
            initial={{
              clipPath: "inset(0 0 100% 0)",
              opacity: shouldReduceMotion ? 1 : 0.96,
            }}
            animate={{ clipPath: "inset(0 0 0% 0)", opacity: 1 }}
            exit={{
              clipPath: "inset(0 0 100% 0)",
              opacity: shouldReduceMotion ? 0 : 0.96,
              transition: {
                duration: shouldReduceMotion ? 0 : 0.15,
                ease: [0.4, 0, 1, 1],
              },
            }}
            transition={{
              duration: shouldReduceMotion ? 0 : 0.28,
              ease: [0.22, 1, 0.36, 1],
            }}
          >
            <CategoryMenuContent
              category={openCategory}
              activeSlug={activeSlug}
              onNavigate={closeMenu}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function MobileCategoryRow({
  category,
  depth,
  activeSlug,
  expanded,
  onToggle,
  onNavigate,
}: {
  category: CategoryOption;
  depth: number;
  activeSlug: string;
  expanded: Set<number>;
  onToggle: (id: number) => void;
  onNavigate: () => void;
}) {
  const children = category.children ?? [];
  const active = categoryContainsSlug(category, activeSlug);
  const isExpanded = expanded.has(category.id);

  return (
    <div>
      <div
        className={`flex items-center gap-1 rounded-lg ${active ? "bg-cyan-50" : ""}`}
        style={{ paddingLeft: `${depth * 0.75}rem` }}
      >
        <Link
          href={categoryLink(category)}
          onClick={onNavigate}
          className={`min-w-0 flex-1 rounded-lg px-3 py-2.5 text-sm font-semibold hover:bg-slate-50 hover:text-cyan-700 ${
            active ? "text-cyan-800" : "text-slate-700"
          }`}
        >
          {category.name}
        </Link>
        {children.length > 0 && (
          <button
            type="button"
            aria-label={`${isExpanded ? "Thu gọn" : "Mở"} danh mục con ${category.name}`}
            aria-expanded={isExpanded}
            onClick={() => onToggle(category.id)}
            className="p-2 mr-1 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-cyan-700"
          >
            <ChevronDown
              className={`h-4 w-4 transition-transform ${isExpanded ? "rotate-180" : ""}`}
            />
          </button>
        )}
      </div>
      {children.length > 0 && isExpanded && (
        <div className="mt-0.5 space-y-0.5">
          {children.map((child) => (
            <MobileCategoryRow
              key={child.id}
              category={child}
              depth={depth + 1}
              activeSlug={activeSlug}
              expanded={expanded}
              onToggle={onToggle}
              onNavigate={onNavigate}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function MobileCategoryMenu({
  categories,
  isLoading,
  isError,
  onRetry,
}: Omit<CategoryMegaMenuProps, "variant">) {
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState<Set<number>>(new Set());
  const currentParams = new URLSearchParams(location.search);
  const activeSlug =
    currentParams.get("categorySlug") ?? currentParams.get("category") ?? "";

  const toggleCategory = (id: number) => {
    setExpanded((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <div className="lg:hidden">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-left text-sm font-semibold text-slate-800 hover:bg-slate-100"
          >
            <span className="inline-flex items-center gap-2">
              <Grid2X2 className="w-4 h-4 text-cyan-700" />
              Danh mục
            </span>
            <ChevronDown
              className={`h-4 w-4 text-slate-500 transition-transform ${open ? "rotate-180" : ""}`}
            />
          </button>
        </PopoverTrigger>
        <PopoverContent
          align="start"
          sideOffset={8}
          className="max-h-[min(60vh,28rem)] w-[calc(100vw-2rem)] max-w-md overflow-y-auto p-1.5"
        >
          {isLoading ? (
            <div className="p-2 space-y-2">
              {[1, 2, 3, 4].map((item) => (
                <div
                  key={item}
                  className="h-10 rounded-lg animate-pulse bg-slate-100"
                />
              ))}
            </div>
          ) : isError ? (
            <div className="flex items-center justify-between gap-2 p-3 text-xs text-status-danger">
              <span>Không thể tải danh mục.</span>
              <button
                type="button"
                onClick={onRetry}
                className="font-semibold underline"
              >
                Thử lại
              </button>
            </div>
          ) : categories.length === 0 ? (
            <p className="p-3 text-sm text-slate-500">Chưa có danh mục.</p>
          ) : (
            categories.map((category) => (
              <MobileCategoryRow
                key={category.id}
                category={category}
                depth={0}
                activeSlug={activeSlug}
                expanded={expanded}
                onToggle={toggleCategory}
                onNavigate={() => setOpen(false)}
              />
            ))
          )}
        </PopoverContent>
      </Popover>
    </div>
  );
}

export default function CategoryMegaMenu({
  categories,
  isLoading,
  isError,
  onRetry,
  variant,
  closeSignal,
}: CategoryMegaMenuProps) {
  return variant === "desktop" ? (
    <DesktopCategoryMenu
      categories={categories}
      isLoading={isLoading}
      isError={isError}
      onRetry={onRetry}
      closeSignal={closeSignal}
    />
  ) : (
    <MobileCategoryMenu
      categories={categories}
      isLoading={isLoading}
      isError={isError}
      onRetry={onRetry}
    />
  );
}
