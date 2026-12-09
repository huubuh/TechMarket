import { useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  Loader2,
  Menu,
  ShieldAlert,
} from "lucide-react";
import { Link, Outlet, useLocation } from "react-router-dom";
import { Button, Drawer } from "@/components/ui/antd";
import ScrollToTop from "@/components/ui/ScrollToTop";
import AdminSidebar from "@/features/admin/components/AdminSidebar";
import { adminNavigation } from "@/features/admin/config/adminNavigation";
import { useAdminDashboard } from "@/features/admin/hooks/useAdminDashboard";

export default function AdminLayout() {
  const workspace = useAdminDashboard();
  const { pathname } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const currentPage = adminNavigation.find((item) => item.path === pathname);

  if (!workspace.isAuthenticated) return null;
  if (workspace.adminAccess === "checking") {
    return (
      <div
        className="flex min-h-screen items-center justify-center gap-3 bg-slate-50 p-6 text-sm text-slate-500"
        role="status"
      >
        <Loader2 className="h-5 w-5 animate-spin" />
        Đang xác thực quyền quản trị...
      </div>
    );
  }
  if (workspace.adminAccess !== "allowed") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <div className="max-w-md space-y-5 rounded-[12px] border border-slate-200 bg-white p-8 text-center">
          <ShieldAlert className="mx-auto h-10 w-10 text-status-danger" />
          <h1 className="text-xl font-semibold text-slate-900">
            Truy cập bị từ chối
          </h1>
          <p className="text-sm leading-6 text-slate-500">
            Chỉ tài khoản Admin mới có quyền truy cập trang này.
            {workspace.verifiedRole &&
              ` Vai trò hiện tại: ${workspace.verifiedRole}.`}
          </p>
          <Link
            to="/"
            className="admin-focus inline-flex items-center gap-2 rounded-xl bg-cyan-600 px-4 py-3 text-sm font-medium text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            Về TechMarket
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-shell min-h-screen bg-slate-50 text-slate-900">
      <ScrollToTop />
      <a
        href="#admin-content"
        className="admin-focus sr-only z-50 rounded-xl bg-white p-3 focus:not-sr-only focus:fixed focus:left-6 focus:top-6"
      >
        Đến nội dung chính
      </a>
      <aside className="fixed bottom-6 left-6 top-6 z-30 hidden w-64 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm lg:block">
        <AdminSidebar />
      </aside>
      <div className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 lg:hidden">
        <Link
          to="/admin"
          className="admin-focus rounded-lg text-base font-bold"
        >
          TechMarket<span className="font-normal text-slate-400"> / Admin</span>
        </Link>
        <Button
          type="text"
          icon={<Menu className="h-5 w-5" />}
          aria-label="Mở menu quản trị"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen(true)}
        />
      </div>
      <Drawer
        title="Quản trị hệ thống"
        placement="left"
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        size={288}
        className="admin-shell lg:hidden"
      >
        <AdminSidebar onNavigate={() => setMenuOpen(false)} />
      </Drawer>

      <main
        id="admin-content"
        tabIndex={-1}
        className="min-w-0 px-4 pb-10 pt-6 outline-none sm:px-6 lg:pl-80 lg:pr-8 lg:pt-8 xl:pr-10"
      >
        <div className="mx-auto w-full max-w-screen-2xl">
          <header className="mb-6">
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
              {currentPage?.label || "Trang không tồn tại"}
            </h1>
          </header>
          <div className="space-y-6">
            {workspace.adminError && (
              <div
                role="alert"
                className="flex items-start gap-3 rounded-xl border border-status-warning-border bg-status-warning-soft p-4 text-sm text-status-warning-strong"
              >
                <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{workspace.adminError}</span>
              </div>
            )}
            {workspace.actionSuccess && (
              <div
                role="status"
                className="flex items-start gap-3 rounded-xl border border-status-success-border bg-status-success-soft p-4 text-sm text-status-success"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{workspace.actionSuccess}</span>
              </div>
            )}
            <Outlet context={workspace} />
          </div>
        </div>
      </main>
    </div>
  );
}
