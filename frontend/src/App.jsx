import { Navigate, Route, Routes } from 'react-router-dom';
import LandingPage from './marketing/LandingPage.jsx';
import LoginPage from './auth/LoginPage.jsx';
import SignupPage from './auth/SignupPage.jsx';
import LogoutPage from './auth/LogoutPage.jsx';
import ProtectedRoute from './auth/ProtectedRoute.jsx';
import AppLayout from './components/AppLayout.jsx';
import JobsPage from './pages/JobsPage.jsx';
import JobWorkspacePage from './pages/JobWorkspacePage.jsx';

export default function App() {
  return (
    <Routes>
      {/* Public pages */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/signup" element={<SignupPage />} />
      {/* Ends the session, then goes to "/". Reached from the Log out button. */}
      <Route path="/logout" element={<LogoutPage />} />

      {/* Product pages: signed-in users only */}
      <Route
        path="/app"
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/app/jobs" replace />} />
        <Route path="jobs" element={<JobsPage />} />
        <Route path="jobs/:id" element={<JobWorkspacePage />} />
        <Route path="*" element={<Navigate to="/app/jobs" replace />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
