import { Suspense, useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, ExternalLink, Loader2, Menu, Plus, Store } from "lucide-react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { Button, Drawer } from "@/components/ui/antd";
import ScrollToTop from "@/components/ui/ScrollToTop";
import { useAuthStore } from "@/features/auth/authStore";
import { useActiveIdentityStore } from "@/features/identity/activeIdentityStore";
import { shopService } from "@/features/shop/services/shopService";
import { shopQueryKeys } from "@/features/shop/queryKeys";
import type { ShopData } from "@/features/shop/types";
import SellerCenterSidebar from "@/features/shop/components/SellerCenterSidebar";
import { sellerCenterNavigation } from "@/features/shop/config/sellerCenterNavigation";

export default function SellerCenterLayout() {
  const { pathname } = useLocation();
  const user = useAuthStore((state) => state.user);
  const scope = useActiveIdentityStore((state) => state.scope);
  const setScope = useActiveIdentityStore((state) => state.setScope);
  const [menuOpen, setMenuOpen] = useState(false);

  const shopQuery = useQuery({
    queryKey: shopQueryKeys.shop(user?.id ?? "anonymous"),
    enabled: Boolean(user?.id),
    queryFn: async () => {
      const response = await shopService.getMyShop<ShopData>();
      return response.success ? response.data ?? null : null;
    },
    retry: false,
  });

  const shop = shopQuery.data ?? null;

  // Tự động kích hoạt chế độ SHOP khi bước vào Kênh Cửa hàng.
  useEffect(() => {
    if (shop && scope !== "SHOP") {
      setScope("SHOP");
    }
  }, [shop, scope, setScope]);

  const currentPage = sellerCenterNavigation.find((item) => item.path === pathname);

  if (shopQuery.isPending) {
    return (
      <div
        className="flex min-h-screen items-center justify-center gap-3 bg-slate-50 p-6 text-sm text-slate-500"
        role="status"
      >
        <Loader2 className="h-5 w-5 animate-spin text-cyan-600" />
        Đang mở Kênh Cửa hàng...
      </div>
    );
  }

  if (!shop) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <div className="max-w-md space-y-5 rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-cyan-50 text-cyan-600">
            <Store className="h-7 w-7" aria-hidden="true" />
          </div>
          <div className="space-y-2">
            <h1 className="text-xl font-bold text-slate-900">
              Bạn chưa có Cửa hàng trên TechMarket
            </h1>
            <p className="text-sm leading-6 text-slate-500">
              Đăng ký mở cửa hàng để sử dụng Kênh Cửa hàng chuyên nghiệp với quản lý tồn kho, đơn hàng và biểu đồ doanh thu riêng.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-2.5">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <ArrowLeft className="h-4 w-4" />
              Về TechMarket
            </Link>
            <Link
              to="/seller/register"
              className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-cyan-700"
            >
              <Store className="h-4 w-4" />
              Đăng ký mở cửa hàng
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <ScrollToTop />

      {/* Desktop Left Sidebar */}
      <aside className="fixed bottom-4 left-6 top-4 z-30 hidden w-64 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm lg:block">
        <SellerCenterSidebar shop={shop} />
      </aside>

      {/* Mobile Top Bar */}
      <div className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 lg:hidden">
        <Link to="/seller-center" className="rounded-lg text-base font-bold text-slate-900">
          {shop.shopName}
          <span className="font-normal text-slate-400"> / Kênh Cửa hàng</span>
        </Link>
        <Button
          type="text"
          icon={<Menu className="h-5 w-5" />}
          aria-label="Mở menu Kênh Cửa hàng"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen(true)}
        />
      </div>

      {/* Mobile Drawer */}
      <Drawer
        title="Kênh Cửa hàng"
        placement="left"
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        size={288}
        className="lg:hidden"
      >
        <SellerCenterSidebar shop={shop} onNavigate={() => setMenuOpen(false)} />
      </Drawer>

      {/* Main Content */}
      <main
        id="seller-center-content"
        className="min-w-0 px-4 pb-10 pt-6 sm:px-6 lg:pl-80 lg:pr-8 lg:pt-8 xl:pr-10"
      >
        <div className="mx-auto w-full max-w-screen-2xl space-y-6">
          <header className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                {currentPage?.title || "Kênh Cửa hàng"}
              </h1>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Link
                to={`/shops/${shop.id}`}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                Xem gian hàng
              </Link>
              {pathname !== "/seller-center/listings/create" && (
                <Link
                  to="/seller-center/listings/create"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-slate-800"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Đăng sản phẩm mới
                </Link>
              )}
            </div>
          </header>

          <Suspense
            fallback={
              <div
                role="status"
                className="flex min-h-40 items-center justify-center gap-2 text-sm text-slate-500"
              >
                <Loader2 className="h-5 w-5 animate-spin text-cyan-600" />
                Đang tải...
              </div>
            }
          >
            <Outlet />
          </Suspense>
        </div>
      </main>
    </div>
  );
}
