import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { ROUTES } from "@/config/routes";

/**
 * Guards authenticated-only routes. Unauthenticated visitors are redirected
 * to /login, preserving the originally requested location so login can
 * send them back afterwards. Users who have not finished onboarding are
 * sent to /onboarding first.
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

  // Customers use the mobile app; the web has nothing for them.
  if (user?.role === "CUSTOMER") {
    return <Navigate to={ROUTES.customerNotice} replace />;
  }

  // New sign-ups must finish onboarding before reaching the rest of the app.
  if (user?.onboardingCompleted === false && location.pathname !== ROUTES.onboarding) {
    return <Navigate to={ROUTES.onboarding} replace />;
  }

  return <Outlet />;
}
