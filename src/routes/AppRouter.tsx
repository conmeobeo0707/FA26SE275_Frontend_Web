import { Suspense, lazy } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { PublicLayout } from "@/layouts/PublicLayout";
import { AuthLayout } from "@/layouts/AuthLayout";
import { DashboardLayout } from "@/layouts/DashboardLayout";
import {
  AdminDashboardLoading,
  BakerstaffDashboardLoading,
  ManagerDashboardLoading,
  StaffDashboardLoading,
} from "@/components/dashboard/DashboardPageLoading";
import {
  CardGridPageSkeleton,
  DetailPageSkeleton,
  EditorPageSkeleton,
  FeedPageSkeleton,
  FormPageSkeleton,
  ListPageSkeleton,
  ProfilePageSkeleton,
  ReportPageSkeleton,
  StatementPageSkeleton,
} from "@/components/common/PageSkeletons";
import { RecipeEditorSkeleton } from "@/components/recipeEditor/RecipeEditorSkeleton";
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
const Settings = lazy(() => import("@/pages/dashboard/Settings"));
const Notifications = lazy(() => import("@/pages/dashboard/Notifications"));
const Profile = lazy(() => import("@/pages/profile/Profile"));
const EditProfile = lazy(() => import("@/pages/profile/EditProfile"));
const Recipes = lazy(() => import("@/pages/recipes/Recipes"));
const RecipeDetails = lazy(() => import("@/pages/recipes/RecipeDetails"));
const Support = lazy(() => import("@/pages/support/Support"));

// Admin
const AdminDashboard = lazy(() => import("@/pages/admin/AdminDashboardPage"));
const UserManagement = lazy(() => import("@/pages/admin/UserManagementPage"));
const StaffManagement = lazy(() => import("@/pages/admin/StaffManagementPage"));
const RecommendationKnowledge = lazy(() => import("@/pages/admin/RecommendationKnowledgePage"));
const RecommendationModelTraining = lazy(() => import("@/pages/admin/RecommendationModelTrainingPage"));
const HobbyManagement = lazy(() => import("@/pages/admin/HobbyManagementPage"));
const AllergenManagement = lazy(() => import("@/pages/admin/AllergenManagementPage"));

// Manager
const ManagerDashboard = lazy(() => import("@/pages/manager/ManagerDashboardPage"));
const ManagerOrders = lazy(() => import("@/pages/manager/ManagerOrdersPage"));
const ManagerRequestQuotes = lazy(() => import("@/pages/manager/ManagerRequestQuotesPage"));
const ManagerReceiptVouchers = lazy(() => import("@/pages/manager/ManagerReceiptVouchersPage"));
const ManagerExpenseVouchers = lazy(() => import("@/pages/manager/ManagerExpenseVouchersPage"));
const ManagerPurchaseReceipts = lazy(() => import("@/pages/manager/ManagerPurchaseReceiptsPage"));
const ManagerSuppliers = lazy(() => import("@/pages/manager/ManagerSuppliersPage"));
const ManagerProducts = lazy(() => import("@/pages/manager/ManagerProductsPage"));
const ManagerInventoryCheck = lazy(() => import("@/pages/manager/ManagerInventoryCheckPage"));
const ManagerStockTransactions = lazy(() => import("@/pages/manager/ManagerStockTransactionsPage"));
const ManagerDamagedGoods = lazy(() => import("@/pages/manager/ManagerDamagedGoodsPage"));
const ProductCreatePage = lazy(() => import("@/pages/manager/ProductCreatePage"));
const ProductCategoryManagement = lazy(() => import("@/pages/manager/ProductCategoryManagementPage"));
const ManagerVoucherManagement = lazy(() => import("@/pages/manager/VoucherManagementPage"));
const CashFlow = lazy(() => import("@/pages/manager/CashFlowPage"));
const SupplierDebt = lazy(() => import("@/pages/manager/SupplierDebtPage"));
const ManagerInventoryManagement = lazy(() => import("@/pages/manager/InventoryPage"));
const FinancialReportPage = lazy(() => import("@/pages/manager/FinancialReportPage"));
const SupportRequests = lazy(() => import("@/pages/manager/SupportRequestsPage"));

