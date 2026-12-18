import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { getToken } from '../api/http';
import { useAuth } from '../auth/useAuth';

/** Where someone with a temporary password has to go before anything else. */
export const CHOOSE_PASSWORD_PATH = '/choose-password';

export function RequireAuth() {
  const { isAuthenticated, loading, currentUser } = useAuth();
  const location = useLocation();

  if (loading) {
    return getToken() ? <Outlet /> : null;
  }
  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }
  // The API refuses everything else until they choose their own password (M17).
  if (currentUser?.mustChangePassword && location.pathname !== CHOOSE_PASSWORD_PATH) {
    return <Navigate to={CHOOSE_PASSWORD_PATH} replace state={{ from: location }} />;
  }
  return <Outlet />;
}
