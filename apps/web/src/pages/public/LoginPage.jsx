import { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import AuthLayout from '../../components/layout/AuthLayout';
import InputField from '../../components/common/InputField';
import Button from '../../components/common/Button';
import { ROUTES } from '../../utils/constants';
import { getDashboardRoute } from '../../utils/routes';

function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, isLoading, error } = useAuth();

  // One state object keeps related form data together.
  const [form, setForm] = useState({ email: '', password: '' });

  // A generic change handler reads the input's name attribute and updates the matching key.
  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    try {
      const user = await login(form);
      // If the user came from a protected page, send them back. Otherwise go to the role dashboard.
      const destination = location.state?.from?.pathname || getDashboardRoute(user.role);
      navigate(destination, { replace: true });
    } catch {
      // The error is already captured in the AuthContext; no extra action needed here.
    }
  };

  return (
    <AuthLayout title="Welcome back" subtitle="Log in to your account">
      <form onSubmit={handleSubmit}>
        <InputField
          label="Email"
          id="email"
          type="email"
          name="email"
          value={form.email}
          onChange={handleChange}
          placeholder="you@example.com"
          required
        />
        <InputField
          label="Password"
          id="password"
          type="password"
          name="password"
          value={form.password}
          onChange={handleChange}
          placeholder="••••••••"
          required
        />

        {error && <p className="form-error">{error}</p>}

        <Button type="submit" disabled={isLoading}>
          {isLoading ? 'Logging in...' : 'Log in'}
        </Button>
      </form>

      <p className="auth-switch">
        Don&apos;t have an account? <Link to={ROUTES.REGISTER}>Register</Link>
      </p>
    </AuthLayout>
  );
}

export default LoginPage;
