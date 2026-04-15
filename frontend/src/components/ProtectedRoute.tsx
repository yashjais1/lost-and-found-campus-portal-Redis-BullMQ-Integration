import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import type { Role } from '../types';

type ProtectedRouteProps = {
  roles?: Role[];
};

export function ProtectedRoute({ roles }: ProtectedRouteProps) {
  const { user, loading } = useAuth();

  if (loading) {
    return <div className="state-panel"><p>Loading your access rights...</p></div>;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (roles && !roles.includes(user.role)) {
    return <Navigate to={user.role === 'USER' ? '/dashboard' : '/admin'} replace />;
  }

  return <Outlet />;
}
