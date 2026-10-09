import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { ROUTES } from "@/config/routes";

/**
 * Guards authenticated-only routes. Unauthenticated visitors are redirected
 * to /login, preserving the originally requested location so login can
<<<<<<< Updated upstream
 * send them back afterwards. Users who have not finished onboarding are
 * sent to /onboarding first.
=======
 * send them back afterwards. New manager accounts must finish store setup
 * first.
>>>>>>> Stashed changes
 */
export function ProtectedRoute() {
  const { user, isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return null;
  }

  if (!isAuthenticated) {
    return <Navigate to={ROUTES.login} state={{ from: location }} replace />;
  }

<<<<<<< Updated upstream
  // New sign-ups must finish onboarding before reaching the rest of the app.
  if (user?.onboardingCompleted === false && location.pathname !== ROUTES.onboarding) {
    return <Navigate to={ROUTES.onboarding} replace />;
=======
  if (user?.storeSetupCompleted === false && location.pathname !== ROUTES.storeSetup) {
    return <Navigate to={ROUTES.storeSetup} replace />;
>>>>>>> Stashed changes
  }

  return <Outlet />;
}
