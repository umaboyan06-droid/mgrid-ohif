import { Link } from 'react-router-dom';
import { ROUTES, APP_NAME } from '../../utils/constants';
import './AuthLayout.css';

// Layout components wrap pages and provide consistent structure.
// AuthLayout gives all public auth pages (login, register) the same card and header.
function AuthLayout({ children, title, subtitle }) {
  return (
    <div className="auth-layout">
      <div className="auth-layout__card">
        <header className="auth-layout__header">
          <Link to={ROUTES.HOME} className="auth-layout__brand">
            {APP_NAME}
          </Link>
          <h1 className="auth-layout__title">{title}</h1>
          {subtitle && <p className="auth-layout__subtitle">{subtitle}</p>}
        </header>
        {children}
      </div>
    </div>
  );
}

export default AuthLayout;
