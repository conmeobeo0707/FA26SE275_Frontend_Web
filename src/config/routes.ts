import type { UserRole } from "@/types";

/**
 * Centralized route path constants. Import these instead of hardcoding
 * path strings across pages/components/links.
 */
export const ROUTES = {
  // Public
  home: "/",
  login: "/login",
  register: "/register",
  verifyEmail: "/verify-email",
  onboarding: "/onboarding",
  forgotPassword: "/forgot-password",
  resetPassword: "/reset-password",
  unauthorized: "/unauthorized",
  customerNotice: "/customer-notice",

  // Authenticated common
  dashboard: "/dashboard",
  profile: "/profile",
  editProfile: "/profile/edit",
  settings: "/settings",
  notifications: "/notifications",

  // Feature (shared across roles)
  recipes: "/recipes",
  recipeDetails: (id: string) => `/recipes/${id}`,
  recipeDetailsPattern: "/recipes/:id",
  support: "/support",

  // Admin
  ADMIN: {
    dashboard: "/admin/dashboard",
    customers: "/admin/customers",
    staff: "/admin/staff",
    recommendationKnowledge: "/admin/recommendations/knowledge",
    recommendationTraining: "/admin/recommendations/train",
    hobbies: "/admin/hobbies",
    allergens: "/admin/allergens",
  },

  // Manager (was Store)
  MANAGER: {
    dashboard: "/manager/dashboard",
    products: "/manager/products",
    productCreate: "/manager/products/create",
    productEdit: (id: string) => `/manager/products/${id}/edit`,
    productEditPattern: "/manager/products/:productId/edit",
    productCategories: "/manager/product-categories",
    orders: "/manager/orders",
    vouchers: "/manager/vouchers",
    expenseVouchers: "/manager/expense-vouchers",
    cashFlow: "/manager/cash-flow",
    supplierDebt: "/manager/supplier-debt",
    suppliers: "/manager/suppliers",
    inventory: "/manager/inventory",
    purchaseReceipts: "/manager/purchase-receipts",
    inventoryCheck: "/manager/inventory-check",
    stockTransactions: "/manager/stock-transactions",
    damagedGoods: "/manager/damaged-goods",
    requestQuotes: "/manager/request-quotes",
    supportRequests: "/manager/support-requests",
    receiptVouchers: "/manager/receipt-vouchers",
    financialReport: "/manager/financial-report",
  },

  // Staff (was QA Staff + Staff Helper)
  STAFF: {
    dashboard: "/staff/dashboard",
    orders: "/staff/orders",
    purchaseReceipts: "/staff/purchase-receipts",
    suppliers: "/staff/suppliers",
    inventoryCheck: "/staff/inventory-check",
    stockTransactions: "/staff/stock-transactions",
    batches: "/staff/batches",
    inventory: "/staff/inventory",
    damagedGoods: "/staff/damaged-goods",
    requestQuotes: "/staff/request-quotes",
    receiptVouchers: "/staff/receipt-vouchers",
    expenseVouchers: "/staff/expense-vouchers",
  },

  // Bakerstaff (was Baker)
  BAKERSTAFF: {
    dashboard: "/bakerstaff/dashboard",
    recipes: "/bakerstaff/recipes",
    recipeCreate: "/bakerstaff/recipes/create",
    recipeEdit: (id: string) => `/bakerstaff/recipes/${id}/edit`,
    recipeEditPattern: "/bakerstaff/recipes/:id/edit",
    recipeDetail: (id: string) => `/bakerstaff/recipes/${id}`,
    recipeDetailPattern: "/bakerstaff/recipes/:id",
    aiVideo: "/bakerstaff/ai-video",
    aiVideoClips: "/bakerstaff/ai-video/clips",
    comments: "/bakerstaff/comments",
    ratings: "/bakerstaff/ratings",
    ingredientCatalog: "/bakerstaff/ingredient-catalog",
  },
} as const;

const DASHBOARD_PATH_BY_ROLE: Partial<Record<UserRole, string>> = {
  ADMIN: ROUTES.ADMIN.dashboard,
  MANAGER: ROUTES.MANAGER.dashboard,
  STAFF: ROUTES.STAFF.dashboard,
  BAKER_STAFF: ROUTES.BAKERSTAFF.dashboard,
};

/** Role-prefixed dashboard path (e.g. "/staff/dashboard"). Falls back to the generic /dashboard route for roles without one (CUSTOMER never reaches the web dashboard). */
export function dashboardPathForRole(role: UserRole): string {
  return DASHBOARD_PATH_BY_ROLE[role] ?? ROUTES.dashboard;
}

/** Page a guard bounced the user away from, kept in router state as `{ from }`. */
export interface RedirectFrom {
  pathname: string;
  search?: string;
  hash?: string;
}

/** Router state ProtectedRoute attaches when redirecting to /login or /onboarding. */
export interface RedirectState {
  from?: RedirectFrom;
}

const PATH_PREFIX_BY_ROLE: Partial<Record<UserRole, string>> = {
  ADMIN: "/admin",
  MANAGER: "/manager",
  STAFF: "/staff",
  BAKER_STAFF: "/bakerstaff",
};

/** Authenticated pages every web role can open. */
const SHARED_AUTHENTICATED_PATHS: readonly string[] = [
  ROUTES.profile,
  ROUTES.editProfile,
  ROUTES.settings,
  ROUTES.notifications,
  ROUTES.support,
];

/**
 * Where to send a user after login (or onboarding): back to the page they
 * originally asked for, query and hash included, when their role may open it;
 * otherwise their role's dashboard. A page for another role (e.g. an /admin
 * link opened by a staff account) falls back to the dashboard instead of
 * landing on /unauthorized.
 */
export function postLoginPath(role: UserRole, from?: RedirectFrom | null): string {
  const fallback = dashboardPathForRole(role);
  const pathname = from?.pathname;
  if (!pathname || !pathname.startsWith("/") || pathname.startsWith("//")) return fallback;

  const prefix = PATH_PREFIX_BY_ROLE[role];
  const allowed =
    (prefix !== undefined && pathname.startsWith(`${prefix}/`)) || SHARED_AUTHENTICATED_PATHS.includes(pathname);
  if (!allowed) return fallback;

  return `${pathname}${from?.search ?? ""}${from?.hash ?? ""}`;
}
