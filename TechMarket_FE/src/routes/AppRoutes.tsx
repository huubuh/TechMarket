import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import AppLayout from '@/layouts/AppLayout';
import PublicLayout from '@/layouts/PublicLayout';
import NotFoundPage from './NotFoundPage';
import ProtectedRoute from './ProtectedRoute';
import RoleRoute from './RoleRoute';

const AdminPage = lazy(() => import('@/features/admin/pages/AdminPage'));
const ChatPage = lazy(() => import('@/features/chat/pages/ChatPage'));
const CommunityPage = lazy(() => import('@/features/community/pages/CommunityPage'));
const CommunityThreadPage = lazy(
  () => import('@/features/community/pages/CommunityThreadPage'),
);
const ForgotPasswordPage = lazy(() => import('@/features/auth/pages/ForgotPasswordPage'));
const LoginPage = lazy(() => import('@/features/auth/pages/LoginPage'));
const ProfilePage = lazy(() => import('@/features/auth/pages/ProfilePage'));
const PublicProfilePage = lazy(() => import('@/features/auth/pages/PublicProfilePage'));
const RegisterPage = lazy(() => import('@/features/auth/pages/RegisterPage'));
const VerifyEmailPage = lazy(() => import('@/features/auth/pages/VerifyEmailPage'));
const CreateListingPage = lazy(() => import('@/features/listing/pages/CreateListingPage'));
const EditListingPage = lazy(() => import('@/features/listing/pages/EditListingPage'));
const HomePage = lazy(() => import('@/features/listing/pages/HomePage'));
const ListingDetailPage = lazy(() => import('@/features/listing/pages/ListingDetailPage'));
const ListingsPage = lazy(() => import('@/features/listing/pages/ListingsPage'));
const MapPage = lazy(() => import('@/features/listing/pages/MapPage'));
const SellerRegisterPage = lazy(() => import('@/features/seller/pages/SellerRegisterPage'));
const SellerDashboardPage = lazy(() => import('@/features/seller/pages/SellerDashboardPage'));
const ShopDetailPage = lazy(() => import('@/features/seller/pages/ShopDetailPage'));
const ShopsPage = lazy(() => import('@/features/seller/pages/ShopsPage'));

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
        <Route path="/map" element={<MapPage />} />
        <Route path="/shops" element={<ShopsPage />} />
        <Route path="/shops/:id" element={<ShopDetailPage />} />
        <Route path="/users/:id" element={<PublicProfilePage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>

      <Route element={<PublicLayout minimal />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/verify-email" element={<VerifyEmailPage />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route element={<PublicLayout fullScreen />}>
          <Route path="/chat" element={<ChatPage />} />
        </Route>
        <Route element={<AppLayout />}>
          <Route path="/listings/create" element={<CreateListingPage />} />
          <Route path="/listings/:id/edit" element={<EditListingPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/seller/register" element={<SellerRegisterPage />} />
          <Route element={<RoleRoute roles={['SELLER', 'ADMIN']} />}>
            <Route path="/seller/dashboard" element={<SellerDashboardPage />} />
          </Route>
          {/* AdminPage performs a fresh server-side role check so a role changed
              in the database is reflected without requiring a backend change. */}
          <Route path="/admin" element={<AdminPage />} />
        </Route>
      </Route>
      </Routes>
    </Suspense>
  );
}
