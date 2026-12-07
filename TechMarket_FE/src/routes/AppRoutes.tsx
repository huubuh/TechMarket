import { lazy, Suspense } from 'react';
import { Link, Route, Routes } from 'react-router-dom';
import AppLayout from '@/layouts/AppLayout';
import PublicLayout from '@/layouts/PublicLayout';
import AccountAreaLayout from '@/layouts/AccountAreaLayout';
import NotFoundPage from './NotFoundPage';
import ProtectedRoute from './ProtectedRoute';
import FavoriteNotice from '@/features/favorite/components/FavoriteNotice';
import AuthModal from '@/features/auth/components/AuthModal';

const AdminPage = lazy(() => import('@/features/admin/pages/AdminPage'));
const AdminLayout = lazy(() => import('@/layouts/AdminLayout'));
const SellerCenterLayout = lazy(() => import('@/layouts/SellerCenterLayout'));
const ShopManagementPage = lazy(() => import('@/features/shop/pages/ShopManagementPage'));
const AdminUsersPage = lazy(() => import('@/features/admin/pages/AdminUsersPage'));
const AdminSellersPage = lazy(() => import('@/features/admin/pages/AdminSellersPage'));
const AdminListingsPage = lazy(() => import('@/features/admin/pages/AdminListingsPage'));
const AdminCategoriesPage = lazy(() => import('@/features/admin/pages/AdminCategoriesPage'));
const AdminCommunityPage = lazy(() => import('@/features/admin/pages/AdminCommunityPage'));
const AdminReportsPage = lazy(() => import('@/features/admin/pages/AdminReportsPage'));
const AdminRefundsPage = lazy(() => import('@/features/admin/pages/AdminRefundsPage'));
const ChatPage = lazy(() => import('@/features/chat/pages/ChatPage'));
const CommunityPage = lazy(() => import('@/features/community/pages/CommunityPage'));
const CommunityThreadPage = lazy(
  () => import('@/features/community/pages/CommunityThreadPage'),
);
const PublicProfilePage = lazy(() => import('@/features/auth/pages/PublicProfilePage'));
const CreateListingPage = lazy(() => import('@/features/listing/pages/CreateListingPage'));
const EditListingPage = lazy(() => import('@/features/listing/pages/EditListingPage'));
const HomePage = lazy(() => import('@/features/listing/pages/HomePage'));
const ListingDetailPage = lazy(() => import('@/features/listing/pages/ListingDetailPage'));
const ListingsPage = lazy(() => import('@/features/listing/pages/ListingsPage'));
const MapPage = lazy(() => import('@/features/listing/pages/MapPage'));
const PcBuilderPage = lazy(() => import('@/features/ai/pages/PcBuilderPage'));
const SellerRegisterPage = lazy(() => import('@/features/shop/pages/SellerRegisterPage'));
const MyListingsPage = lazy(() => import('@/features/listing/pages/MyListingsPage'));
const LegacyShopRoute = lazy(() => import('@/features/shop/pages/LegacyShopRoute'));
const ShopDetailPage = lazy(() => import('@/features/shop/pages/ShopDetailPage'));
const ShopsPage = lazy(() => import('@/features/shop/pages/ShopsPage'));
const OrdersPage = lazy(() => import('@/features/order/pages/OrdersPage'));
const SellerDashboardPage = lazy(() => import('@/features/order/pages/SellerDashboardPage'));
const PaymentReturnPage = lazy(() => import('@/features/order/pages/PaymentReturnPage'));
const FavoritesPage = lazy(() => import('@/features/favorite/pages/FavoritesPage'));
const CartPage = lazy(() => import('@/features/cart/pages/CartPage'));
const MyReportsPage = lazy(() => import('@/features/report/pages/MyReportsPage'));
const NotificationsPage = lazy(() => import('@/features/notification/pages/NotificationsPage'));

export default function AppRoutes() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center text-sm font-semibold text-slate-500">
          Đang tải trang...
        </div>
      }
    >
      <Routes>
      <Route element={<PublicLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/community" element={<CommunityPage />} />
        <Route path="/community/thread/:id" element={<CommunityThreadPage />} />
        <Route path="/listings" element={<ListingsPage />} />
        <Route path="/listings/:id" element={<ListingDetailPage />} />
        <Route path="/pc-builder" element={<PcBuilderPage />} />
        <Route path="/map" element={<MapPage />} />
        <Route path="/shops" element={<ShopsPage />} />
        <Route path="/shops/:id" element={<ShopDetailPage />} />
        <Route path="/users/:id" element={<PublicProfilePage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route path="/seller-center" element={<SellerCenterLayout />}>
          <Route index element={<SellerDashboardPage />} />
          <Route path="listings" element={<MyListingsPage />} />
          <Route path="listings/create" element={<CreateListingPage />} />
          <Route path="orders" element={<OrdersPage mode="sold" />} />
          <Route path="profile" element={<ShopManagementPage />} />
          <Route path="*" element={<p className="text-sm text-slate-500">Không tìm thấy trang. <Link to="/seller-center" className="font-semibold text-cyan-700 underline">Về Tổng quan cửa hàng</Link></p>} />
        </Route>
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<AdminPage />} />
          <Route path="users" element={<AdminUsersPage />} />
          <Route path="sellers" element={<AdminSellersPage />} />
          <Route path="listings" element={<AdminListingsPage />} />
          <Route path="categories" element={<AdminCategoriesPage />} />
          <Route path="community" element={<AdminCommunityPage />} />
          <Route path="reports" element={<AdminReportsPage />} />
          <Route path="refunds" element={<AdminRefundsPage />} />
          <Route path="*" element={<p className="text-sm text-slate-500">Không tìm thấy trang quản trị. <Link to="/admin" className="font-semibold text-cyan-700 underline">Về Tổng quan</Link></p>} />
        </Route>
        <Route element={<PublicLayout fullScreen />}>
          <Route path="/chat" element={<ChatPage />} />
        </Route>
        <Route element={<AppLayout />}>
          <Route path="/cart" element={<CartPage />} />
          <Route path="/notifications" element={<NotificationsPage />} />
          <Route path="/favorites" element={<FavoritesPage />} />
          <Route path="/my/reports" element={<MyReportsPage />} />
          <Route path="/listings/create" element={<CreateListingPage />} />
          <Route path="/payment/vnpay-return" element={<PaymentReturnPage />} />
          <Route path="/listings/:id/edit" element={<EditListingPage />} />
          <Route path="/seller/register" element={<SellerRegisterPage />} />
          {/* Giữ layout tài khoản khi đổi tab giao dịch cá nhân. */}
          <Route element={<AccountAreaLayout />}>
            <Route path="/my/listings" element={<MyListingsPage />} />
            <Route path="/my/orders" element={<OrdersPage mode="bought" />} />
            <Route path="/my/sales" element={<OrdersPage mode="sold" />} />
            <Route path="/my/sales/dashboard" element={<SellerDashboardPage />} />
          </Route>
          <Route path="/shop/manage" element={<LegacyShopRoute destination="profile" />} />
          <Route path="/seller/dashboard" element={<LegacyShopRoute destination="listings" />} />
        </Route>
      </Route>
      </Routes>
      <FavoriteNotice />
      <AuthModal />
    </Suspense>
  );
}
