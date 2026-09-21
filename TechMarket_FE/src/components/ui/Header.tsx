import { type FormEvent, useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  ChevronDown,
  Cpu,
  LogOut,
  Menu,
  MessageCircle,
  Plus,
  Search,
  ShieldCheck,
  Store,
  LayoutDashboard,
  User as UserIcon,
  X,
} from "lucide-react";
import { useAuth } from "@/app/hooks";
import Link from "@/components/ui/Link";
import { normalizeUserRole } from "@/features/auth/types";
import { useChatRealtime } from "@/features/chat/realtime/ChatRealtimeContext";
import NotificationBell from "@/features/notification/components/NotificationBell";

const NAV_ITEMS = [
  { label: "Tin đăng", href: "/listings" },
  { label: "Gian hàng", href: "/shops" },
  { label: "Cộng đồng", href: "/community" },
  { label: "Gần bạn", href: "/map" },
];

export default function Header() {
  const location = useLocation();
  const navigate = useNavigate();

  const { user, isAuthenticated, logout } = useAuth();
  const { unreadCount } = useChatRealtime();
  const userRole = normalizeUserRole(user?.role);

  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);

  const [searchQuery, setSearchQuery] = useState(
    () => new URLSearchParams(location.search).get("search") ?? "",
  );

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

    navigate(
      keyword ? `/listings?search=${encodeURIComponent(keyword)}` : "/listings",
    );
  };

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <header className="sticky top-0 z-50 border-b border-slate-200 bg-white/95 text-slate-900 backdrop-blur">
      {/* ================= DESKTOP HEADER ================= */}

      <div className="relative mx-auto flex h-16 max-w-[1440px] items-center px-4 sm:px-6 lg:px-8">
        {/* ================= LEFT ================= */}

        <div className="flex shrink-0 items-center gap-3">
          {/* Logo */}
          <Link
            href="/"
            className="flex shrink-0 items-center gap-2.5 text-lg font-semibold tracking-tight text-slate-900"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-600 text-white">
              <Cpu className="h-5 w-5" />
            </span>

            <span>
              TechMarket
              <span className="text-cyan-600">.AI</span>
            </span>
          </Link>

          {/* Search */}
          <form
            onSubmit={handleSearch}
            className="relative hidden w-[280px] xl:block"
          >
            <label htmlFor="header-search" className="sr-only">
              Tìm kiếm tin đăng
            </label>

            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

            <input
              id="header-search"
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Tìm sản phẩm..."
              className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm outline-none transition focus:border-cyan-400 focus:bg-white"
            />
          </form>
        </div>

        {/* ================= CENTER ================= */}

        <nav
          aria-label="Điều hướng chính"
          className="ml-5 hidden shrink-0 items-center gap-0.5 lg:flex"
        >
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`whitespace-nowrap rounded-lg px-2.5 py-2 text-sm font-medium transition ${
                isActive(item.href)
                  ? "bg-cyan-50 text-cyan-700"
                  : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        {/* ================= RIGHT ================= */}

        <div className="ml-auto hidden shrink-0 items-center gap-1.5 lg:flex">
          {isAuthenticated && (
            <>
              {/* Notifications Bell */}
              <NotificationBell />

              {/* Chat */}
              <Link
                href="/chat"
                aria-label="Tin nhắn"
                title="Tin nhắn"
                className="relative inline-flex items-center gap-2 rounded-lg px-2.5 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-50 hover:text-cyan-700"
              >
                <span className="relative inline-flex">
                  <MessageCircle className="h-5 w-5" />
                  {unreadCount > 0 && (
                    <span className="absolute -right-2 -top-2 min-w-4 rounded-full bg-rose-500 px-1 text-center text-[10px] font-bold leading-4 text-white shadow-sm">
                      {unreadCount > 99 ? '99+' : unreadCount}
                    </span>
                  )}
                </span>
                <span>Tin nhắn</span>
              </Link>

              {/* Đăng tin / Mở Cửa hàng */}
              {userRole === "USER" ? (
                <Link
                  href="/seller/register"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-600 px-3.5 py-2.5 text-sm font-semibold text-white transition hover:bg-cyan-700"
                >
                  <Store className="h-4 w-4" /> Mở Cửa hàng
                </Link>
              ) : (
                <Link
                  href="/listings/create"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-600 px-3.5 py-2.5 text-sm font-semibold text-white transition hover:bg-cyan-700"
                >
                  Đăng tin
                </Link>
              )}
            </>
          )}

          {/* ================= USER ================= */}

          {isAuthenticated && user ? (
            <div className="relative">
              {/* User Button */}
              <button
                type="button"
                aria-expanded={showUserMenu}
                aria-haspopup="menu"
                onClick={() => setShowUserMenu((open) => !open)}
                className="flex items-center gap-2 rounded-lg border border-slate-200 p-1.5 pr-2 text-left transition hover:bg-slate-50"
              >
                {/* Avatar */}
                <span className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-cyan-50 text-xs font-semibold text-cyan-700">
                  {user.avatarUrl ? (
                    <img
                      src={user.avatarUrl}
                      alt=""
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    user.fullName?.charAt(0).toUpperCase() || "U"
                  )}
                </span>

                {/* Name */}
                <span className="max-w-28 truncate text-xs font-medium text-slate-700">
                  {user.fullName}
                </span>

                <ChevronDown className="h-3.5 w-3.5 shrink-0 text-slate-400" />
              </button>

              {/* ================= USER DROPDOWN ================= */}

              {showUserMenu && (
                <div
                  role="menu"
                  className="absolute right-0 z-20 mt-2 w-52 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg"
                >
                  {/* Profile */}
                  <Link
                    href="/profile"
                    role="menuitem"
                    className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm text-slate-700 hover:bg-slate-50"
                  >
                    <UserIcon className="h-4 w-4 text-slate-500" />
                    Hồ sơ
                  </Link>

                  {/* Admin: chỉ tài khoản ADMIN mới được nhìn thấy */}
                  {userRole === "ADMIN" && (
                    <Link
                      href="/admin"
                      role="menuitem"
                      className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm text-slate-700 hover:bg-slate-50"
                    >
                      <ShieldCheck className="h-4 w-4 text-slate-500" />
                      Quản trị
                    </Link>
                  )}

                  {/* Seller dashboard */}
                  {(user.role === "SELLER" || user.role === "ADMIN") && (
                    <Link
                      href="/seller/dashboard"
                      role="menuitem"
                      className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm text-slate-700 hover:bg-slate-50"
                    >
                      <LayoutDashboard className="h-4 w-4 text-slate-500" />
                      Quản lý tin đăng
                    </Link>
                  )}

                  {/* Shop */}
                  {(user.role === "SELLER" || user.role === "ADMIN") && (
                    <Link
                      href={`/shops/${user.id}`}
                      role="menuitem"
                      className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm text-slate-700 hover:bg-slate-50"
                    >
                      <Store className="h-4 w-4 text-slate-500" />
                      Gian hàng của tôi
                    </Link>
                  )}

                  {/* Register Seller */}
                  {user.role === "USER" && (
                    <Link
                      href="/seller/register"
                      role="menuitem"
                      className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm text-slate-700 hover:bg-slate-50"
                    >
                      <Store className="h-4 w-4 text-slate-500" />
                      Đăng ký bán hàng
                    </Link>
                  )}

                  <div className="my-1 border-t border-slate-100" />

                  {/* Logout */}
                  <button
                    type="button"
                    role="menuitem"
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm text-rose-600 hover:bg-rose-50"
                  >
                    <LogOut className="h-4 w-4" />
                    Đăng xuất
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              {/* Login */}
              <Link
                href="/login"
                className="rounded-lg px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
              >
                Đăng nhập
              </Link>

              {/* Register */}
              <Link
                href="/register"
                className="rounded-lg bg-cyan-600 px-3.5 py-2 text-sm font-semibold text-white hover:bg-cyan-700"
              >
                Đăng ký
              </Link>
            </>
          )}
        </div>

        {/* ================= MOBILE BUTTON ================= */}

        <button
          type="button"
          aria-label={isMenuOpen ? "Đóng menu" : "Mở menu"}
          aria-expanded={isMenuOpen}
          onClick={() => setIsMenuOpen((open) => !open)}
          className="ml-auto rounded-lg p-2 text-slate-600 hover:bg-slate-50 lg:hidden"
        >
          {isMenuOpen ? (
            <X className="h-6 w-6" />
          ) : (
            <Menu className="h-6 w-6" />
          )}
        </button>
      </div>

      {/* ================= MOBILE MENU ================= */}

      {isMenuOpen && (
        <div className="border-t border-slate-100 bg-white px-4 py-4 lg:hidden">
          {/* Mobile Search */}
          <form onSubmit={handleSearch} className="relative mb-3">
            <label htmlFor="mobile-search" className="sr-only">
              Tìm kiếm tin đăng
            </label>

            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

            <input
              id="mobile-search"
              type="search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Tìm sản phẩm..."
              className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm outline-none focus:border-cyan-400 focus:bg-white"
            />
          </form>

          {/* Navigation */}
          <nav
            aria-label="Điều hướng di động"
            className="grid grid-cols-2 gap-1"
          >
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-lg px-3 py-2.5 text-sm font-medium ${
                  isActive(item.href)
                    ? "bg-cyan-50 text-cyan-700"
                    : "text-slate-700 hover:bg-slate-50"
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          {/* Actions */}
          <div className="mt-3 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
            {isAuthenticated ? (
              <>
                <div className="flex items-center justify-center rounded-lg border border-slate-200 px-2 py-1">
                  <NotificationBell />
                </div>

                {/* Tin nhắn */}
                <Link
                  href="/chat"
                  className="relative flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-medium text-slate-700"
                >
                  <span className="relative inline-flex">
                    <MessageCircle className="h-4 w-4" />
                    {unreadCount > 0 && (
                      <span className="absolute -right-2 -top-2 min-w-4 rounded-full bg-rose-500 px-1 text-center text-[9px] font-bold leading-4 text-white">
                        {unreadCount > 99 ? '99+' : unreadCount}
                      </span>
                    )}
                  </span>
                  Tin nhắn
                </Link>

                {/* Đăng tin / Mở Cửa hàng */}
                {userRole === "USER" ? (
                  <Link
                    href="/seller/register"
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-cyan-600 px-3 py-2.5 text-sm font-semibold text-white"
                  >
                    <Store className="h-4 w-4" />
                    Mở Cửa hàng
                  </Link>
                ) : (
                  <Link
                    href="/listings/create"
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-cyan-600 px-3 py-2.5 text-sm font-semibold text-white"
                  >
                    <Plus className="h-4 w-4" />
                    Đăng tin
                  </Link>
                )}

                {/* Profile */}
                <Link
                  href="/profile"
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2.5 text-sm font-medium text-slate-700"
                >
                  <UserIcon className="h-4 w-4" />
                  Tài khoản
                </Link>

                {/* Seller Dashboard */}
                {(user?.role === "SELLER" || user?.role === "ADMIN") && (
                  <Link
                    href="/seller/dashboard"
                    className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-cyan-200 bg-cyan-50 px-3 py-2.5 text-sm font-semibold text-cyan-700"
                  >
                    <LayoutDashboard className="h-4 w-4" />
                    Quản lý tin
                  </Link>
                )}
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="flex-1 rounded-lg border border-slate-200 px-3 py-2.5 text-center text-sm font-medium text-slate-700"
                >
                  Đăng nhập
                </Link>

                <Link
                  href="/register"
                  className="flex-1 rounded-lg bg-cyan-600 px-3 py-2.5 text-center text-sm font-semibold text-white"
                >
                  Đăng ký
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
