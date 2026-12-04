import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useSession } from './SessionProvider.jsx';
import AuthCard, { authButtonClass, authInputClass } from './AuthCard.jsx';

export default function LoginPage() {
  const { session, loading, signIn } = useSession();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Already signed in: go straight to the product.
  if (!loading && session) return <Navigate to="/app/jobs" replace />;

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await signIn(email, password);
      navigate('/app/jobs', { replace: true });
    } catch (err) {
      setError(err.message);
      setSubmitting(false);
    }
  }

  return (
    <AuthCard title="Log in" subtitle="Welcome back. Your projects are waiting.">
      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <label className="block text-sm font-medium">
          Email
          <input
            type="email"
            name="email"
            data-testid="email-input"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className={authInputClass}
          />
        </label>
        <label className="block text-sm font-medium">
          Password
          <input
            type="password"
            name="password"
            data-testid="password-input"
            autoComplete="current-password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className={authInputClass}
          />
        </label>
        {error && (
          <p role="alert" data-testid="auth-error" className="text-sm text-red-600">
            {error}
          </p>
        )}
        <button
          type="submit"
          data-testid="login-button"
          disabled={submitting}
          className={authButtonClass}
        >
          Log in
        </button>
      </form>
      <p className="mt-6 text-center text-sm text-neutral-600">
        No account yet?{' '}
        <Link to="/signup" data-testid="go-to-signup" className="font-medium text-indigo-600 hover:underline">
          Sign up
        </Link>
      </p>
    </AuthCard>
  );
}
