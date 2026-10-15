import { Navigate } from "react-router-dom";
import { PageHeader } from "@/components/common/PageHeader";
import { useAuth } from "@/hooks/useAuth";
import { ROUTES } from "@/config/routes";
import { AdminDashboard } from "./AdminDashboard";
import ManagerDashboard from "@/pages/manager/DashboardPage";
import { StaffDashboard } from "./StaffDashboard";
import { BakerstaffDashboard } from "./BakerstaffDashboard";

const DASHBOARD_BY_ROLE = {
  admin: AdminDashboard,
  manager: ManagerDashboard,
  staff: StaffDashboard,
  bakerstaff: BakerstaffDashboard,
} as const;

/**
 * Single /dashboard route rendered differently per role — keeps the
 * dashboard URL role-independent while the presentation still adapts.
 */
export default function Dashboard() {
  const { user } = useAuth();
  if (!user) return null;

  const RoleDashboard = DASHBOARD_BY_ROLE[user.role];
  if (!RoleDashboard) return <Navigate to={ROUTES.login} replace />;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={`Welcome back, ${user.name.split(" ")[0]}`} description="Here's what's happening today." />
      <RoleDashboard />
    </div>
  );
}
