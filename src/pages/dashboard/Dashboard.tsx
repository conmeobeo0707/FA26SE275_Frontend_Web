import { Navigate } from "react-router-dom";
import { PageHeader } from "@/components/common/PageHeader";
import { useAuth } from "@/hooks/useAuth";
import { ROUTES } from "@/config/routes";
import type { UserRole } from "@/types";
import { AdminDashboard } from "./AdminDashboard";
import ManagerDashboard from "@/pages/manager/DashboardPage";
import { StaffDashboard } from "./StaffDashboard";
import { BakerstaffDashboard } from "./BakerstaffDashboard";

// No CUSTOMER entry: this web dashboard only serves admin/manager/staff/bakerstaff —
// customers use the mobile app. A customer somehow reaching this route is redirected.
const DASHBOARD_BY_ROLE: Partial<Record<UserRole, () => React.JSX.Element>> = {
  ADMIN: AdminDashboard,
  MANAGER: ManagerDashboard,
  STAFF: StaffDashboard,
  BAKER_STAFF: BakerstaffDashboard,
};

/**
 * Single /dashboard route rendered differently per role — keeps the
 * dashboard URL role-independent while the presentation still adapts.
 */
export default function Dashboard() {
  const { user } = useAuth();
  if (!user) return null;

  const RoleDashboard = DASHBOARD_BY_ROLE[user.role];
  if (!RoleDashboard) return <Navigate to={ROUTES.customerNotice} replace />;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={`Chào mừng trở lại, ${user.name.split(" ")[0]}`} description="Đây là những gì đang diễn ra hôm nay." />
      <RoleDashboard />
    </div>
  );
}
