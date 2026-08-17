import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';
import AuthLayout from '../../components/layout/AuthLayout';
import InputField from '../../components/common/InputField';
import Button from '../../components/common/Button';
import { ROUTES, ROLES } from '../../utils/constants';
import { getDashboardRoute } from '../../utils/routes';

function RegisterPage() {
  const navigate = useNavigate();
  const { register, isLoading, error } = useAuth();

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: ROLES.PATIENT,
  });

  const [validationError, setValidationError] = useState(null);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
    setValidationError(null);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (form.password !== form.confirmPassword) {
      setValidationError('Passwords do not match');
      return;
    }

    try {
      // We send only the fields the service needs.
      const user = await register({
        fullName: form.fullName,
        email: form.email,
        password: form.password,
        role: form.role,
      });
      navigate(getDashboardRoute(user.role), { replace: true });
    } catch {
      // AuthContext already stores the server-side error.
    }
  };

  const displayedError = validationError || error;

  return (
    <AuthLayout title="Create an account" subtitle="Join Mini SHealth today">
      <form onSubmit={handleSubmit}>
        <InputField
          label="Full name"
          id="fullName"
          name="fullName"
          value={form.fullName}
          onChange={handleChange}
          placeholder="Dr. Jane Doe"
          required
        />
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
        <InputField
          label="Confirm password"
          id="confirmPassword"
          type="password"
          name="confirmPassword"
          value={form.confirmPassword}
          onChange={handleChange}
          placeholder="••••••••"
          required
        />

        <div className="input-field">
          <label htmlFor="role" className="input-field__label">
            I am a
          </label>
          <select
            id="role"
            name="role"
            value={form.role}
            onChange={handleChange}
            className="input-field__input"
            required
          >
            <option value={ROLES.PATIENT}>Patient</option>
            <option value={ROLES.DOCTOR}>Doctor</option>
            <option value={ROLES.RADIOLOGIST}>Radiologist</option>
            <option value={ROLES.ADMIN}>Admin</option>
          </select>
        </div>

        {displayedError && <p className="form-error">{displayedError}</p>}

        <Button type="submit" disabled={isLoading}>
          {isLoading ? 'Creating account...' : 'Create account'}
        </Button>
      </form>

      <p className="auth-switch">
        Already have an account? <Link to={ROUTES.LOGIN}>Log in</Link>
      </p>
    </AuthLayout>
  );
}

export default RegisterPage;