// Staff
const StaffDashboard = lazy(() => import("@/pages/staff/StaffDashboardPage"));
const StaffOrders = lazy(() => import("@/pages/staff/StaffOrdersPage"));
const StaffRequestQuotes = lazy(() => import("@/pages/staff/StaffRequestQuotesPage"));
const StaffReceiptVouchers = lazy(() => import("@/pages/staff/StaffReceiptVouchersPage"));
const StaffExpenseVouchers = lazy(() => import("@/pages/staff/StaffExpenseVouchersPage"));
const StaffPurchaseReceipts = lazy(() => import("@/pages/staff/StaffPurchaseReceiptsPage"));
const StaffSuppliers = lazy(() => import("@/pages/staff/StaffSuppliersPage"));
const StaffProducts = lazy(() => import("@/pages/staff/StaffProductsPage"));
const StaffBatches = lazy(() => import("@/pages/staff/StaffBatchesPage"));
const StaffInventoryCheck = lazy(() => import("@/pages/staff/StaffInventoryCheckPage"));
const StaffStockTransactions = lazy(() => import("@/pages/staff/StaffStockTransactionsPage"));
const StaffDamagedGoods = lazy(() => import("@/pages/staff/StaffDamagedGoodsPage"));

// Bakerstaff
const BakerstaffDashboard = lazy(() => import("@/pages/bakerstaff/BakerstaffDashboardPage"));
const MyRecipes = lazy(() => import("@/pages/bakerstaff/MyRecipesPage"));
const RecipeEditor = lazy(() => import("@/pages/bakerstaff/RecipeEditorPage"));
const RecipeDetail = lazy(() => import("@/pages/bakerstaff/RecipeDetailPage"));
const AIVideoGeneration = lazy(() => import("@/pages/bakerstaff/AIVideoGenerationPage"));
const AIVideoClipLibrary = lazy(() => import("@/pages/bakerstaff/AIVideoClipLibraryPage"));
const CommentManagement = lazy(() => import("@/pages/bakerstaff/CommentManagementPage"));
const RatingOverview = lazy(() => import("@/pages/bakerstaff/RatingOverviewPage"));
const IngredientCatalogPage = lazy(() => import("@/pages/bakerstaff/IngredientCatalogPage"));

/*
 * Per-page Suspense fallbacks: shown while a lazy page's code downloads, shaped like
 * that page (see components/common/PageSkeletons.tsx). Pages shared by two roles share
 * one entry. Update the props here when a page's layout changes.
 */
