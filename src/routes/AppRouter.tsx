import { Navigate, Route, Routes } from "react-router-dom";
import { PublicLayout } from "@/layouts/PublicLayout";
import { AuthLayout } from "@/layouts/AuthLayout";
import { DashboardLayout } from "@/layouts/DashboardLayout";
import { PublicRoute } from "./PublicRoute";
import { ProtectedRoute } from "./ProtectedRoute";
import { RoleGuard } from "./RoleGuard";
import { ROUTES, dashboardPathForRole } from "@/config/routes";
import { useAuth } from "@/hooks/useAuth";

import Home from "@/pages/public/Home";
import Login from "@/pages/auth/Login";
import Register from "@/pages/auth/Register";
import ForgotPassword from "@/pages/auth/ForgotPassword";
import ResetPassword from "@/pages/auth/ResetPassword";
import VerifyEmail from "@/pages/auth/VerifyEmail";
import Onboarding from "@/pages/auth/Onboarding";
import Unauthorized from "@/pages/errors/Unauthorized";
import NotFound from "@/pages/errors/NotFound";
import CustomerNotice from "@/pages/errors/CustomerNotice";

import Dashboard from "@/pages/dashboard/Dashboard";
import Settings from "@/pages/dashboard/Settings";
import Notifications from "@/pages/dashboard/Notifications";
import Profile from "@/pages/profile/Profile";
import EditProfile from "@/pages/profile/EditProfile";

import Recipes from "@/pages/recipes/Recipes";
import RecipeDetails from "@/pages/recipes/RecipeDetails";
import Reports from "@/pages/reports/Reports";
import Support from "@/pages/support/Support";

import UserManagement from "@/pages/admin/UserManagementPage";
import StaffManagement from "@/pages/admin/StaffManagementPage";
import ReportsManagement from "@/pages/admin/ReportsManagement";
import AIModerationLogs from "@/pages/admin/AIModerationLogs";
import RecommendationKnowledge from "@/pages/admin/RecommendationKnowledge";
import RecommendationModelTraining from "@/pages/admin/RecommendationModelTraining";
import HobbyManagement from "@/pages/admin/HobbyManagementPage";

import ProductManagement from "@/pages/manager/ProductManagementPage";
import ProductCreatePage from "@/pages/manager/ProductCreatePage";
import ProductCategoryManagement from "@/pages/manager/ProductCategoryManagementPage";
import ManagerOrderManagement from "@/pages/manager/OrderManagementPage";
import ManagerVoucherManagement from "@/pages/manager/VoucherManagementPage";
import ExpenseVouchers from "@/pages/expenseVouchers/ExpenseVoucherPage";
import CashFlow from "@/pages/manager/CashFlowPage";
import SupplierDebt from "@/pages/manager/SupplierDebt";
import ManagerSupplierManagement from "@/pages/manager/SupplierManagementPage";
import ManagerInventoryManagement from "@/pages/manager/InventoryPage";
import DamagedGoods from "@/pages/manager/DamagedGoodsPage";
import FinancialReportPage from "@/pages/manager/FinancialReportPage";

import StaffOrderManagement from "@/pages/staff/StaffOrdersPage";
import RequestQuotes from "@/pages/requestQuotes/RequestQuotesPage";
import ReceiptVouchers from "@/pages/receiptVouchers/ReceiptVoucherPage";
import PurchaseReceipt from "@/pages/purchaseReceipts/PurchaseReceiptPage";
import StaffSupplierManagement from "@/pages/staff/StaffSupplierPage";
import InventoryCheck from "@/pages/inventoryChecks/InventoryCheckPage";
import BatchManagement from "@/pages/staff/BatchManagementPage";
import StaffInventoryManagement from "@/pages/staff/StaffInventoryPage";
import StaffDamagedGoods from "@/pages/staff/StaffDamagedGoodsPage";

import MyRecipes from "@/pages/bakerstaff/MyRecipesPage";
import RecipeEditor from "@/pages/bakerstaff/RecipeEditorPage";
import RecipeDetail from "@/pages/bakerstaff/RecipeDetailPage";
import AIVideoGeneration from "@/pages/bakerstaff/AIVideoGeneration";
import CommentManagement from "@/pages/bakerstaff/CommentManagement";
import RatingOverview from "@/pages/bakerstaff/RatingOverview";
import StockTransactionHistoryPage from "@/components/common/StockTransactionHistoryPage";
import IngredientCatalogPage from "@/pages/bakerstaff/IngredientCatalogPage";

function DashboardRedirect() {
  const { user } = useAuth();
  if (!user) return null;
  return <Navigate to={dashboardPathForRole(user.role)} replace />;
}

