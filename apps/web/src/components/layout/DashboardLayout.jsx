import { Link, useLocation, Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import { ROUTES, ROLES } from '../../utils/constants';
import { APP_NAME } from '../../utils/constants';
import { getDashboardRoute, getStudiesRoute } from '../../utils/routes';
import { Button } from '../../components/common';
import './DashboardLayout.css';

function DashboardLayout() {
  const { user, logout } = useAuth();
  const location = useLocation();

  // If no user is available, redirect immediately. ProtectedRoute usually catches this,
  // this guard makes the layout safe if used independently in tests.
  if (!user) {
    return <Navigate to={ROUTES.LOGIN} state={{ from: location }} replace />;
  }

  const dashboardPath = getDashboardRoute(user.role);
  const studiesPath = getStudiesRoute(user.role);

  const baseNav = [
    { label: 'Dashboard', to: dashboardPath },
    { label: 'Studies', to: studiesPath },
  ];

  const roleNavItems = {
    [ROLES.PATIENT]: [
      ...baseNav,
      { label: 'My Appointments', to: ROUTES.PATIENT_APPOINTMENTS },
      { label: 'My Records', to: ROUTES.PATIENT_RECORDS },
      { label: 'Find a Doctor', to: ROUTES.DOCTORS },
    ],
    [ROLES.DOCTOR]: [
      ...baseNav,
      { label: 'Appointments', to: ROUTES.DOCTOR_APPOINTMENTS },
      { label: 'My Patients', to: ROUTES.DOCTOR_RECORDS },
      { label: 'AI Study', to: ROUTES.DOCTOR_STUDY },
    ],
    [ROLES.RADIOLOGIST]: [
      { label: 'Studies', to: studiesPath },
      { label: 'Work Queue', to: ROUTES.RADIOLOGIST_WORK_QUEUE },
    ],
    [ROLES.ADMIN]: [
      { label: 'Studies', to: studiesPath },
      { label: 'Assignments', to: ROUTES.ADMIN_ASSIGNMENTS_DASHBOARD },
    ],
  };

  const navItems = roleNavItems[user.role] || baseNav;

  // A link is active if the current path starts with the link path, or matches exactly.
  // This keeps parent links highlighted when viewing nested pages like /doctors/:id.
  function isActive(path) {
    return location.pathname === path || location.pathname.startsWith(`${path}/`);
  }

  const handleLogout = async () => {
    await logout();
    // ProtectedRoute will redirect to login automatically after logout.
  };

  return (
    <div className="dashboard-layout">
      <aside className="dashboard-layout__sidebar">
        <Link to={dashboardPath} className="dashboard-layout__brand">
          {APP_NAME}
        </Link>
        <nav className="dashboard-layout__nav" aria-label="Main navigation">
          <ul>
            {navItems.map((item) => (
              <li key={item.to}>
                <Link
                  to={item.to}
                  className={
                    isActive(item.to)
                      ? 'dashboard-layout__link dashboard-layout__link--active'
                      : 'dashboard-layout__link'
                  }
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </aside>

      <div className="dashboard-layout__main">
        <header className="dashboard-layout__header">
          <div className="dashboard-layout__user">
            <span>{user.fullName}</span>
            <span className="dashboard-layout__role">{user.role}</span>
          </div>
          <Button variant="secondary" onClick={handleLogout}>
            Log out
          </Button>
        </header>

        <main className="dashboard-layout__content">
          {/* Outlet renders the matched dashboard page. */}
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default DashboardLayout;