const FALLBACK = {
  // Common
  profile: <ProfilePageSkeleton />,
  editProfile: <FormPageSkeleton description sections={[6]} textarea />,
  settings: <FormPageSkeleton description tabs={3} sections={[4]} footer={false} />,
  notifications: <FeedPageSkeleton tabs={2} narrow />,
  support: <FormPageSkeleton description sections={[2]} textarea className="max-w-2xl" footer={false} />,
  recipes: <CardGridPageSkeleton description filters={["search"]} cols={4} items={8} card="tile" publicContainer />,
  recipeDetails: <DetailPageSkeleton publicContainer />,

  // Admin
  customers: (
    <ListPageSkeleton filters={["search", "select"]} columns={["text", "text", "icon-text", "text", "text", "badge", "text", "actions"]} />
  ),
  staff: (
    <ListPageSkeleton actions={1} filters={["search", "select"]} columns={["text", "text", "text", "text", "badge", "text", "actions"]} />
  ),
  catalogAdmin: (
    <ListPageSkeleton actions={1} toolbarInCard tabs={3} columns={["icon-text", "text", "badge", "actions"]} rows={6} pagination={false} />
  ),
  recommendationKnowledge: (
    <ReportPageSkeleton actions={1} stats={5} statsCols={5} rows={[{ split: 2, items: ["lines", "lines"] }, { split: 1, items: ["list"] }]} />
  ),
  recommendationTraining: (
    <ReportPageSkeleton actions={1} stats={4} rows={[{ split: 5, items: ["table", "lines"] }, { split: 2, items: ["lines", "lines"] }]} />
  ),

  // Manager / Staff
  orders: (
    <ListPageSkeleton stats={4} tabs={5} filters={["search", "select"]} columns={["text", "text", "text", "badge", "badge", "text", "actions"]} />
  ),
  requestQuotes: <ListPageSkeleton stats={4} tabs={5} columns={["text", "text", "badge", "text", "text", "actions"]} />,
  receiptVouchers: (
    <ListPageSkeleton stats={4} tabs={2} filters={["select"]} filterActions={1} columns={["text", "text", "text", "text", "text", "text", "actions"]} />
  ),
  expenseVouchers: (
    <ListPageSkeleton stats={4} tabs={2} filters={["select", "select"]} filterActions={1} columns={["text", "badge", "text", "text", "badge", "text", "text", "actions"]} rows={4} />
  ),
  purchaseReceipts: (
    <ListPageSkeleton stats={4} tabs={4} tabsAction filters={["search"]} columns={["text", "text", "text", "text", "text", "badge", "text", "actions"]} />
  ),
  damagedGoods: (
    <ListPageSkeleton actions={1} stats={2} statsCols={2} tabs={4} filters={["search"]} columns={["text", "text", "badge", "text", "actions"]} />
  ),
  suppliers: (
    <ListPageSkeleton filters={["search"]} filterActions={2} columns={["text", "text", "text", "text", "text", "actions"]} />
  ),
  products: <CardGridPageSkeleton actions={3} filters={["search", "select", "select"]} cols={4} items={8} />,
  productForm: <FormPageSkeleton sections={[6, 4, 3]} withImage textarea />,
  productCategories: <ListPageSkeleton actions={1} columns={["text", "text", "actions"]} pagination={false} />,
  vouchers: (
    <ListPageSkeleton actions={1} stats={4} filters={["search", "select"]} columns={["text", "text", "text", "text", "badge", "text", "actions"]} />
  ),
  cashFlow: (
    <ListPageSkeleton actions={1} stats={3} statsCols={3} filters={["select"]} columns={["text", "badge", "text", "text", "actions"]} rows={4} pagination={false} />
  ),
  supplierDebt: <ListPageSkeleton columns={["text", "text", "text", "text", "text", "actions"]} pagination={false} />,
  inventoryCheck: (
    <ListPageSkeleton actions={1} tabs={4} filters={["search"]} columns={["text", "text", "text", "badge", "actions"]} />
  ),
  stockTransactions: (
    <ListPageSkeleton filterCardFields={7} columns={["text", "text", "text", "text", "text", "text", "text", "text"]} />
  ),
  batches: (
    <ListPageSkeleton
      actions={1}
      leadTable={["text", "text", "text", "text", "actions"]}
      filters={["select", "search", "select"]}
      columns={["text", "text", "text", "text", "text", "badge", "actions"]}
    />
  ),
  inventory: (
    <ListPageSkeleton
      topTabs={2}
      actions={1}
      leadTable={["text", "text", "text", "text", "actions"]}
      filters={["select", "search", "select"]}
      columns={["text", "text", "text", "text", "text", "badge", "actions"]}
    />
  ),
  supportRequests: (
    <ListPageSkeleton tabs={4} columns={["text", "text", "text", "badge", "text", "text", "actions"]} />
  ),
  financialReport: <StatementPageSkeleton />,

  // Bakerstaff
  myRecipes: (
    <CardGridPageSkeleton actions={2} tabs={4} filters={["search", "select", "select", "select"]} cols={3} card="media" />
  ),
  recipeEditor: (
    <EditorPageSkeleton>
      <RecipeEditorSkeleton />
    </EditorPageSkeleton>
  ),
  recipeDetail: <DetailPageSkeleton toolbarActions={4} tabs={3} />,
  aiVideo: <ListPageSkeleton actions={1} columns={["text", "text", "badge", "text", "actions"]} pagination={false} />,
  aiVideoClips: <CardGridPageSkeleton actions={1} tabs={3} cols={3} card="media" pagination={false} />,
  comments: <FeedPageSkeleton />,
  ratings: (
    <ReportPageSkeleton description rows={[{ split: 2, items: ["lines", "lines"] }, { split: 2, items: ["lines", "lines"] }]} />
  ),
  ingredientCatalog: (
    <ListPageSkeleton tabs={4} filters={["search"]} filterActions={1} columns={["text", "text", "badge", "badge", "text", "actions"]} rows={8} pagination={false} />
  ),
};

