import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { ROUTES, type RedirectState } from "@/config/routes";

/**
 * Guards authenticated-only routes. Unauthenticated visitors are redirected
 * to /login, preserving the originally requested location (path, query and
 * hash) so login can send them back afterwards.
 */
export function ProtectedRoute() {
  const { user, isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return null;
  }

  const redirectState: RedirectState = {
    from: { pathname: location.pathname, search: location.search, hash: location.hash },
  };

  if (!isAuthenticated) {
    return <Navigate to={ROUTES.login} state={redirectState} replace />;
  }

  // Customers use the mobile app; the web has nothing for them.
  if (user?.role === "CUSTOMER") {
    return <Navigate to={ROUTES.customerNotice} replace />;
  }

  return <Outlet />;
}
