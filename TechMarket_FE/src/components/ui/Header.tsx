import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import {
  ChevronDown,
  Cpu,
  Flag,
  Globe2,
  KeyRound,
  LogOut,
  MapPin,
  Menu,
  MessageCircle,
  Plus,
  Settings,
  ShieldCheck,
  ShoppingCart,
  Store,
  Heart,
  Package,
  FileText,
  User as UserIcon,
  X,
} from "lucide-react";
import { message } from "@/components/ui/antd";

import { useAuthStore } from "@/features/auth/authStore";
import { useAuthModalStore } from "@/features/auth/authModalStore";
import EditProfileModal from "@/features/auth/components/EditProfileModal";
import ChangePasswordModal from "@/features/auth/components/ChangePasswordModal";
import { useActiveIdentity } from "@/features/identity/useActiveIdentity";
import { useActiveIdentityStore } from "@/features/identity/activeIdentityStore";
import { useShopScopeAction } from "@/features/identity/hooks/useShopScopeAction";
import { shopQueryKeys } from "@/features/shop/queryKeys";
import type { ShopData } from "@/features/shop/types";
import {
  SCOPE_ISSUE_MESSAGES,
  type ScopeIssue,
} from "@/features/identity/scope";
import Link from "@/components/ui/Link";
import { normalizeUserRole } from "@/features/auth/types";
import { useChatRealtime } from "@/features/chat/realtime/ChatRealtimeContext";
import { useCartCount } from "@/features/cart/hooks/useCart";
import NotificationBell from "@/features/notification/components/NotificationBell";
import CategoryMegaMenu from "@/components/ui/CategoryMegaMenu";
import ListingSearch from "@/features/listing/components/ListingSearch";
import { useCategoryTree } from "@/features/listing/hooks/useCategoryTree";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const NAV_ITEMS = [
  { label: "Sản phẩm", href: "/listings", icon: FileText },
  { label: "Build PC", href: "/pc-builder", icon: Cpu },
  { label: "Cửa hàng", href: "/shops", icon: Store },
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
  const { data: cartCount = 0 } = useCartCount();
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
  const [showEditProfileModal, setShowEditProfileModal] = useState(false);
  const [showChangePasswordModal, setShowChangePasswordModal] = useState(false);
  const [switchError, setSwitchError] = useState<ScopeIssue | null>(null);
  const [switchingIdentity, setSwitchingIdentity] = useState(false);
  const queryClient = useQueryClient();
  const canUseShopMode = isShop || userRole === "SELLER";

  const closeMenus = () => {
    setIsMenuOpen(false);
    setShowUserMenu(false);
  };

  const urlSearch = location.pathname === "/listings" || location.pathname === "/map"
    ? new URLSearchParams(location.search).get("search") ?? ""
    : "";
  const [searchQuery, setSearchQuery] = useState(urlSearch);

  useEffect(() => {
    setSearchQuery(urlSearch);
  }, [urlSearch]);

  useEffect(() => {
    setIsMenuOpen(false);
    setShowUserMenu(false);
  }, [location.pathname, location.search]);

  const isActive = (href: string) =>
    href === "/listings"
      ? location.pathname === href || location.pathname.startsWith("/listings/")
      : location.pathname === href || location.pathname.startsWith(`${href}/`);

  const searchOnMap = location.pathname === "/map";
  const getSearchHref = (keyword: string) => {
    if (searchOnMap) {
      const params = new URLSearchParams(location.search);
      if (keyword) params.set("search", keyword);
      else params.delete("search");
      const query = params.toString();
      return query ? `/map?${query}` : "/map";
    }

    return keyword ? `/listings?search=${encodeURIComponent(keyword)}` : "/listings";
  };
  const searchKeyword = searchQuery.trim();
  const searchProps = {
    value: searchQuery,
    onChange: setSearchQuery,
    resultsHref: getSearchHref(searchKeyword),
    resultsLabel: searchOnMap ? `Tìm trên bản đồ cho “${searchKeyword}”` : undefined,
  };

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  const readCachedShop = () =>
    user?.id
      ? queryClient.getQueryData<ShopData | null>(shopQueryKeys.shop(user.id))
      : null;

  // Chuyển tức thì giữa Cá nhân và Cửa hàng, giữ nguyên trang hiện tại (không nháy trắng, không đẩy về /).
  const handleSelectIdentity = async (targetScope: "PERSONAL" | "SHOP") => {
    if (switchingIdentity) return;
    if ((targetScope === "SHOP" && isShop) || (targetScope === "PERSONAL" && !isShop)) {
      return;
    }

    setSwitchError(null);
    closeMenus();

    if (targetScope === "PERSONAL") {
      setScope("PERSONAL");
      message.success("Đã chuyển về chế độ Cá nhân");
      if (location.pathname.startsWith("/seller-center")) {
        navigate("/");
      }
      return;
    }

    setSwitchingIdentity(true);
    try {
      const result = await activateShop();
      if (result.status === "activated") {
        const shop = readCachedShop();
        message.success(
          shop?.shopName
            ? `Đã chuyển sang chế độ Cửa hàng (${shop.shopName})`
            : "Đã chuyển sang chế độ Cửa hàng",
        );
        // Nếu đang ở khu vực riêng của Cá nhân thì đưa thẳng vào Kênh Cửa hàng; ngược lại giữ nguyên trang.
        if (
          location.pathname.startsWith("/my/") ||
          location.pathname === "/cart" ||
          location.pathname === "/favorites"
        ) {
          navigate("/seller-center");
        }
      } else if (result.status !== "stale") {
        if (result.issue === "SHOP_MISSING") {
          navigate("/seller/register");
        } else {
          setSwitchError(result.issue);
          message.error(SCOPE_ISSUE_MESSAGES[result.issue]);
        }
      }
    } finally {
      setSwitchingIdentity(false);
    }
  };

  const openBoughtOrders = () => {
    closeMenus();
    navigate("/my/orders");
  };

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200/80 bg-white/95 text-slate-900 backdrop-blur supports-[backdrop-filter]:bg-white/90">
      {/* ================= DESKTOP HEADER ================= */}

      <div className="marketplace-container">
        <div className="relative flex h-15 items-center gap-4">
          {/* ================= LEFT ================= */}

          <div className="flex min-w-0 flex-1 items-center gap-4 xl:gap-6">
            {/* Logo */}
            <Link href="/" className="flex shrink-0 items-center">
              <img
                src="/TechMarket.svg"
                alt="Tech Market"
                className="h-9 w-auto lg:h-10"
              />
            </Link>

            <ListingSearch
              id="header-search"
              variant="desktop"
              {...searchProps}
            />
          </div>

          {/* ================= RIGHT ================= */}

          <div className="ml-auto hidden shrink-0 items-center gap-1.5 lg:flex">
            {isAuthenticated && (
              <>
                {/* Notifications Bell */}
                <NotificationBell />

                {/* Cart shortcut (Personal) or Seller Center shortcut (Shop) */}
                {!isShop ? (
                  <Link
                    href="/cart"
                    aria-label="Giỏ hàng"
                    title="Giỏ hàng"
                    className="relative inline-flex items-center justify-center rounded-xl p-2 text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
                  >
                    <span className="relative inline-flex">
                      <ShoppingCart className="h-5 w-5" />
                      {cartCount > 0 && (
                        <span className="absolute -right-2 -top-2 min-w-4 rounded-full bg-slate-900 px-1 text-center text-[11px] font-bold leading-4 text-white shadow-xs">
                          {cartCount > 99 ? "99+" : cartCount}
                        </span>
                      )}
                    </span>
                  </Link>
                ) : (
                  <Link
                    href="/seller-center"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-lavender-200 bg-lavender-100/70 px-3 py-1.5 text-xs font-semibold text-lavender-900 transition hover:bg-lavender-100"
                  >
                    <Store className="h-3.5 w-3.5" aria-hidden="true" />
                    Kênh Shop
                  </Link>
                )}

                {/* Chat */}
                <Link
                  href={chatHref}
                  aria-label="Tin nhắn"
                  title="Tin nhắn"
                  className="relative inline-flex items-center justify-center rounded-xl p-2 text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
                >
                  <span className="relative inline-flex">
                    <MessageCircle className="h-5 w-5" />
                    {unreadCount > 0 && (
                      <span className="absolute -right-2 -top-2 min-w-4 rounded-full bg-status-danger px-1 text-center text-[11px] font-bold leading-4 text-white shadow-xs">
                        {unreadCount > 99 ? "99+" : unreadCount}
                      </span>
                    )}
                  </span>
                </Link>

                {/* Bộ chuyển nhanh 1-click Cá nhân | Cửa hàng cho tài khoản Seller */}
                {canUseShopMode && (
                  <div
                    role="group"
                    aria-label="Chuyển chế độ tài khoản"
                    className="ml-0.5 inline-flex items-center rounded-xl border border-slate-200 bg-slate-100/80 p-0.5"
                  >
                    <button
                      type="button"
                      disabled={switchingIdentity}
                      onClick={() => void handleSelectIdentity("PERSONAL")}
                      className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                        !isShop
                          ? "bg-white text-slate-900 shadow-xs"
                          : "text-slate-500 hover:text-slate-900"
                      }`}
                    >
                      <UserIcon className="h-3.5 w-3.5" aria-hidden="true" />
                      Cá nhân
                    </button>
                    <button
                      type="button"
                      disabled={switchingIdentity}
                      onClick={() => void handleSelectIdentity("SHOP")}
                      className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                        isShop
                          ? "bg-lavender-900 text-white shadow-xs"
                          : "text-slate-500 hover:text-lavender-900"
                      }`}
                    >
                      <Store className="h-3.5 w-3.5" aria-hidden="true" />
                      Cửa hàng
                    </button>
                  </div>
                )}

                <span aria-hidden="true" className="mx-0.5 h-5 w-px bg-slate-200" />

                <Link
                  href={isShop ? "/seller-center/listings/create" : createListingHref}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-slate-800"
                >
                  <Plus className="h-4 w-4" /> Đăng tin
                </Link>
              </>
            )}

            {!isAuthenticated && (
              <button
                type="button"
                onClick={() => openAuthModal()}
                className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800"
              >
                <UserIcon className="h-4 w-4" />
                Đăng nhập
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
                  aria-label={`Menu tài khoản — đang dùng ${isShop ? "Cửa hàng" : "Cá nhân"} ${displayName}`}
                  className={`ml-auto flex shrink-0 items-center gap-2 rounded-full border p-1 pr-2.5 transition lg:ml-0 ${
                    isShop
                      ? "border-lavender-200 bg-lavender-100/70 hover:bg-lavender-100"
                      : "border-slate-200 bg-white hover:bg-slate-50"
                  }`}
                >
                  <span
                    className={`relative flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full text-xs font-semibold ${
                      isShop
                        ? "bg-lavender-200 text-lavender-900"
                        : "bg-slate-100 text-slate-700"
                    }`}
                  >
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
                  <span className="hidden min-w-0 text-left leading-tight sm:block">
                    <span className="block max-w-[116px] truncate text-xs font-semibold text-slate-900">
                      {displayName}
                    </span>
                    <span
                      className={`block text-[10px] font-semibold ${
                        isShop ? "text-lavender-900" : "text-slate-500"
                      }`}
                    >
                      {isShop ? "Cửa hàng" : "Cá nhân"}
                    </span>
                  </span>
                  <ChevronDown
                    className="hidden h-3.5 w-3.5 shrink-0 text-slate-400 sm:block"
                    aria-hidden="true"
                  />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-64 p-2">
                {/* Identity Summary & Seller Center Shortcut */}
                <div
                  className={`mb-1.5 rounded-xl border p-2.5 ${
                    isShop
                      ? "border-lavender-200 bg-lavender-100/50"
                      : "border-slate-200 bg-slate-50/80"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white text-xs font-bold text-slate-700 ring-1 ring-slate-200">
                      {avatarUrl ? (
                        <img
                          src={avatarUrl}
                          alt=""
                          className="h-full w-full object-cover"
                        />
                      ) : isShop ? (
                        <Store className="h-4 w-4 text-lavender-900" aria-hidden="true" />
                      ) : (
                        displayName?.charAt(0).toUpperCase() || "U"
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold text-slate-900">
                        {displayName}
                      </p>
                      <span
                        className={`inline-flex items-center gap-1 text-[11px] font-medium ${
                          isShop ? "text-lavender-900" : "text-slate-500"
                        }`}
                      >
                        {isShop ? (
                          <>
                            <Store className="h-3 w-3" aria-hidden="true" />
                            Đang dùng chế độ Cửa hàng
                          </>
                        ) : (
                          <>
                            <UserIcon className="h-3 w-3" aria-hidden="true" />
                            Tài khoản Cá nhân
                          </>
                        )}
                      </span>
                    </div>
                  </div>

                  {canUseShopMode ? (
                    <div
                      role="group"
                      aria-label="Chọn chế độ hiển thị"
                      className="mt-2.5 grid grid-cols-2 gap-1 rounded-lg bg-white/80 p-0.5 ring-1 ring-slate-200/80"
                    >
                      <button
                        type="button"
                        disabled={switchingIdentity}
                        onClick={() => void handleSelectIdentity("PERSONAL")}
                        className={`flex items-center justify-center gap-1 rounded-md py-1.5 text-xs font-semibold transition ${
                          !isShop
                            ? "bg-slate-900 text-white shadow-xs"
                            : "text-slate-600 hover:text-slate-900"
                        }`}
                      >
                        <UserIcon className="h-3.5 w-3.5" aria-hidden="true" />
                        Cá nhân
                      </button>
                      <button
                        type="button"
                        disabled={switchingIdentity}
                        onClick={() => void handleSelectIdentity("SHOP")}
                        className={`flex items-center justify-center gap-1 rounded-md py-1.5 text-xs font-semibold transition ${
                          isShop
                            ? "bg-lavender-900 text-white shadow-xs"
                            : "text-slate-600 hover:text-lavender-900"
                        }`}
                      >
                        <Store className="h-3.5 w-3.5" aria-hidden="true" />
                        Cửa hàng
                      </button>
                    </div>
                  ) : userRole === "USER" ? (
                    <Link
                      href="/seller/register"
                      onClick={closeMenus}
                      className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-lg border border-lavender-200 bg-lavender-100/70 px-2.5 py-1.5 text-xs font-semibold text-lavender-900 transition hover:bg-lavender-100"
                    >
                      <Store className="h-3.5 w-3.5" aria-hidden="true" />
                      Đăng ký mở Cửa hàng
                    </Link>
                  ) : null}

                  {switchError && (
                    <p
                      role="alert"
                      className="mt-2 text-xs text-status-danger"
                    >
                      {SCOPE_ISSUE_MESSAGES[switchError]}
                    </p>
                  )}
                </div>

                {isShop ? (
                  <>
                    <DropdownMenuItem asChild className="gap-2.5 px-3 py-2 font-semibold text-slate-900">
                      <Link href="/seller-center" onClick={closeMenus}>
                        <Store
                          className="h-4 w-4 text-lavender-900"
                          aria-hidden="true"
                        />
                        Kênh Cửa hàng
                      </Link>
                    </DropdownMenuItem>
                    {publicPageHref && (
                      <DropdownMenuItem asChild className="gap-2.5 px-3 py-2">
                        <Link href={publicPageHref} onClick={closeMenus}>
                          <UserIcon
                            className="h-4 w-4 text-slate-500"
                            aria-hidden="true"
                          />
                          Trang gian hàng công khai
                        </Link>
                      </DropdownMenuItem>
                    )}
                  </>
                ) : (
                  <>
                    {publicPageHref && (
                      <DropdownMenuItem asChild className="gap-2.5 px-3 py-2">
                        <Link href={publicPageHref} onClick={closeMenus}>
                          <UserIcon
                            className="h-4 w-4 text-slate-500"
                            aria-hidden="true"
                          />
                          Trang cá nhân
                        </Link>
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuItem
                      onSelect={openBoughtOrders}
                      className="gap-2.5 px-3 py-2"
                    >
                      <FileText
                        className="h-4 w-4 text-slate-500"
                        aria-hidden="true"
                      />
                      Đơn mua & Đơn bán
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild className="gap-2.5 px-3 py-2">
                      <Link href="/my/listings?scope=PERSONAL" onClick={closeMenus}>
                        <Package
                          className="h-4 w-4 text-slate-500"
                          aria-hidden="true"
                        />
                        Quản lý tin đăng
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild className="gap-2.5 px-3 py-2">
                      <Link href="/favorites" onClick={closeMenus}>
                        <Heart
                          className="h-4 w-4 text-slate-500"
                          aria-hidden="true"
                        />
                        Tin đăng yêu thích
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild className="gap-2.5 px-3 py-2">
                      <Link href="/my/reports" onClick={closeMenus}>
                        <Flag
                          className="h-4 w-4 text-slate-500"
                          aria-hidden="true"
                        />
                        Báo cáo của tôi
                      </Link>
                    </DropdownMenuItem>
                    {userRole === "SELLER" && (
                      <DropdownMenuItem asChild className="gap-2.5 px-3 py-2 font-medium text-lavender-900">
                        <Link href="/seller-center" onClick={closeMenus}>
                          <Store
                            className="h-4 w-4 text-lavender-900"
                            aria-hidden="true"
                          />
                          Kênh Cửa hàng
                        </Link>
                      </DropdownMenuItem>
                    )}
                  </>
                )}
                {userRole === "ADMIN" && (
                  <DropdownMenuItem asChild className="gap-2.5 px-3 py-2 font-medium text-slate-900">
                    <Link href="/admin" onClick={closeMenus}>
                      <ShieldCheck
                        className="h-4 w-4 text-slate-700"
                        aria-hidden="true"
                      />
                      Trang quản trị
                    </Link>
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                {!isShop && (
                  <DropdownMenuItem
                    onSelect={() => {
                      closeMenus();
                      setShowEditProfileModal(true);
                    }}
                    className="gap-2.5 px-3 py-2"
                  >
                    <Settings
                      className="h-4 w-4 text-slate-500"
                      aria-hidden="true"
                    />
                    Chỉnh sửa hồ sơ
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem
                  onSelect={() => {
                    closeMenus();
                    setShowChangePasswordModal(true);
                  }}
                  className="gap-2.5 px-3 py-2"
                >
                  <KeyRound className="w-4 h-4 text-slate-500" aria-hidden="true" />
                  Đổi mật khẩu
                </DropdownMenuItem>
                <DropdownMenuItem
                  onSelect={handleLogout}
                  className="gap-2.5 px-3 py-2 text-status-danger focus:bg-status-danger-soft-strong focus:text-status-danger"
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

        <div className="hidden border-t border-slate-100 lg:block">
          <div className="relative flex h-11 items-center gap-6">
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
              className="ml-auto flex h-full shrink-0 items-center gap-6"
            >
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`inline-flex h-full items-center gap-1.5 border-b-2 whitespace-nowrap text-sm transition-colors outline-none focus-visible:ring-2 focus-visible:ring-slate-900/20 ${
                      active
                        ? "border-slate-900 font-semibold text-slate-900"
                        : "border-transparent font-medium text-slate-600 hover:border-slate-300 hover:text-slate-900"
                    }`}
                  >
                    <Icon
                      className={`h-4 w-4 shrink-0 ${
                        active ? "text-slate-900" : "text-slate-400"
                      }`}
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

      {/* Dải trạng thái mỏng chỉ hiện khi đang dùng chế độ Cửa hàng ngoài sàn */}
      {isAuthenticated && isShop && (
        <div className="border-t border-lavender-200/80 bg-lavender-100/75 text-lavender-900">
          <div className="marketplace-container flex flex-wrap items-center justify-between gap-2 py-1.5 text-xs">
            <div className="flex min-w-0 items-center gap-1.5">
              <Store className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">
                Đang ở chế độ <strong>Cửa hàng ({displayName})</strong> — chuyển về Cá nhân nếu bạn muốn đặt mua sản phẩm.
              </span>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <Link
                href="/seller-center"
                className="font-semibold underline underline-offset-2 hover:opacity-80"
              >
                Mở Kênh Cửa hàng
              </Link>
              <span aria-hidden="true" className="opacity-40">·</span>
              <button
                type="button"
                onClick={() => void handleSelectIdentity("PERSONAL")}
                className="font-semibold underline underline-offset-2 hover:opacity-80"
              >
                Chuyển về Cá nhân
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= MOBILE MENU ================= */}

      {isMenuOpen && (
        <div className="bg-white border-t border-slate-100 lg:hidden">
          <div className="py-4 marketplace-container">
            <ListingSearch
              id="mobile-search"
              variant="mobile"
              {...searchProps}
            />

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
      <EditProfileModal
        open={showEditProfileModal}
        onClose={() => setShowEditProfileModal(false)}
      />
      <ChangePasswordModal
        open={showChangePasswordModal}
        onClose={() => setShowChangePasswordModal(false)}
      />
    </header>
  );
}
