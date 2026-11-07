import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { ROUTES, dashboardPathForRole } from "@/config/routes";

/**
 * Wraps guest-only routes (login/register/forgot-password). Already
 * authenticated users are redirected straight to the dashboard instead of
 * seeing the auth forms again.
 */
export function PublicRoute() {
  const { user, isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return null;
  }

  if (isAuthenticated && user?.role === "CUSTOMER") {
    return <Navigate to={ROUTES.customerNotice} replace />;
  }

  if (isAuthenticated && user) {
    return <Navigate to={dashboardPathForRole(user.role)} replace />;
  }

  return <Outlet />;
}
