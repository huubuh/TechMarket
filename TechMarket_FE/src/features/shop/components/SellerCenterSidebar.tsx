import {
  ArrowLeft,
  ExternalLink,
  MessageCircle,
  ShieldCheck,
  Store,
} from "lucide-react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useActiveIdentityStore } from "@/features/identity/activeIdentityStore";
import type { ShopData } from "../types";
import { sellerCenterNavigation } from "../config/sellerCenterNavigation";

interface SellerCenterSidebarProps {
  shop: ShopData;
  onNavigate?: () => void;
}

export default function SellerCenterSidebar({
  shop,
  onNavigate,
}: SellerCenterSidebarProps) {
  const navigate = useNavigate();
  const setScope = useActiveIdentityStore((state) => state.setScope);

  const handleBackToMarketplace = () => {
    onNavigate?.();
    setScope("PERSONAL");
    navigate("/");
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      {/* Brand + Seller Center tag */}
      <Link
        to="/seller-center"
        onClick={onNavigate}
        aria-label="TechMarket — Kênh Cửa hàng"
        className="flex items-center justify-center rounded-xl px-1 py-1"
      >
        <img
          src="/TechMarket.svg"
          alt="TechMarket"
          width={257}
          height={56}
          className="h-auto w-40 max-w-full object-contain"
        />
      </Link>

      {/* Shop Identity Card */}
      <div className="mt-3 flex items-center gap-2.5 rounded-2xl border border-lavender-200 bg-lavender-100/50 p-2.5">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-lavender-200 text-sm font-bold text-lavender-900">
          {shop.avatarUrl ? (
            <img
              src={shop.avatarUrl}
              alt={shop.shopName}
              className="h-full w-full object-cover"
            />
          ) : (
            <Store className="h-5 w-5" aria-hidden="true" />
          )}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-bold text-slate-900" title={shop.shopName}>
            {shop.shopName}
          </p>
          <p className="mt-0.5 flex items-center gap-1 text-[11px] font-medium text-sage-900">
            <ShieldCheck className="h-3 w-3 shrink-0" aria-hidden="true" />
            {shop.status === "SUSPENDED" ? "Đang tạm ngưng" : "Kênh Cửa hàng"}
          </p>
        </div>
      </div>

      {/* Main Navigation */}
      <nav
        aria-label="Điều hướng Kênh Cửa hàng"
        className="mt-4 flex-1 space-y-1 overflow-y-auto px-1"
      >
        {sellerCenterNavigation.map(({ path, label, icon: Icon, end }) => (
          <NavLink
            key={path}
            to={path}
            end={end}
            onClick={onNavigate}
            className={({ isActive }) =>
              `group flex min-h-10 items-center gap-3 rounded-xl px-3.5 py-2 text-sm font-medium transition-colors ${
                isActive
                  ? "bg-slate-900 text-white"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`
            }
          >
            {({ isActive }) => (
              <>
                <Icon
                  className={`h-4.5 w-4.5 shrink-0 ${
                    isActive
                      ? "text-white"
                      : "text-slate-400 group-hover:text-slate-700"
                  }`}
                  strokeWidth={1.8}
                  aria-hidden="true"
                />
                <span className="flex-1 truncate">{label}</span>
              </>
            )}
          </NavLink>
        ))}

        <div className="my-2 border-t border-slate-100 pt-2">
          <Link
            to="/chat"
            onClick={() => {
              setScope("SHOP");
              onNavigate?.();
            }}
            className="flex min-h-10 items-center gap-3 rounded-xl px-3.5 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
          >
            <MessageCircle className="h-4.5 w-4.5 shrink-0 text-slate-400" aria-hidden="true" />
            <span className="flex-1 truncate">Tin nhắn cửa hàng</span>
          </Link>
          <Link
            to={`/shops/${shop.id}`}
            onClick={onNavigate}
            className="flex min-h-10 items-center gap-3 rounded-xl px-3.5 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
          >
            <ExternalLink className="h-4.5 w-4.5 shrink-0 text-slate-400" aria-hidden="true" />
            <span className="flex-1 truncate">Xem gian hàng</span>
          </Link>
        </div>
      </nav>

      {/* Footer Back to Marketplace */}
      <div className="mt-3 shrink-0 space-y-1 border-t border-slate-200 pt-3">
        <button
          type="button"
          onClick={handleBackToMarketplace}
          className="flex min-h-10 w-full items-center gap-3 rounded-xl bg-slate-100/80 px-3.5 py-2 text-left text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-200/80"
        >
          <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Về sàn (chế độ Cá nhân)</span>
        </button>
      </div>
    </div>
  );
}
