/**
 * Centralized route path constants. Import these instead of hardcoding
 * path strings across pages/components/links.
 */
export const ROUTES = {
  // Public
  home: "/",
  login: "/login",
  register: "/register",
  forgotPassword: "/forgot-password",
  resetPassword: "/reset-password",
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
  createRecipe: "/recipes/create",
  favorites: "/favorites",
  reports: "/reports",
  support: "/support",

  // Admin
  adminUsers: "/admin/users",
  adminStaff: "/admin/staff",
  adminStores: "/admin/stores",
  adminReports: "/admin/reports",
  adminModeration: "/admin/moderation",

  // Staff
  staffSupport: "/staff/support",
  staffReports: "/staff/reports",
  staffModeration: "/staff/moderation",

  // Store
  storeProducts: "/store/products",
  storeCampaigns: "/store/campaigns",
  storeAnalytics: "/store/analytics",
  storeForecasting: "/store/forecasting",

  // Baker
  bakerMyRecipes: "/baker/my-recipes",
  bakerRecommendations: "/baker/recommendations",
} as const;
