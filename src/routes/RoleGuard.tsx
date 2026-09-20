import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { ROUTES } from "@/config/routes";
import type { UserRole } from "@/types";

interface RoleGuardProps {
  allowedRoles: UserRole[];
}

/**
 * Restricts a route subtree to specific roles. Must be nested under
 * ProtectedRoute (assumes `user` is already present). Users without
 * permission are redirected to /unauthorized rather than silently hidden.
 */
export function RoleGuard({ allowedRoles }: RoleGuardProps) {
  const { user } = useAuth();

  if (!user || !allowedRoles.includes(user.role)) {
    return <Navigate to={ROUTES.unauthorized} replace />;
  }

  return <Outlet />;
}
