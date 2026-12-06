import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { ROUTES, postLoginPath, type RedirectState } from "@/config/routes";

/**
 * Wraps guest-only routes (login/register/forgot-password). Already
 * authenticated users are redirected away instead of seeing the auth forms
 * again: back to the page ProtectedRoute bounced them from (`state.from`),
 * or to their dashboard.
 *
 * This is the only place that navigates after a successful login. Login.tsx
 * must not navigate itself: React Router v7 runs navigations in a transition,
 * so the user-state render here would win the race and override it.
 */
export function PublicRoute() {
  const { user, isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return null;
  }

  if (isAuthenticated && user?.role === "CUSTOMER") {
    return <Navigate to={ROUTES.customerNotice} replace />;
  }

  if (isAuthenticated && user) {
    const from = (location.state as RedirectState | null)?.from;
    return <Navigate to={postLoginPath(user.role, from)} replace />;
  }

  return <Outlet />;
}
