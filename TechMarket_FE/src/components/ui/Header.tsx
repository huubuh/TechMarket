import { type FormEvent, useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import {
  Globe2,
  LogOut,
  MapPin,
  Menu,
  MessageCircle,
  Plus,
  Search,
  ShieldCheck,
  Store,
  Heart,
  Package,
  FileText,
  TrendingUp,
  User as UserIcon,
  X,
} from "lucide-react";

import { useAuthStore } from "@/features/auth/authStore";
import { useAuthModalStore } from "@/features/auth/authModalStore";
import { useActiveIdentity } from "@/features/identity/useActiveIdentity";
import { useActiveIdentityStore } from "@/features/identity/activeIdentityStore";
import { useShopScopeAction } from "@/features/identity/hooks/useShopScopeAction";
import IdentitySwitchOverlay, {
  type IdentitySwitchTarget,
} from "@/features/identity/components/IdentitySwitchOverlay";
import { shopQueryKeys } from "@/features/shop/queryKeys";
import type { ShopData } from "@/features/shop/types";
import {
  SCOPE_ISSUE_MESSAGES,
  type ScopeIssue,
} from "@/features/identity/scope";
import Link from "@/components/ui/Link";
import { normalizeUserRole } from "@/features/auth/types";
import { useChatRealtime } from "@/features/chat/realtime/ChatRealtimeContext";
import NotificationBell from "@/features/notification/components/NotificationBell";
import CategoryMegaMenu from "@/components/ui/CategoryMegaMenu";
import { useCategoryTree } from "@/features/listing/hooks/useCategoryTree";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const MIN_SWITCH_MS = 700;
const waitFor = (ms: number) =>
  new Promise<void>((resolve) => window.setTimeout(resolve, ms));

const NAV_ITEMS = [
  { label: "Tin đăng", href: "/listings", icon: FileText },
  { label: "Cộng đồng", href: "/community", icon: Globe2 },
  { label: "Gần bạn", href: "/map", icon: MapPin },
];

export default function Header() {
  const location = useLocation();
  const navigate = useNavigate();

  const user = useAuthStore((state) => state.user);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const logout = useAuthStore((state) => state.logout);
  const openAuthModal = useAuthModalStore((state) => state.openAuthModal);
  const { unreadCount } = useChatRealtime();
  const {
    categories,
    isLoading: categoriesLoading,
    isError: categoriesError,
    refetch: refetchCategories,
  } = useCategoryTree();
  const identity = useActiveIdentity();
  const setScope = useActiveIdentityStore((state) => state.setScope);
  const scope = useActiveIdentityStore((state) => state.scope);
  const isShop = scope === "SHOP";
  const { displayName, avatarUrl } = identity;
  const activateShop = useShopScopeAction({
    ensureShop: identity.ensureShop,
    setScope,
  });
  const userRole = normalizeUserRole(user?.role);
  // Chế độ cửa hàng mở trang cửa hàng.
  const publicPageHref = isShop
    ? identity.shop?.id
      ? `/shops/${identity.shop.id}`
      : null
    : user?.id != null
      ? `/users/${user.id}`
      : null;
  const createListingHref = "/listings/create";
  const chatHref = "/chat";

  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [switchError, setSwitchError] = useState<ScopeIssue | null>(null);
  const [switchTarget, setSwitchTarget] = useState<IdentitySwitchTarget | null>(
    null,
  );
  const queryClient = useQueryClient();

  const closeMenus = () => {
    setIsMenuOpen(false);
    setShowUserMenu(false);
  };

  const [searchQuery, setSearchQuery] = useState(
    () => new URLSearchParams(location.search).get("search") ?? "",
  );

  useEffect(() => {
    setSearchQuery(new URLSearchParams(location.search).get("search") ?? "");
  }, [location.search]);

  useEffect(() => {
    setIsMenuOpen(false);
    setShowUserMenu(false);
  }, [location.pathname, location.search]);

  const isActive = (href: string) =>
    href === "/listings"
      ? location.pathname === href || location.pathname.startsWith("/listings/")
      : location.pathname === href || location.pathname.startsWith(`${href}/`);

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const keyword = searchQuery.trim();

    if (location.pathname === "/map") {
      const params = new URLSearchParams(location.search);
      if (keyword) params.set("search", keyword);
      else params.delete("search");
      navigate({ pathname: "/map", search: params.toString() });
      return;
    }

    navigate(
      keyword ? `/listings?search=${encodeURIComponent(keyword)}` : "/listings",
    );
  };

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  const readCachedShop = () =>
    user?.id
      ? queryClient.getQueryData<ShopData | null>(shopQueryKeys.shop(user.id))
      : null;

  // Hiện màn hình chuyển tiếp
  const handleSwitchIdentity = async () => {
    setSwitchError(null);
    closeMenus();
    try {
      if (isShop) {
        setSwitchTarget({
          name: user?.fullName || "tài khoản cá nhân",
          avatarUrl: user?.avatarUrl,
          isShop: false,
        });
        await waitFor(MIN_SWITCH_MS);
        setScope("PERSONAL");
        navigate("/");
        return;
      }
      const cachedShop = readCachedShop();
      setSwitchTarget({
        name: cachedShop?.shopName || "cửa hàng của bạn",
        avatarUrl: cachedShop?.avatarUrl,
        isShop: true,
      });
      const [result] = await Promise.all([
        activateShop().then((activation) => {
          const shop = readCachedShop();
          if (activation.status === "activated" && shop) {
            setSwitchTarget({
              name: shop.shopName,
              avatarUrl: shop.avatarUrl,
              isShop: true,
            });
          }
          return activation;
        }),
        waitFor(MIN_SWITCH_MS),
      ]);
      if (result.status === "activated") {
        navigate("/");
      } else if (result.status !== "stale") {
        if (result.issue === "SHOP_MISSING") navigate("/seller/register");
        else {
          setSwitchError(result.issue);
          setShowUserMenu(true);
        }
      }
    } finally {
      setSwitchTarget(null);
    }
  };

  const openBoughtOrders = () => {
    closeMenus();
    navigate("/my/orders");
  };

  const openSoldOrders = () => {
    closeMenus();
    navigate(`/my/sales?scope=${isShop ? "SHOP" : "PERSONAL"}`);
  };

  return (
    <header className="sticky top-0 z-50 bg-white border-b border-slate-200 text-slate-900">
      {/* ================= DESKTOP HEADER ================= */}

      <div className="pt-1 marketplace-container">
        <div className="relative flex items-center gap-5 h-14">
          {/* ================= LEFT ================= */}

          <div className="flex items-center flex-1 min-w-0 gap-4 xl:gap-6">
            {/* Logo */}
            <Link href="/" className="flex items-center shrink-0">
              <img
                src="/TechMarket.svg"
                alt="Tech Market"
                className="w-auto h-9 lg:h-10"
              />
            </Link>

            {/* Search */}
            <form
              onSubmit={handleSearch}
              className="relative hidden min-w-0 max-w-[620px] flex-1 lg:block"
            >
              <label htmlFor="header-search" className="sr-only">
                Tìm kiếm tin đăng
              </label>

              <Search className="absolute w-5 h-5 -translate-y-1/2 pointer-events-none left-4 top-1/2 text-slate-600" />

              <input
                id="header-search"
                type="search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Tìm sản phẩm..."
                className="header-search-field header-search-field-desktop w-full pl-12 pr-4 text-base transition border border-transparent rounded-full outline-none h-11 bg-[var(--tm-search-bg)] text-slate-900 placeholder:font-semibold placeholder:text-slate-500"
              />
            </form>
          </div>

          {/* ================= RIGHT ================= */}

          <div className="items-center hidden gap-1 ml-auto shrink-0 lg:flex">
            {isAuthenticated && (
              <>
                {/* Notifications Bell */}
                <NotificationBell />

                {/* Chat */}
                <Link
                  href={chatHref}
                  aria-label="Tin nhắn"
                  title="Tin nhắn"
                  className="relative inline-flex items-center justify-center p-2 transition rounded-lg text-slate-600 hover:bg-slate-50 hover:text-cyan-700"
                >
                  <span className="relative inline-flex">
                    <MessageCircle className="w-5 h-5" />
                    {unreadCount > 0 && (
                      <span className="absolute px-1 text-xs font-bold leading-4 text-center text-white rounded-full shadow-sm -right-2 -top-2 min-w-4 bg-status-danger">
                        {unreadCount > 99 ? "99+" : unreadCount}
                      </span>
                    )}
                  </span>
                </Link>

                <Link
                  href={createListingHref}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-600 px-3 py-2 text-sm font-semibold text-white transition hover:bg-cyan-700"
                >
                  <Plus className="w-4 h-4" /> Đăng tin
                </Link>
              </>
            )}

            {!isAuthenticated && (
              <button
                type="button"
                onClick={() => openAuthModal()}
                aria-label="Đăng nhập hoặc đăng ký"
                title="Đăng nhập hoặc đăng ký"
                className="flex items-center justify-center w-10 h-10 transition border rounded-full border-slate-200 text-slate-600 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 hover:shadow-sm"
              >
                <UserIcon className="w-5 h-5" />
              </button>
            )}
          </div>

          {/* ================= MOBILE BUTTON ================= */}

          {/* Dropdown avatar dùng chung cho desktop và mobile. */}
          {isAuthenticated && user && (
            <DropdownMenu
              open={showUserMenu}
              onOpenChange={(open) => {
                if (open) {
                  setIsMenuOpen(false);
                  setSwitchError(null);
                }
                setShowUserMenu(open);
              }}
            >
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="Menu tài khoản"
                  className="flex items-center justify-center w-10 h-10 ml-auto rounded-full shrink-0 lg:ml-0"
                >
                  <span className="flex items-center justify-center w-10 h-10 overflow-hidden text-sm font-semibold rounded-full shrink-0 bg-cyan-50 text-cyan-700">
                    {avatarUrl ? (
                      <img
                        src={avatarUrl}
                        alt=""
                        className="object-cover w-full h-full"
                      />
                    ) : isShop ? (
                      <Store className="w-4 h-4" aria-hidden="true" />
                    ) : (
                      displayName?.charAt(0).toUpperCase() || "U"
                    )}
                  </span>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56 p-1.5">
                {publicPageHref && (
                  <DropdownMenuItem asChild className="gap-2.5 px-3 py-2.5">
                    <Link href={publicPageHref} onClick={closeMenus}>
                      <UserIcon
                        className="w-4 h-4 text-slate-500"
                        aria-hidden="true"
                      />
                      {isShop ? "Trang cửa hàng" : "Trang cá nhân"}
                    </Link>
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem asChild className="gap-2.5 px-3 py-2.5">
                  <Link
                    href={`/my/listings?scope=${isShop ? "SHOP" : "PERSONAL"}`}
                    onClick={closeMenus}
                  >
                    <Package
                      className="w-4 h-4 text-slate-500"
                      aria-hidden="true"
                    />
                    Quản lý tin
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild className="gap-2.5 px-3 py-2.5">
                  <Link href="/favorites" onClick={closeMenus}>
                    <Heart
                      className="w-4 h-4 text-slate-500"
                      aria-hidden="true"
                    />
                    Yêu thích
                  </Link>
                </DropdownMenuItem>
                {/* Đơn mua thuộc tài khoản cá nhân nên chỉ hiện khi đang ở chế độ cá nhân. */}
                {!isShop && (
                  <DropdownMenuItem
                    onSelect={openBoughtOrders}
                    className="gap-2.5 px-3 py-2.5"
                  >
                    <FileText
                      className="w-4 h-4 text-slate-500"
                      aria-hidden="true"
                    />
                    Đơn mua
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem
                  onSelect={openSoldOrders}
                  className="gap-2.5 px-3 py-2.5"
                >
                  <TrendingUp
                    className="w-4 h-4 text-slate-500"
                    aria-hidden="true"
                  />
                  Đơn bán
                </DropdownMenuItem>
                {userRole === "ADMIN" && (
                  <DropdownMenuItem asChild className="gap-2.5 px-3 py-2.5">
                    <Link href="/admin" onClick={closeMenus}>
                      <ShieldCheck
                        className="w-4 h-4 text-slate-500"
                        aria-hidden="true"
                      />
                      Quản trị
                    </Link>
                  </DropdownMenuItem>
                )}
                {(isShop || userRole === "SELLER" || userRole === "USER") && (
                  <DropdownMenuItem
                    onSelect={(event) => {
                      // Giữ menu mở để hiển thị lỗi nếu chuyển danh tính thất bại.
                      event.preventDefault();
                      void handleSwitchIdentity();
                    }}
                    className="gap-2.5 px-3 py-2.5"
                  >
                    <Store
                      className="w-4 h-4 text-slate-500"
                      aria-hidden="true"
                    />
                    {isShop ? "Chuyển về cá nhân" : "Chuyển sang cửa hàng"}
                  </DropdownMenuItem>
                )}
                {switchError && (
                  <p
                    role="alert"
                    className="px-3 py-2 text-xs text-status-danger"
                  >
                    {SCOPE_ISSUE_MESSAGES[switchError]}
                  </p>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onSelect={handleLogout}
                  className="gap-2.5 px-3 py-2.5 text-status-danger focus:bg-status-danger-soft-strong focus:text-status-danger"
                >
                  <LogOut className="w-4 h-4" aria-hidden="true" />
                  Đăng xuất
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}

          <button
            type="button"
            aria-label={isMenuOpen ? "Đóng menu" : "Mở menu"}
            aria-expanded={isMenuOpen}
            onClick={() => {
              setShowUserMenu(false);
              setIsMenuOpen((open) => !open);
            }}
            className={`p-2 ${isAuthenticated && user ? "ml-1" : "ml-auto"} rounded-lg text-slate-600 hover:bg-slate-50 lg:hidden`}
          >
            {isMenuOpen ? (
              <X className="w-6 h-6" />
            ) : (
              <Menu className="w-6 h-6" />
            )}
          </button>
        </div>

        {/* ================= DESKTOP CATEGORY NAVIGATION ================= */}

        <div className="hidden bg-white lg:block">
          <div className="relative flex items-center h-10 gap-6">
            <CategoryMegaMenu
              categories={categories}
              isLoading={categoriesLoading}
              isError={categoriesError}
              onRetry={() => void refetchCategories()}
              closeSignal={`${showUserMenu}-${isMenuOpen}`}
              variant="desktop"
            />

            <nav
              aria-label="Điều hướng chính"
              className="flex items-center h-full gap-5 ml-auto shrink-0 xl:gap-6"
            >
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`inline-flex h-full items-center gap-1.5 border-b-2 whitespace-nowrap text-sm font-semibold outline-none transition-colors hover:border-slate-900 focus-visible:ring-2 focus-visible:ring-cyan-600/30 ${
                      isActive(item.href)
                        ? "border-slate-900 text-slate-900"
                        : "border-transparent text-slate-900"
                    }`}
                  >
                    <Icon
                      className="w-4 h-4 shrink-0 text-slate-600"
                      strokeWidth={1.8}
                      aria-hidden="true"
                    />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>
        </div>
      </div>

      {/* ================= MOBILE MENU ================= */}

      {isMenuOpen && (
        <div className="bg-white border-t border-slate-100 lg:hidden">
          <div className="py-4 marketplace-container">
            {/* Mobile Search */}
            <form onSubmit={handleSearch} className="relative mb-3">
              <label htmlFor="mobile-search" className="sr-only">
                Tìm kiếm tin đăng
              </label>

              <Search className="absolute w-4 h-4 -translate-y-1/2 pointer-events-none left-3 top-1/2 text-slate-400" />

              <input
                id="mobile-search"
                type="search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Tìm sản phẩm..."
                className="w-full pr-3 text-sm border outline-none header-search-field header-search-field-mobile h-11 rounded-xl border-slate-200 bg-slate-50 pl-9 placeholder:font-semibold"
              />
            </form>

            {/* Navigation */}
            <nav
              aria-label="Điều hướng di động"
              className="grid grid-cols-2 gap-1"
            >
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2.5 text-sm font-semibold ${
                      isActive(item.href)
                        ? "bg-cyan-50 text-slate-900"
                        : "text-slate-900 hover:bg-slate-50"
                    }`}
                  >
                    <Icon
                      className="w-4 h-4 shrink-0 text-slate-600"
                      strokeWidth={1.8}
                      aria-hidden="true"
                    />
                    {item.label}
                  </Link>
                );
              })}
            </nav>

            <div className="pt-3 mt-3 border-t border-slate-100">
              <CategoryMegaMenu
                categories={categories}
                isLoading={categoriesLoading}
                isError={categoriesError}
                onRetry={() => void refetchCategories()}
                variant="mobile"
              />
            </div>

            {/* Actions */}
            <div className="flex flex-wrap gap-2 pt-3 mt-3 border-t border-slate-100">
              {isAuthenticated ? (
                <>
                  <div className="flex items-center gap-3 p-3 basis-full rounded-xl bg-slate-50">
                    <span className="flex items-center justify-center w-10 h-10 overflow-hidden font-semibold shrink-0 rounded-xl bg-cyan-50 text-cyan-700">
                      {avatarUrl ? (
                        <img
                          src={avatarUrl}
                          alt=""
                          className="object-cover w-full h-full"
                        />
                      ) : isShop ? (
                        <Store className="w-5 h-5" />
                      ) : (
                        displayName?.charAt(0).toUpperCase() || "U"
                      )}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold truncate text-slate-900">
                        {displayName}
                      </span>
                      <span className="block text-xs text-slate-500">
                        Tài khoản
                      </span>
                    </span>
                  </div>
                  <div className="flex items-center justify-center px-2 py-1 border rounded-lg border-slate-200">
                    <NotificationBell />
                  </div>

                  {/* Tin nhắn */}
                  <Link
                    href={chatHref}
                    className="relative flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-medium text-slate-700"
                  >
                    <span className="relative inline-flex">
                      <MessageCircle className="w-4 h-4" />
                      {unreadCount > 0 && (
                        <span className="absolute px-1 text-xs font-bold leading-4 text-center text-white rounded-full -right-2 -top-2 min-w-4 bg-status-danger">
                          {unreadCount > 99 ? "99+" : unreadCount}
                        </span>
                      )}
                    </span>
                    Tin nhắn
                  </Link>

                  <Link
                    href={createListingHref}
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-cyan-600 px-3 py-2.5 text-sm font-semibold text-white"
                  >
                    <Plus className="w-4 h-4" />
                    Đăng tin
                  </Link>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setIsMenuOpen(false);
                    openAuthModal();
                  }}
                  className="flex flex-1 items-center justify-center gap-2 rounded-lg bg-cyan-600 px-3 py-2.5 text-sm font-semibold text-white"
                >
                  <UserIcon className="w-4 h-4" />
                  Đăng nhập / Đăng ký
                </button>
              )}
            </div>
          </div>
        </div>
      )}
      <IdentitySwitchOverlay target={switchTarget} />
    </header>
  );
}
