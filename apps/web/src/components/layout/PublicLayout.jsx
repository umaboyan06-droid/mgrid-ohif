import { Link, Outlet } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import Button from '../common/Button';
import { APP_NAME, ROUTES } from '../../utils/constants';
import { getDashboardRoute } from '../../utils/routes';
import './PublicLayout.css';

function PublicLayout() {
  const { user, isAuthenticated, logout } = useAuth();

  return (
    <>
      <header className="public-header">
        <nav className="public-header__nav" aria-label="Public navigation">
          <Link to={ROUTES.HOME} className="public-header__brand">
            {APP_NAME}
          </Link>

          <div className="public-header__actions">
            {isAuthenticated ? (
              <>
                <Link to={getDashboardRoute(user.role)} className="public-header__link">
                  Dashboard
                </Link>
                <Button variant="secondary" onClick={logout}>
                  Log out
                </Button>
              </>
            ) : (
              <>
                <Link to={ROUTES.LOGIN} className="public-header__link">
                  Log in
                </Link>
                <Link to={ROUTES.REGISTER}>
                  <Button>Get started</Button>
                </Link>
              </>
            )}
          </div>
        </nav>
      </header>

      <main className="public-main">
        <Outlet />
      </main>
    </>
  );
}

export default PublicLayout;
