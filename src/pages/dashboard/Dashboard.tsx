import { PageHeader } from "@/components/common/PageHeader";
import { useAuth } from "@/hooks/useAuth";
import { AdminDashboard } from "./AdminDashboard";
import { StaffDashboard } from "./StaffDashboard";
import { StoreDashboard } from "./StoreDashboard";
import { BakerComingSoon } from "@/pages/baker/BakerComingSoon";

const DASHBOARD_BY_ROLE = {
  admin: AdminDashboard,
  staff: StaffDashboard,
  store: StoreDashboard,
  baker: BakerComingSoon,
} as const;

/**
 * Single /dashboard route rendered differently per role — keeps the
 * dashboard URL role-independent while the presentation still adapts.
 */
export default function Dashboard() {
  const { user } = useAuth();
  if (!user) return null;

  const RoleDashboard = DASHBOARD_BY_ROLE[user.role];

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={`Welcome back, ${user.name.split(" ")[0]}`} description="Here's what's happening today." />
      <RoleDashboard />
    </div>
  );
}
