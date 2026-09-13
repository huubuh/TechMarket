import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '@/app/hooks';
import { normalizeUserRole, type User } from '@/features/auth/types';

interface RoleRouteProps {
  roles: User['role'][];
}

export default function RoleRoute({ roles }: RoleRouteProps) {
  const { user } = useAuth();
  const role = normalizeUserRole(user?.role);
  return user && role && roles.includes(role) ? <Outlet /> : <Navigate to="/" replace />;
}
