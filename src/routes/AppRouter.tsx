import { Route, Routes } from "react-router-dom";
import { PublicLayout } from "@/layouts/PublicLayout";
import { AuthLayout } from "@/layouts/AuthLayout";
import { DashboardLayout } from "@/layouts/DashboardLayout";
import { PublicRoute } from "./PublicRoute";
import { ProtectedRoute } from "./ProtectedRoute";
import { RoleGuard } from "./RoleGuard";
import { ROUTES } from "@/config/routes";

import Home from "@/pages/public/Home";
import Login from "@/pages/auth/Login";
import Register from "@/pages/auth/Register";
import ForgotPassword from "@/pages/auth/ForgotPassword";
import ResetPassword from "@/pages/auth/ResetPassword";
import VerifyEmail from "@/pages/auth/VerifyEmail";
import Onboarding from "@/pages/auth/Onboarding";
import Unauthorized from "@/pages/errors/Unauthorized";
import NotFound from "@/pages/errors/NotFound";

import Dashboard from "@/pages/dashboard/Dashboard";
import Settings from "@/pages/dashboard/Settings";
import Notifications from "@/pages/dashboard/Notifications";
import Profile from "@/pages/profile/Profile";
import EditProfile from "@/pages/profile/EditProfile";

import Recipes from "@/pages/recipes/Recipes";
import RecipeDetails from "@/pages/recipes/RecipeDetails";
import Reports from "@/pages/reports/Reports";
import Support from "@/pages/support/Support";

import UserManagement from "@/pages/admin/UserManagement";
import StaffManagement from "@/pages/admin/StaffManagement";
import StoreManagement from "@/pages/admin/StoreManagement";
import ReportsManagement from "@/pages/admin/ReportsManagement";
import AIModerationLogs from "@/pages/admin/AIModerationLogs";

import SupportRequests from "@/pages/staff/SupportRequests";
import ReportReview from "@/pages/staff/ReportReview";
import ModerationQueue from "@/pages/staff/ModerationQueue";

import Products from "@/pages/store/Products";
import Campaigns from "@/pages/store/Campaigns";
import CampaignAnalytics from "@/pages/store/CampaignAnalytics";
import DemandForecasting from "@/pages/store/DemandForecasting";

export function AppRouter() {
  return (
    <Routes>
      {/* Public */}
      <Route element={<PublicLayout />}>
        <Route path={ROUTES.home} element={<Home />} />
        <Route path={ROUTES.recipes} element={<Recipes />} />
        <Route path={ROUTES.recipeDetailsPattern} element={<RecipeDetails />} />
        <Route path={ROUTES.unauthorized} element={<Unauthorized />} />
      </Route>

      {/* Guest-only auth pages */}
      <Route element={<PublicRoute />}>
        <Route element={<AuthLayout />}>
          <Route path={ROUTES.login} element={<Login />} />
          <Route path={ROUTES.register} element={<Register />} />
          <Route path={ROUTES.forgotPassword} element={<ForgotPassword />} />
          <Route path={ROUTES.resetPassword} element={<ResetPassword />} />
        </Route>
      </Route>

      {/* Sign-up in progress: not guest-only, so the success screen can show
          after verification signs the user in. Redirects itself if nothing is pending. */}
      <Route element={<AuthLayout />}>
        <Route path={ROUTES.verifyEmail} element={<VerifyEmail />} />
      </Route>

      {/* Authenticated */}
      <Route element={<ProtectedRoute />}>
        <Route element={<AuthLayout />}>
          <Route path={ROUTES.onboarding} element={<Onboarding />} />
        </Route>
        <Route element={<DashboardLayout />}>
          <Route path={ROUTES.dashboard} element={<Dashboard />} />
          <Route path={ROUTES.profile} element={<Profile />} />
          <Route path={ROUTES.editProfile} element={<EditProfile />} />
          <Route path={ROUTES.settings} element={<Settings />} />
          <Route path={ROUTES.notifications} element={<Notifications />} />

          <Route path={ROUTES.reports} element={<Reports />} />
          <Route path={ROUTES.support} element={<Support />} />

          {/* Admin only */}
          <Route element={<RoleGuard allowedRoles={["admin"]} />}>
            <Route path={ROUTES.adminUsers} element={<UserManagement />} />
            <Route path={ROUTES.adminStaff} element={<StaffManagement />} />
            <Route path={ROUTES.adminStores} element={<StoreManagement />} />
            <Route path={ROUTES.adminReports} element={<ReportsManagement />} />
            <Route path={ROUTES.adminModeration} element={<AIModerationLogs />} />
          </Route>

          {/* Staff only */}
          <Route element={<RoleGuard allowedRoles={["staff"]} />}>
            <Route path={ROUTES.staffSupport} element={<SupportRequests />} />
            <Route path={ROUTES.staffReports} element={<ReportReview />} />
            <Route path={ROUTES.staffModeration} element={<ModerationQueue />} />
          </Route>

          {/* Store only */}
          <Route element={<RoleGuard allowedRoles={["store"]} />}>
            <Route path={ROUTES.storeProducts} element={<Products />} />
            <Route path={ROUTES.storeCampaigns} element={<Campaigns />} />
            <Route path={ROUTES.storeAnalytics} element={<CampaignAnalytics />} />
            <Route path={ROUTES.storeForecasting} element={<DemandForecasting />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
