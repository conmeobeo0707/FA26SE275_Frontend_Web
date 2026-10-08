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
<<<<<<< Updated upstream
  resetPassword: "/reset-password",
=======
  storeSetup: "/store/setup",
>>>>>>> Stashed changes
  unauthorized: "/unauthorized",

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
    orderDetails: (id: string) => `/manager/orders/${id}`,
    orderDetailsPattern: "/manager/orders/:id",
    payments: "/manager/payments",
    expenseVouchers: "/manager/expense-vouchers",
    supplierDebt: "/manager/supplier-debt",
    suppliers: "/manager/suppliers",
    inventory: "/manager/inventory",
    shrinkage: "/manager/shrinkage",
  },

  // Staff (was QA Staff + Staff Helper)
  STAFF: {
    orders: "/staff/orders",
    orderDetails: (id: string) => `/staff/orders/${id}`,
    orderDetailsPattern: "/staff/orders/:id",
    goodsReceipts: "/staff/goods-receipts",
    goodsReceiptDetails: (id: string) => `/staff/goods-receipts/${id}`,
    goodsReceiptDetailsPattern: "/staff/goods-receipts/:id",
    suppliers: "/staff/suppliers",
    stocktaking: "/staff/stocktaking",
    lots: "/staff/lots",
    inventory: "/staff/inventory",
    shrinkage: "/staff/shrinkage",
  },

  // Bakerstaff (was Baker)
  BAKERSTAFF: {
    recipes: "/bakerstaff/recipes",
    recipeUpload: "/bakerstaff/recipes/new",
    recipeEdit: (id: string) => `/bakerstaff/recipes/${id}/edit`,
    recipeEditPattern: "/bakerstaff/recipes/:id/edit",
    aiVideo: "/bakerstaff/ai-video",
    comments: "/bakerstaff/comments",
    ratings: "/bakerstaff/ratings",
  },
} as const;
