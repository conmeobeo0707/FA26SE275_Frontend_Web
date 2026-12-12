import { lazy } from "react";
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
import NotFound from "@/pages/errors/NotFound";

// Every other page is code-split: its JS downloads the first time the route is opened,
// so the initial bundle only carries the shell plus the landing/login/404 pages.
const Register = lazy(() => import("@/pages/auth/Register"));
const ForgotPassword = lazy(() => import("@/pages/auth/ForgotPassword"));
const ResetPassword = lazy(() => import("@/pages/auth/ResetPassword"));
const VerifyEmail = lazy(() => import("@/pages/auth/VerifyEmail"));
const Onboarding = lazy(() => import("@/pages/auth/Onboarding"));
const Unauthorized = lazy(() => import("@/pages/errors/Unauthorized"));
const CustomerNotice = lazy(() => import("@/pages/errors/CustomerNotice"));
const Dashboard = lazy(() => import("@/pages/dashboard/Dashboard"));
const Settings = lazy(() => import("@/pages/dashboard/Settings"));
const Notifications = lazy(() => import("@/pages/dashboard/Notifications"));
const Profile = lazy(() => import("@/pages/profile/Profile"));
const EditProfile = lazy(() => import("@/pages/profile/EditProfile"));
const Recipes = lazy(() => import("@/pages/recipes/Recipes"));
const RecipeDetails = lazy(() => import("@/pages/recipes/RecipeDetails"));
const Support = lazy(() => import("@/pages/support/Support"));
const UserManagement = lazy(() => import("@/pages/admin/UserManagementPage"));
const StaffManagement = lazy(() => import("@/pages/admin/StaffManagementPage"));
const RecommendationKnowledge = lazy(() => import("@/pages/admin/RecommendationKnowledge"));
const RecommendationModelTraining = lazy(() => import("@/pages/admin/RecommendationModelTraining"));
const HobbyManagement = lazy(() => import("@/pages/admin/HobbyManagementPage"));
const AllergenManagement = lazy(() => import("@/pages/admin/AllergenManagementPage"));
const ProductManagement = lazy(() => import("@/pages/manager/ProductManagementPage"));
const ProductCreatePage = lazy(() => import("@/pages/manager/ProductCreatePage"));
const ProductCategoryManagement = lazy(() => import("@/pages/manager/ProductCategoryManagementPage"));
const ManagerOrderManagement = lazy(() => import("@/pages/manager/OrderManagementPage"));
const ManagerVoucherManagement = lazy(() => import("@/pages/manager/VoucherManagementPage"));
const ExpenseVouchers = lazy(() => import("@/pages/expenseVouchers/ExpenseVoucherPage"));
const CashFlow = lazy(() => import("@/pages/manager/CashFlowPage"));
const SupplierDebt = lazy(() => import("@/pages/manager/SupplierDebt"));
const ManagerSupplierManagement = lazy(() => import("@/pages/manager/SupplierManagementPage"));
const ManagerInventoryManagement = lazy(() => import("@/pages/manager/InventoryPage"));
const DamagedGoods = lazy(() => import("@/pages/manager/DamagedGoodsPage"));
const FinancialReportPage = lazy(() => import("@/pages/manager/FinancialReportPage"));
const StaffOrderManagement = lazy(() => import("@/pages/staff/StaffOrdersPage"));
const RequestQuotes = lazy(() => import("@/pages/requestQuotes/RequestQuotesPage"));
const SupportRequests = lazy(() => import("@/pages/supportRequests/SupportRequestsPage"));
const ReceiptVouchers = lazy(() => import("@/pages/receiptVouchers/ReceiptVoucherPage"));
const PurchaseReceipt = lazy(() => import("@/pages/purchaseReceipts/PurchaseReceiptPage"));
const StaffSupplierManagement = lazy(() => import("@/pages/staff/StaffSupplierPage"));
const InventoryCheck = lazy(() => import("@/pages/inventoryChecks/InventoryCheckPage"));
const BatchManagement = lazy(() => import("@/pages/staff/BatchManagementPage"));
const StaffInventoryManagement = lazy(() => import("@/pages/staff/StaffInventoryPage"));
const StaffDamagedGoods = lazy(() => import("@/pages/staff/StaffDamagedGoodsPage"));
const MyRecipes = lazy(() => import("@/pages/bakerstaff/MyRecipesPage"));
const RecipeEditor = lazy(() => import("@/pages/bakerstaff/RecipeEditorPage"));
const RecipeDetail = lazy(() => import("@/pages/bakerstaff/RecipeDetailPage"));
const AIVideoGeneration = lazy(() => import("@/pages/bakerstaff/AIVideoGenerationPage"));
const CommentManagement = lazy(() => import("@/pages/bakerstaff/CommentManagementPage"));
const RatingOverview = lazy(() => import("@/pages/bakerstaff/RatingOverviewPage"));
const StockTransactionHistoryPage = lazy(() => import("@/components/common/StockTransactionHistoryPage"));
const IngredientCatalogPage = lazy(() => import("@/pages/bakerstaff/IngredientCatalogPage"));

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

          <Route path={ROUTES.support} element={<Support />} />

          {/* Admin only */}
          <Route element={<RoleGuard allowedRoles={["ADMIN"]} />}>
            <Route path={ROUTES.ADMIN.dashboard} element={<Dashboard />} />
            <Route path={ROUTES.ADMIN.customers} element={<UserManagement />} />
            <Route path={ROUTES.ADMIN.staff} element={<StaffManagement />} />
            <Route path={ROUTES.ADMIN.recommendationKnowledge} element={<RecommendationKnowledge />} />
            <Route path={ROUTES.ADMIN.recommendationTraining} element={<RecommendationModelTraining />} />
            <Route path={ROUTES.ADMIN.hobbies} element={<HobbyManagement />} />
            <Route path={ROUTES.ADMIN.allergens} element={<AllergenManagement />} />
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
            <Route path={ROUTES.MANAGER.supportRequests} element={<SupportRequests />} />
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
