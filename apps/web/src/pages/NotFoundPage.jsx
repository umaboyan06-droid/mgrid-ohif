import { Link } from 'react-router-dom';
import { ROUTES } from '../utils/constants';

function NotFoundPage() {
  return (
    <div className="home-page">
      <h1>Page not found</h1>
      <p>The page you are looking for does not exist.</p>
      <Link to={ROUTES.HOME}>Go home</Link>
    </div>
  );
}

export default NotFoundPage;
