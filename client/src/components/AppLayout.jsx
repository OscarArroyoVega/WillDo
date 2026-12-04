import { Link, Outlet, useNavigate } from 'react-router-dom';
import { useSession } from '../auth/SessionProvider.jsx';

// The frame around every product screen: top bar with the wordmark,
// a link to the jobs list, the signed-in email, and the Log out button.
export default function AppLayout() {
  const { user } = useSession();
  const navigate = useNavigate();

  function handleLogout() {
    // /logout ends the session and then lands on "/". See auth/LogoutPage.jsx.
    navigate('/logout', { replace: true });
  }

  return (
    <div className="flex min-h-screen flex-col bg-neutral-50 lg:h-screen">
      <header className="shrink-0 border-b border-neutral-200 bg-white">
        <div className="mx-auto flex h-14 max-w-[1400px] items-center justify-between gap-4 px-4">
          <div className="flex items-center gap-6">
            <Link to="/app/jobs" className="text-lg font-semibold tracking-tight">
              Jobbook
            </Link>
            <Link to="/app/jobs" className="text-sm text-neutral-600 hover:text-[#0a0a0a]">
              Jobs
            </Link>
          </div>
          <div className="flex items-center gap-4">
            <span className="hidden text-sm text-neutral-500 sm:inline">{user?.email}</span>
            <button
              type="button"
              data-testid="logout-button"
              onClick={handleLogout}
              className="rounded-md border border-neutral-300 bg-white px-3 py-1.5 text-sm font-medium hover:bg-neutral-50"
            >
              Log out
            </button>
          </div>
        </div>
      </header>
      <main className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        <Outlet />
      </main>
    </div>
  );
}
