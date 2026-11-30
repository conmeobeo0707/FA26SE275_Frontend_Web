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
  reports: "/reports",
  support: "/support",

  // Admin
  ADMIN: {
    dashboard: "/admin/dashboard",
    customers: "/admin/customers",
    staff: "/admin/staff",
    reports: "/admin/reports",
    moderation: "/admin/moderation",
    recommendationKnowledge: "/admin/recommendations/knowledge",
    recommendationTraining: "/admin/recommendations/train",
    hobbies: "/admin/hobbies",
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
