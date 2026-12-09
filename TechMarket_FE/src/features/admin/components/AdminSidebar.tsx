import { useState } from "react";
import { ArrowLeft, ChevronRight, LogOut } from "lucide-react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { Dropdown } from "@/components/ui/antd";
import { useAuthStore } from "@/features/auth/authStore";
import { adminNavigation } from "../config/adminNavigation";

interface AdminSidebarProps {
  onNavigate?: () => void;
}

export default function AdminSidebar({ onNavigate }: AdminSidebarProps) {
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const navigate = useNavigate();
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);

  const handleLogout = () => {
    setAccountMenuOpen(false);
    onNavigate?.();
    logout();
    navigate("/", { replace: true });
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <Link
        to="/admin"
        onClick={onNavigate}
        aria-label="TechMarket — Tổng quan quản trị"
        className="admin-focus flex items-center justify-center rounded-xl px-1 py-3"
      >
        <img
          src="/TechMarket.svg"
          alt="TechMarket"
          width={257}
          height={56}
          className="h-auto w-48 max-w-full object-contain"
        />
      </Link>

      <nav
        aria-label="Điều hướng quản trị"
        className="mt-6 flex-1 space-y-1 overflow-y-auto px-1"
      >
        {adminNavigation.map(({ path, label, icon: Icon }) => (
          <NavLink
            key={path}
            to={path}
            end
            onClick={onNavigate}
            className={({ isActive }) =>
              `admin-focus group flex min-h-12 items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition-colors ${isActive ? "bg-cyan-600 text-white" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"}`
            }
          >
            {({ isActive }) => (
              <>
                <Icon
                  className={`h-5 w-5 shrink-0 ${isActive ? "text-white" : "text-slate-400 group-hover:text-slate-700"}`}
                  strokeWidth={1.7}
                  aria-hidden="true"
                />
                <span className="flex-1">{label}</span>
                {isActive && (
                  <ChevronRight
                    className="h-4 w-4 text-white/70"
                    aria-hidden="true"
                  />
                )}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="mt-6 shrink-0 border-t border-slate-200 pt-4">
        <Link
          to="/"
          onClick={onNavigate}
          className="admin-focus flex min-h-11 items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" /> TechMarket
        </Link>
        <Dropdown
          trigger={["click"]}
          placement="topLeft"
          open={accountMenuOpen}
          onOpenChange={setAccountMenuOpen}
          menu={{
            items: [
              {
                key: "logout",
                label: "Đăng xuất",
                icon: <LogOut className="h-4 w-4" aria-hidden="true" />,
                danger: true,
                className: "cursor-pointer",
                onClick: handleLogout,
              },
            ],
          }}
        >
          <button
            type="button"
            aria-label="Menu tài khoản quản trị"
            aria-haspopup="menu"
            aria-expanded={accountMenuOpen}
            className="admin-focus mt-4 flex w-full min-w-0 cursor-pointer items-center gap-3 rounded-xl p-3 text-left transition-colors hover:bg-slate-100"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border border-slate-200 bg-slate-100 text-sm font-semibold text-slate-700">
              {user?.avatarUrl ? (
                <img
                  src={user.avatarUrl}
                  alt=""
                  className="h-full w-full object-cover"
                />
              ) : (
                user?.fullName?.charAt(0).toUpperCase() || "A"
              )}
            </span>
            <span className="min-w-0 flex-1">
              <span
                className="block truncate text-sm font-semibold text-slate-900"
                title={user?.fullName}
              >
                {user?.fullName || "Quản trị viên"}
              </span>
              <span
                className="mt-0.5 block truncate text-xs text-slate-500"
                title={user?.email}
              >
                {user?.email || "Quản trị viên"}
              </span>
            </span>
          </button>
        </Dropdown>
      </div>
    </div>
  );
}
