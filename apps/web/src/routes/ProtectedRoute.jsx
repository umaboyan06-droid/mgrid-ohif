import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { ROUTES } from '../utils/constants';

// ProtectedRoute blocks unauthenticated users from reaching any nested route.
// If a logged-out user tries to visit /patient/dashboard, they are sent to /login.
// The attempted location is saved so we can redirect back after login.
function ProtectedRoute() {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return <div className="loading">Loading session...</div>;
  }

  if (!isAuthenticated) {
    return (
      <Navigate
        to={ROUTES.LOGIN}
        state={{ from: location }}
        replace
      />
    );
  }

  // Outlet renders the matched child route (page or another guard).
  return <Outlet />;
}

export default ProtectedRoute;
