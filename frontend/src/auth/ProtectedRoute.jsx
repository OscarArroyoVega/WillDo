import { Navigate } from 'react-router-dom';
import { useSession } from './SessionProvider.jsx';

// Wraps product screens. Visitors without a session are sent to /login.
export default function ProtectedRoute({ children }) {
  const { session, loading } = useSession();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-neutral-500">
        Loading…
      </div>
    );
  }

  if (!session) return <Navigate to="/login" replace />;

  return children;
}
