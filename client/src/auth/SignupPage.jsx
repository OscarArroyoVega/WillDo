import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useSession } from './SessionProvider.jsx';
import AuthCard, { authButtonClass, authInputClass } from './AuthCard.jsx';

export default function SignupPage() {
  const { session, loading, signUp } = useSession();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Already signed in: go straight to the product.
  if (!loading && session) return <Navigate to="/app/jobs" replace />;

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setNotice('');
    setSubmitting(true);
    try {
      const data = await signUp(email, password);
      if (data.session) {
        navigate('/app/jobs', { replace: true });
        return;
      }
      // Supabase returns no session when the project requires email confirmation.
      setNotice('Account created. Check your email to confirm it, then log in.');
    } catch (err) {
      setError(err.message);
    }
    setSubmitting(false);
  }

  return (
    <AuthCard title="Sign up" subtitle="Create an account to start your first project.">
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
            autoComplete="new-password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className={authInputClass}
          />
          <span className="mt-1 block text-xs font-normal text-neutral-500">
            At least 6 characters.
          </span>
        </label>
        {error && (
          <p role="alert" data-testid="auth-error" className="text-sm text-red-600">
            {error}
          </p>
        )}
        {notice && (
          <p role="status" data-testid="auth-notice" className="text-sm text-neutral-700">
            {notice}
          </p>
        )}
        <button
          type="submit"
          data-testid="signup-button"
          disabled={submitting}
          className={authButtonClass}
        >
          Sign up
        </button>
      </form>
      <p className="mt-6 text-center text-sm text-neutral-600">
        Already have an account?{' '}
        <Link to="/login" data-testid="go-to-login" className="font-medium text-indigo-600 hover:underline">
          Log in
        </Link>
      </p>
    </AuthCard>
  );
}
