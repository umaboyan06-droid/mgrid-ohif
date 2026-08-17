import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { getDashboardRoute } from '../utils/routes';

// RoleRoute ensures only users with an allowed role can see the nested pages.
// If a patient somehow reaches /doctor/dashboard, they are redirected to their own dashboard.
function RoleRoute({ allowedRoles }) {
  const { user, isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return <div className="loading">Loading session...</div>;
  }

  if (!isAuthenticated || !allowedRoles.includes(user.role)) {
    const fallback = user ? getDashboardRoute(user.role) : '/';
    return <Navigate to={fallback} replace />;
  }

  return <Outlet />;
}

export default RoleRoute;
