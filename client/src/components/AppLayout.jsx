import { useState } from 'react';
import { Link, Outlet, useNavigate } from 'react-router-dom';
import { useSession } from '../auth/SessionProvider.jsx';
import ProjectName from './ProjectName.jsx';

// The frame around every product screen: a top bar with the wordmark, the
// path to where the user is (Projects / project name), the signed-in email,
// and the Log out button.
export default function AppLayout() {
  const { user } = useSession();
  const navigate = useNavigate();

  // The open project, set by the workspace page: { title, onRename } or null.
  const [project, setProject] = useState(null);

  function handleLogout() {
    // /logout ends the session and then lands on "/". See auth/LogoutPage.jsx.
    navigate('/logout', { replace: true });
  }

  return (
    <div className="flex min-h-screen flex-col lg:h-screen">
      <header className="app-header shrink-0">
        <div className="app-header-row">
          <nav aria-label="Location" className="flex min-w-0 items-center gap-4">
            <Link to="/app/jobs" className="wordmark shrink-0">
              WillDo
            </Link>
            <Link to="/app/jobs" className="shrink-0 hover:underline">
              Projects
            </Link>
            {project && (
              <>
                <span aria-hidden="true">/</span>
                <ProjectName key={project.title} title={project.title} onRename={project.onRename} />
              </>
            )}
          </nav>
          <div className="ml-auto flex shrink-0 items-center gap-4">
            <span className="hidden text-sm sm:inline">{user?.email}</span>
            <button
              type="button"
              data-testid="logout-button"
              onClick={handleLogout}
              className="btn btn-small"
            >
              Log out
            </button>
          </div>
        </div>
      </header>
      <main className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        <Outlet context={{ setHeaderProject: setProject }} />
      </main>
    </div>
  );
}
