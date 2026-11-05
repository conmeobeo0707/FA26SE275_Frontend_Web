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
  storeSetup: "/store/setup",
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
    users: "/admin/users",
    staff: "/admin/staff",
    stores: "/admin/stores",
    reports: "/admin/reports",
    moderation: "/admin/moderation",
  },

  // Manager (was Store)
  MANAGER: {
    products: "/manager/products",
    orders: "/manager/orders",
    payments: "/manager/payments",
    expenseVouchers: "/manager/expense-vouchers",
    cashFlow: "/manager/cash-flow",
    supplierDebt: "/manager/supplier-debt",
    suppliers: "/manager/suppliers",
    inventory: "/manager/inventory",
    shrinkage: "/manager/shrinkage",
    damagedGoods: "/manager/damaged-goods",
    requestQuotes: "/manager/request-quotes",
    receiptVouchers: "/manager/receipt-vouchers",
  },

  // Staff (was QA Staff + Staff Helper)
  STAFF: {
    orders: "/staff/orders",
    purchaseReceipts: "/staff/purchase-receipts",
    suppliers: "/staff/suppliers",
    inventoryCheck: "/staff/inventory-check",
    batches: "/staff/batches",
    inventory: "/staff/inventory",
    damagedGoods: "/staff/damaged-goods",
    requestQuotes: "/staff/request-quotes",
    receiptVouchers: "/staff/receipt-vouchers",
  },

  // Bakerstaff (was Baker)
  BAKERSTAFF: {
    recipes: "/bakerstaff/recipes",
    recipeCreate: "/bakerstaff/recipes/create",
    recipeEdit: (id: string) => `/bakerstaff/recipes/${id}/edit`,
    recipeEditPattern: "/bakerstaff/recipes/:id/edit",
    recipeDetail: (id: string) => `/bakerstaff/recipes/${id}`,
    recipeDetailPattern: "/bakerstaff/recipes/:id",
    aiVideo: "/bakerstaff/ai-video",
    comments: "/bakerstaff/comments",
    ratings: "/bakerstaff/ratings",
  },
} as const;
