import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSession } from './SessionProvider.jsx';

// A short stop on the way out. The Log out button sends the user here,
// this page ends the Supabase session, then moves on to the landing page.
// Doing it on a public page means the address only becomes "/" once the
// session is really gone, and no protected screen bounces to /login first.
export default function LogoutPage() {
  const { signOut } = useSession();
  const navigate = useNavigate();

  useEffect(() => {
    signOut().finally(() => navigate('/', { replace: true }));
    // Runs once when the page opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="flex min-h-screen items-center justify-center text-sm text-neutral-500">
      Logging out…
    </div>
  );
}
