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
<<<<<<< Updated upstream
import Onboarding from "@/pages/auth/Onboarding";
=======
import StoreSetup from "@/pages/auth/StoreSetup";
>>>>>>> Stashed changes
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

import ProductManagement from "@/pages/manager/ProductManagement";
import ManagerOrderManagement from "@/pages/manager/OrderManagement";
import ManagerOrderDetail from "@/pages/manager/OrderDetail";
import PaymentManagement from "@/pages/manager/PaymentManagement";
import ExpenseVouchers from "@/pages/manager/ExpenseVouchers";
import SupplierDebt from "@/pages/manager/SupplierDebt";
import ManagerSupplierManagement from "@/pages/manager/SupplierManagement";
import ManagerInventoryManagement from "@/pages/manager/InventoryManagement";
import ManagerShrinkageManagement from "@/pages/manager/ShrinkageManagement";

import StaffOrderManagement from "@/pages/staff/OrderManagement";
import StaffOrderDetail from "@/pages/staff/OrderDetail";
import GoodsReceiptManagement from "@/pages/staff/GoodsReceiptManagement";
import GoodsReceiptDetail from "@/pages/staff/GoodsReceiptDetail";
import StaffSupplierManagement from "@/pages/staff/SupplierManagement";
import Stocktaking from "@/pages/staff/Stocktaking";
import LotManagement from "@/pages/staff/LotManagement";
import StaffInventoryManagement from "@/pages/staff/InventoryManagement";
import StaffShrinkageManagement from "@/pages/staff/ShrinkageManagement";

import RecipeList from "@/pages/bakerstaff/RecipeList";
import RecipeUpload from "@/pages/bakerstaff/RecipeUpload";
import RecipeDetail from "@/pages/bakerstaff/RecipeDetail";
import AIVideoGeneration from "@/pages/bakerstaff/AIVideoGeneration";
import CommentManagement from "@/pages/bakerstaff/CommentManagement";
import RatingOverview from "@/pages/bakerstaff/RatingOverview";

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
<<<<<<< Updated upstream
        <Route element={<AuthLayout />}>
          <Route path={ROUTES.onboarding} element={<Onboarding />} />
=======
        <Route element={<AuthLayout wide />}>
          <Route path={ROUTES.storeSetup} element={<StoreSetup />} />
>>>>>>> Stashed changes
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
            <Route path={ROUTES.ADMIN.users} element={<UserManagement />} />
            <Route path={ROUTES.ADMIN.staff} element={<StaffManagement />} />
            <Route path={ROUTES.ADMIN.stores} element={<StoreManagement />} />
            <Route path={ROUTES.ADMIN.reports} element={<ReportsManagement />} />
            <Route path={ROUTES.ADMIN.moderation} element={<AIModerationLogs />} />
          </Route>

<<<<<<< Updated upstream
          {/* Staff only */}
          <Route element={<RoleGuard allowedRoles={["staff"]} />}>
            <Route path={ROUTES.staffSupport} element={<SupportRequests />} />
            <Route path={ROUTES.staffReports} element={<ReportReview />} />
            <Route path={ROUTES.staffModeration} element={<ModerationQueue />} />
=======
          {/* Manager only */}
          <Route element={<RoleGuard allowedRoles={["manager"]} />}>
            <Route path={ROUTES.MANAGER.products} element={<ProductManagement />} />
            <Route path={ROUTES.MANAGER.orders} element={<ManagerOrderManagement />} />
            <Route path={ROUTES.MANAGER.orderDetailsPattern} element={<ManagerOrderDetail />} />
            <Route path={ROUTES.MANAGER.payments} element={<PaymentManagement />} />
            <Route path={ROUTES.MANAGER.expenseVouchers} element={<ExpenseVouchers />} />
            <Route path={ROUTES.MANAGER.supplierDebt} element={<SupplierDebt />} />
            <Route path={ROUTES.MANAGER.suppliers} element={<ManagerSupplierManagement />} />
            <Route path={ROUTES.MANAGER.inventory} element={<ManagerInventoryManagement />} />
            <Route path={ROUTES.MANAGER.shrinkage} element={<ManagerShrinkageManagement />} />
          </Route>

          {/* Staff only */}
          <Route element={<RoleGuard allowedRoles={["staff"]} />}>
            <Route path={ROUTES.STAFF.orders} element={<StaffOrderManagement />} />
            <Route path={ROUTES.STAFF.orderDetailsPattern} element={<StaffOrderDetail />} />
            <Route path={ROUTES.STAFF.goodsReceipts} element={<GoodsReceiptManagement />} />
            <Route path={ROUTES.STAFF.goodsReceiptDetailsPattern} element={<GoodsReceiptDetail />} />
            <Route path={ROUTES.STAFF.suppliers} element={<StaffSupplierManagement />} />
            <Route path={ROUTES.STAFF.stocktaking} element={<Stocktaking />} />
            <Route path={ROUTES.STAFF.lots} element={<LotManagement />} />
            <Route path={ROUTES.STAFF.inventory} element={<StaffInventoryManagement />} />
            <Route path={ROUTES.STAFF.shrinkage} element={<StaffShrinkageManagement />} />
>>>>>>> Stashed changes
          </Route>

          {/* Bakerstaff only */}
          <Route element={<RoleGuard allowedRoles={["bakerstaff"]} />}>
            <Route path={ROUTES.BAKERSTAFF.recipes} element={<RecipeList />} />
            <Route path={ROUTES.BAKERSTAFF.recipeUpload} element={<RecipeUpload />} />
            <Route path={ROUTES.BAKERSTAFF.recipeEditPattern} element={<RecipeDetail />} />
            <Route path={ROUTES.BAKERSTAFF.aiVideo} element={<AIVideoGeneration />} />
            <Route path={ROUTES.BAKERSTAFF.comments} element={<CommentManagement />} />
            <Route path={ROUTES.BAKERSTAFF.ratings} element={<RatingOverview />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