export function AppRouter() {
  return (
    <Routes>
      {/* Public */}
      <Route element={<PublicLayout />}>
        <Route path={ROUTES.home} element={<Home />} />
        <Route path={ROUTES.recipes} element={<Recipes />} />
        <Route path={ROUTES.recipeDetailsPattern} element={<RecipeDetails />} />
        <Route path={ROUTES.unauthorized} element={<Unauthorized />} />
        <Route path={ROUTES.customerNotice} element={<CustomerNotice />} />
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
          {/* Legacy /dashboard bookmarks: send the user to their role's dashboard. */}
          <Route path={ROUTES.dashboard} element={<DashboardRedirect />} />
          <Route path={ROUTES.profile} element={<Profile />} />
          <Route path={ROUTES.editProfile} element={<EditProfile />} />
          <Route path={ROUTES.settings} element={<Settings />} />
          <Route path={ROUTES.notifications} element={<Notifications />} />

          <Route path={ROUTES.reports} element={<Reports />} />
          <Route path={ROUTES.support} element={<Support />} />

          {/* Admin only */}
          <Route element={<RoleGuard allowedRoles={["ADMIN"]} />}>
            <Route path={ROUTES.ADMIN.dashboard} element={<Dashboard />} />
            <Route path={ROUTES.ADMIN.customers} element={<UserManagement />} />
            <Route path={ROUTES.ADMIN.staff} element={<StaffManagement />} />
            <Route path={ROUTES.ADMIN.reports} element={<ReportsManagement />} />
            <Route path={ROUTES.ADMIN.moderation} element={<AIModerationLogs />} />
            <Route path={ROUTES.ADMIN.recommendationKnowledge} element={<RecommendationKnowledge />} />
            <Route path={ROUTES.ADMIN.recommendationTraining} element={<RecommendationModelTraining />} />
            <Route path={ROUTES.ADMIN.hobbies} element={<HobbyManagement />} />
          </Route>

          {/* Manager only */}
          <Route element={<RoleGuard allowedRoles={["MANAGER"]} />}>
            <Route path={ROUTES.MANAGER.dashboard} element={<Dashboard />} />
            <Route path={ROUTES.MANAGER.products} element={<ProductManagement />} />
            <Route path={ROUTES.MANAGER.productCreate} element={<ProductCreatePage />} />
            <Route path={ROUTES.MANAGER.productEditPattern} element={<ProductCreatePage />} />
            <Route path={ROUTES.MANAGER.productCategories} element={<ProductCategoryManagement />} />
            <Route path={ROUTES.MANAGER.orders} element={<ManagerOrderManagement />} />
            <Route path={ROUTES.MANAGER.vouchers} element={<ManagerVoucherManagement />} />
            <Route path={ROUTES.MANAGER.expenseVouchers} element={<ExpenseVouchers />} />
            <Route path={ROUTES.MANAGER.cashFlow} element={<CashFlow />} />
            <Route path={ROUTES.MANAGER.supplierDebt} element={<SupplierDebt />} />
            <Route path={ROUTES.MANAGER.suppliers} element={<ManagerSupplierManagement />} />
            <Route path={ROUTES.MANAGER.inventory} element={<ManagerInventoryManagement />} />
            <Route path={ROUTES.MANAGER.purchaseReceipts} element={<PurchaseReceipt />} />
            <Route path={ROUTES.MANAGER.inventoryCheck} element={<InventoryCheck />} />
            <Route path={ROUTES.MANAGER.stockTransactions} element={<StockTransactionHistoryPage />} />
            <Route path={ROUTES.MANAGER.damagedGoods} element={<DamagedGoods />} />
            <Route path={ROUTES.MANAGER.requestQuotes} element={<RequestQuotes />} />
            <Route path={ROUTES.MANAGER.receiptVouchers} element={<ReceiptVouchers />} />
            <Route path={ROUTES.MANAGER.financialReport} element={<FinancialReportPage />} />
          </Route>

          {/* Staff only */}
          <Route element={<RoleGuard allowedRoles={["STAFF"]} />}>
            <Route path={ROUTES.STAFF.dashboard} element={<Dashboard />} />
            <Route path={ROUTES.STAFF.orders} element={<StaffOrderManagement />} />
            <Route path={ROUTES.STAFF.purchaseReceipts} element={<PurchaseReceipt />} />
            <Route path={ROUTES.STAFF.suppliers} element={<StaffSupplierManagement />} />
            <Route path={ROUTES.STAFF.inventoryCheck} element={<InventoryCheck />} />
            <Route path={ROUTES.STAFF.stockTransactions} element={<StockTransactionHistoryPage />} />
            <Route path={ROUTES.STAFF.batches} element={<BatchManagement />} />
            <Route path={ROUTES.STAFF.inventory} element={<StaffInventoryManagement />} />
            <Route path={ROUTES.STAFF.damagedGoods} element={<StaffDamagedGoods />} />
            <Route path={ROUTES.STAFF.requestQuotes} element={<RequestQuotes />} />
            <Route path={ROUTES.STAFF.receiptVouchers} element={<ReceiptVouchers />} />
            <Route path={ROUTES.STAFF.expenseVouchers} element={<ExpenseVouchers />} />
          </Route>

          {/* Bakerstaff only */}
          <Route element={<RoleGuard allowedRoles={["BAKER_STAFF"]} />}>
            <Route path={ROUTES.BAKERSTAFF.dashboard} element={<Dashboard />} />
            <Route path={ROUTES.BAKERSTAFF.recipes} element={<MyRecipes />} />
            <Route path={ROUTES.BAKERSTAFF.recipeCreate} element={<RecipeEditor />} />
            <Route path={ROUTES.BAKERSTAFF.recipeEditPattern} element={<RecipeEditor />} />
            <Route path={ROUTES.BAKERSTAFF.recipeDetailPattern} element={<RecipeDetail />} />
            <Route path={ROUTES.BAKERSTAFF.aiVideo} element={<AIVideoGeneration />} />
            <Route path={ROUTES.BAKERSTAFF.comments} element={<CommentManagement />} />
            <Route path={ROUTES.BAKERSTAFF.ratings} element={<RatingOverview />} />
            <Route path={ROUTES.BAKERSTAFF.ingredientCatalog} element={<IngredientCatalogPage />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