/** Wrap a lazy page in its own Suspense so its fallback replaces the layout's generic one. */
function withFallback(page: React.ReactNode, fallback: React.ReactNode) {
  return <Suspense fallback={fallback}>{page}</Suspense>;
}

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
        <Route path={ROUTES.recipes} element={withFallback(<Recipes />, FALLBACK.recipes)} />
        <Route path={ROUTES.recipeDetailsPattern} element={withFallback(<RecipeDetails />, FALLBACK.recipeDetails)} />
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
          <Route path={ROUTES.profile} element={withFallback(<Profile />, FALLBACK.profile)} />
          <Route path={ROUTES.editProfile} element={withFallback(<EditProfile />, FALLBACK.editProfile)} />
          <Route path={ROUTES.settings} element={withFallback(<Settings />, FALLBACK.settings)} />
          <Route path={ROUTES.notifications} element={withFallback(<Notifications />, FALLBACK.notifications)} />

          <Route path={ROUTES.support} element={withFallback(<Support />, FALLBACK.support)} />

          {/* Admin only */}
          <Route element={<RoleGuard allowedRoles={["ADMIN"]} />}>
            <Route path={ROUTES.ADMIN.dashboard} element={<Suspense fallback={<AdminDashboardLoading />}><AdminDashboard /></Suspense>} />
            <Route path={ROUTES.ADMIN.customers} element={withFallback(<UserManagement />, FALLBACK.customers)} />
            <Route path={ROUTES.ADMIN.staff} element={withFallback(<StaffManagement />, FALLBACK.staff)} />
            <Route path={ROUTES.ADMIN.recommendationKnowledge} element={withFallback(<RecommendationKnowledge />, FALLBACK.recommendationKnowledge)} />
            <Route path={ROUTES.ADMIN.recommendationTraining} element={withFallback(<RecommendationModelTraining />, FALLBACK.recommendationTraining)} />
            <Route path={ROUTES.ADMIN.hobbies} element={withFallback(<HobbyManagement />, FALLBACK.catalogAdmin)} />
            <Route path={ROUTES.ADMIN.allergens} element={withFallback(<AllergenManagement />, FALLBACK.catalogAdmin)} />
          </Route>

          {/* Manager only */}
          <Route element={<RoleGuard allowedRoles={["MANAGER"]} />}>
            <Route path={ROUTES.MANAGER.dashboard} element={<Suspense fallback={<ManagerDashboardLoading />}><ManagerDashboard /></Suspense>} />
            <Route path={ROUTES.MANAGER.products} element={withFallback(<ManagerProducts />, FALLBACK.products)} />
            <Route path={ROUTES.MANAGER.productCreate} element={withFallback(<ProductCreatePage />, FALLBACK.productForm)} />
            <Route path={ROUTES.MANAGER.productEditPattern} element={withFallback(<ProductCreatePage />, FALLBACK.productForm)} />
            <Route path={ROUTES.MANAGER.productCategories} element={withFallback(<ProductCategoryManagement />, FALLBACK.productCategories)} />
            <Route path={ROUTES.MANAGER.orders} element={withFallback(<ManagerOrders />, FALLBACK.orders)} />
            <Route path={ROUTES.MANAGER.vouchers} element={withFallback(<ManagerVoucherManagement />, FALLBACK.vouchers)} />
            <Route path={ROUTES.MANAGER.expenseVouchers} element={withFallback(<ManagerExpenseVouchers />, FALLBACK.expenseVouchers)} />
            <Route path={ROUTES.MANAGER.cashFlow} element={withFallback(<CashFlow />, FALLBACK.cashFlow)} />
            <Route path={ROUTES.MANAGER.supplierDebt} element={withFallback(<SupplierDebt />, FALLBACK.supplierDebt)} />
            <Route path={ROUTES.MANAGER.suppliers} element={withFallback(<ManagerSuppliers />, FALLBACK.suppliers)} />
            <Route path={ROUTES.MANAGER.inventory} element={withFallback(<ManagerInventoryManagement />, FALLBACK.inventory)} />
            <Route path={ROUTES.MANAGER.purchaseReceipts} element={withFallback(<ManagerPurchaseReceipts />, FALLBACK.purchaseReceipts)} />
            <Route path={ROUTES.MANAGER.inventoryCheck} element={withFallback(<ManagerInventoryCheck />, FALLBACK.inventoryCheck)} />
            <Route path={ROUTES.MANAGER.stockTransactions} element={withFallback(<ManagerStockTransactions />, FALLBACK.stockTransactions)} />
            <Route path={ROUTES.MANAGER.damagedGoods} element={withFallback(<ManagerDamagedGoods />, FALLBACK.damagedGoods)} />
            <Route path={ROUTES.MANAGER.requestQuotes} element={withFallback(<ManagerRequestQuotes />, FALLBACK.requestQuotes)} />
            <Route path={ROUTES.MANAGER.supportRequests} element={withFallback(<SupportRequests />, FALLBACK.supportRequests)} />
            <Route path={ROUTES.MANAGER.receiptVouchers} element={withFallback(<ManagerReceiptVouchers />, FALLBACK.receiptVouchers)} />
            <Route path={ROUTES.MANAGER.financialReport} element={withFallback(<FinancialReportPage />, FALLBACK.financialReport)} />
          </Route>

          {/* Staff only */}
          <Route element={<RoleGuard allowedRoles={["STAFF"]} />}>
            <Route path={ROUTES.STAFF.dashboard} element={<Suspense fallback={<StaffDashboardLoading />}><StaffDashboard /></Suspense>} />
            <Route path={ROUTES.STAFF.orders} element={withFallback(<StaffOrders />, FALLBACK.orders)} />
            <Route path={ROUTES.STAFF.purchaseReceipts} element={withFallback(<StaffPurchaseReceipts />, FALLBACK.purchaseReceipts)} />
            <Route path={ROUTES.STAFF.suppliers} element={withFallback(<StaffSuppliers />, FALLBACK.suppliers)} />
            <Route path={ROUTES.STAFF.inventoryCheck} element={withFallback(<StaffInventoryCheck />, FALLBACK.inventoryCheck)} />
            <Route path={ROUTES.STAFF.stockTransactions} element={withFallback(<StaffStockTransactions />, FALLBACK.stockTransactions)} />
            <Route path={ROUTES.STAFF.batches} element={withFallback(<StaffBatches />, FALLBACK.batches)} />
            <Route path={ROUTES.STAFF.inventory} element={withFallback(<StaffProducts />, FALLBACK.products)} />
            <Route path={ROUTES.STAFF.damagedGoods} element={withFallback(<StaffDamagedGoods />, FALLBACK.damagedGoods)} />
            <Route path={ROUTES.STAFF.requestQuotes} element={withFallback(<StaffRequestQuotes />, FALLBACK.requestQuotes)} />
            <Route path={ROUTES.STAFF.receiptVouchers} element={withFallback(<StaffReceiptVouchers />, FALLBACK.receiptVouchers)} />
            <Route path={ROUTES.STAFF.expenseVouchers} element={withFallback(<StaffExpenseVouchers />, FALLBACK.expenseVouchers)} />
          </Route>

          {/* Bakerstaff only */}
          <Route element={<RoleGuard allowedRoles={["BAKER_STAFF"]} />}>
            <Route path={ROUTES.BAKERSTAFF.dashboard} element={<Suspense fallback={<BakerstaffDashboardLoading />}><BakerstaffDashboard /></Suspense>} />
            <Route path={ROUTES.BAKERSTAFF.recipes} element={withFallback(<MyRecipes />, FALLBACK.myRecipes)} />
            <Route path={ROUTES.BAKERSTAFF.recipeCreate} element={withFallback(<RecipeEditor />, FALLBACK.recipeEditor)} />
            <Route path={ROUTES.BAKERSTAFF.recipeEditPattern} element={withFallback(<RecipeEditor />, FALLBACK.recipeEditor)} />
            <Route path={ROUTES.BAKERSTAFF.recipeDetailPattern} element={withFallback(<RecipeDetail />, FALLBACK.recipeDetail)} />
            <Route path={ROUTES.BAKERSTAFF.aiVideo} element={withFallback(<AIVideoGeneration />, FALLBACK.aiVideo)} />
            <Route path={ROUTES.BAKERSTAFF.aiVideoClips} element={withFallback(<AIVideoClipLibrary />, FALLBACK.aiVideoClips)} />
            <Route path={ROUTES.BAKERSTAFF.comments} element={withFallback(<CommentManagement />, FALLBACK.comments)} />
            <Route path={ROUTES.BAKERSTAFF.ratings} element={withFallback(<RatingOverview />, FALLBACK.ratings)} />
            <Route path={ROUTES.BAKERSTAFF.ingredientCatalog} element={withFallback(<IngredientCatalogPage />, FALLBACK.ingredientCatalog)} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
