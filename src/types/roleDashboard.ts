import type { ApiReplacementCause, ApiSupportRequestReason } from "./supportApi";

/**
 * Responses of the role dashboards (`report/controller/*DashboardController.java`).
 * `...Rate` fields are already percentages; `null` means "not enough data", not 0.
 */
export interface DateRangeParams {
  /** yyyy-MM-dd */
  from?: string;
  /** yyyy-MM-dd */
  to?: string;
}
interface DateRange {
  from: string;
  to: string;
}

// ===== ADMIN =====
export type CustomerFunnelStep = "REGISTERED" | "VERIFIED" | "ENGAGED" | "PURCHASED" | "REPURCHASED";
export interface CustomerFunnel extends DateRange {
  steps: { key: CustomerFunnelStep; count: number }[];
}
export interface CustomerActivity extends DateRange {
  totals: { newCustomers: number; newVerifiedCustomers: number; activeCustomers: number };
  points: { date: string; newCustomers: number; activeCustomers: number }[];
}
export interface AiUsage extends DateRange {
  totals: {
    ingredientImage: number;
    recipeVideo: number;
    aiCustomers: number;
    activeCustomers: number;
    adoptionRate: number | null;
  };
  points: { date: string; ingredientImage: number; recipeVideo: number }[];
}
export type AiErrorGroup = "CAPACITY" | "SYSTEM" | "INPUT" | "UNKNOWN";
export interface AiReliability extends DateRange {
  /** Always RECIPE_VIDEO, then INGREDIENT_IMAGE. */
  features: {
    feature: "RECIPE_VIDEO" | "INGREDIENT_IMAGE";
    succeeded: number;
    failed: number;
    successRate: number | null;
    medianSeconds: number | null;
    errors: { group: AiErrorGroup; code: string | null; count: number }[];
  }[];
}
export interface AiConversion extends DateRange {
  windowDays: number;
  aiCustomers: number;
  purchasedCustomers: number;
  conversionRate: number | null;
}
export interface ModelScore {
  /** 0-1, not a percentage. */
  hitRate: number;
  /** 0-1, not a percentage. */
  mrr: number;
}
export interface RecommendationPerformance extends DateRange {
  views: { recommended: number; total: number };
  bookmarks: { recommended: number; total: number };
  points: { date: string; recommendedViews: number; otherViews: number }[];
  /** Newest first, every training run, not limited by from/to. */
  models: {
    version: number;
    active: boolean;
    trainedAt: string;
    evalK: number;
    testCustomers: number;
    baseline: ModelScore;
    defaults: ModelScore;
    trained: ModelScore;
  }[];
}

// ===== MANAGER =====
export interface TopProducts extends DateRange {
  items: {
    productId: string;
    name: string;
    categoryName: string | null;
    imageUrl: string | null;
    orderCount: number;
    baseQuantity: number;
    baseUnitName: string | null;
    revenue: number;
  }[];
}
export interface InventoryHealth {
  lowStockCount: number;
  stockValue: number;
  expiredValue: number;
  expiringValue: number;
  slowItems: {
    productId: string;
    name: string;
    quantity: number;
    stockValue: number;
    nearestExpiry: string | null;
    lastSoldAt: string | null;
  }[];
}
export interface DiscountReport extends DateRange {
  vouchers: { code: string; orderCount: number; discount: number; revenue: number }[];
  manual: {
    userId: string;
    fullName: string;
    orderCount: number;
    discountedOrders: number;
    discount: number;
    discountRate: number | null;
  }[];
}
export interface OrderIssues extends DateRange {
  createdOrders: number;
  cancelled: number;
  returned: number;
  failureRate: number | null;
  returnedShippingFee: number;
  requests: {
    reason: ApiSupportRequestReason;
    /** Only known once a replacement order was created. */
    cause: ApiReplacementCause | null;
    count: number;
    open: number;
    medianHours: number | null;
  }[];
}
export interface CashFlowReport {
  /** yyyy-MM */
  from: string;
  /** yyyy-MM */
  to: string;
  months: { month: string; cashIn: number; expenses: number; supplierPayments: number; net: number }[];
  totalSupplierDebt: number;
  supplierDebts: { supplierId: string; name: string; debt: number; oldestReceiptDate: string }[];
}

// ===== STAFF =====
export type StaffWorkKey =
  | "ORDER_CONFIRM"
  | "ORDER_SHIP"
  | "SHIPMENT_ISSUE"
  | "QUOTE_CLAIM"
  | "QUOTE_HANDLE"
  | "STOCKTAKE_COUNT"
  | "DISPOSAL_START"
  | "DISPOSAL_FINISH"
  | "STOCK_IN_COMPLETE";
export interface StaffWorkQueue {
  items: { key: StaffWorkKey; scope: "SHARED" | "MINE"; count: number }[];
}
export interface ExpirySummary {
  expiredWithoutDisposal: number;
  expiredPendingDisposal: number;
  upcoming: { fromDay: number; toDay: number; lotCount: number }[];
}
export interface RestockList {
  items: {
    productId: string;
    name: string;
    unitName: string | null;
    stock: number;
    minStock: number;
    dailySales: number;
    daysLeft: number | null;
  }[];
}
export interface OrderFlow extends DateRange {
  points: { date: string; incoming: number; confirmed: number }[];
}
export interface ProcessingTime extends DateRange {
  steps: { key: "CONFIRM" | "PREPARE" | "DELIVERY"; medianMinutes: number | null; orderCount: number }[];
}

// ===== BAKER_STAFF =====
export type RecipeDashboardScope = "MINE" | "ALL";
export type BakerTodoKey =
  | "UNANSWERED_COMMENT"
  | "INGREDIENT_APPROVAL"
  | "TOOL_APPROVAL"
  | "UNIT_APPROVAL"
  | "VEGETARIAN_TAG"
  | "VIDEO_FAILED"
  | "STALE_DRAFT";
export interface BakerTodo {
  items: { key: BakerTodoKey; count: number }[];
}
export interface RecipeEngagement extends DateRange {
  totals: { views: number; viewers: number; bookmarks: number };
  points: { date: string; views: number; bookmarks: number }[];
}
export interface RecipePerformance extends DateRange {
  items: {
    recipeId: string;
    title: string;
    viewers: number;
    savers: number;
    saveRate: number | null;
    averageRating: number;
    ratingCount: number;
  }[];
}
export interface RatingSummary {
  distribution: { score: number; count: number }[];
  lowRated: { recipeId: string; title: string; averageRating: number; ratingCount: number }[];
}
export interface ContentGap {
  categories: { id: string | null; name: string | null; recipes: number; views: number; viewsPerRecipe: number }[];
  customersBySkill: { key: "BEGINNER" | "INTERMEDIATE" | "ADVANCED" | "UNKNOWN"; count: number }[];
  recipesByDifficulty: { key: "EASY" | "MEDIUM" | "HARD"; count: number }[];
}
