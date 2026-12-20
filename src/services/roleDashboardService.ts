import type {
  AiConversion, AiReliability, AiUsage, ApiEnvelope, BakerTodo, CashFlowReport, ContentGap, CustomerActivity,
  CustomerFunnel, DateRangeParams, DiscountReport, ExpirySummary, InventoryHealth, OrderFlow, OrderIssues,
  ProcessingTime, RatingSummary, RecipeDashboardScope, RecipeEngagement, RecipePerformance,
  RecommendationPerformance, RestockList, StaffWorkQueue, TopProducts,
} from "@/types";
import api from "./api";

async function get<T>(url: string, params?: object): Promise<T> {
  const res = await api.get<ApiEnvelope<T>>(url, { params });
  return res.data.data;
}

const ADMIN = "/api/v1/admin/dashboard";
const MANAGER = "/api/v1/staff/reports";
const STAFF = "/api/v1/staff/dashboard";
const BAKER = "/api/v1/recipes/dashboard";

/** Read-only numbers for the four role dashboards. Each role may only call its own group (403 otherwise). */
export const roleDashboardService = {
  // ADMIN
  customerFunnel: (range?: DateRangeParams) => get<CustomerFunnel>(`${ADMIN}/customer-funnel`, range),
  customerActivity: (range?: DateRangeParams) => get<CustomerActivity>(`${ADMIN}/customer-activity`, range),
  aiUsage: (range?: DateRangeParams) => get<AiUsage>(`${ADMIN}/ai-usage`, range),
  aiReliability: (range?: DateRangeParams) => get<AiReliability>(`${ADMIN}/ai-reliability`, range),
  aiConversion: (range?: DateRangeParams) => get<AiConversion>(`${ADMIN}/ai-conversion`, range),
  recommendationPerformance: (range?: DateRangeParams) =>
    get<RecommendationPerformance>(`${ADMIN}/recommendation-performance`, range),

  // MANAGER
  topProducts: (params?: DateRangeParams & { limit?: number }) => get<TopProducts>(`${MANAGER}/top-products`, params),
  inventoryHealth: () => get<InventoryHealth>(`${MANAGER}/inventory-health`),
  discounts: (range?: DateRangeParams) => get<DiscountReport>(`${MANAGER}/discounts`, range),
  orderIssues: (range?: DateRangeParams) => get<OrderIssues>(`${MANAGER}/order-issues`, range),
  /** from, to: yyyy-MM */
  cashFlow: (range?: DateRangeParams) => get<CashFlowReport>(`${MANAGER}/cash-flow`, range),

  // STAFF
  workQueue: () => get<StaffWorkQueue>(`${STAFF}/work-queue`),
  expirySummary: () => get<ExpirySummary>(`${STAFF}/expiry-summary`),
  restockList: (limit?: number) => get<RestockList>(`${STAFF}/restock-list`, { limit }),
  orderFlow: (range?: DateRangeParams) => get<OrderFlow>(`${STAFF}/order-flow`, range),
  /** Not shown to users yet: can be 7 hours off until the BE stores every timestamp in UTC. */
  processingTime: (range?: DateRangeParams) => get<ProcessingTime>(`${STAFF}/processing-time`, range),

  // BAKER_STAFF
  bakerTodo: (scope: RecipeDashboardScope) => get<BakerTodo>(`${BAKER}/todo`, { scope }),
  engagement: (scope: RecipeDashboardScope, range?: DateRangeParams) =>
    get<RecipeEngagement>(`${BAKER}/engagement`, { scope, ...range }),
  recipePerformance: (scope: RecipeDashboardScope, params?: DateRangeParams & { limit?: number }) =>
    get<RecipePerformance>(`${BAKER}/recipe-performance`, { scope, ...params }),
  ratingSummary: (scope: RecipeDashboardScope) => get<RatingSummary>(`${BAKER}/rating-summary`, { scope }),
  contentGap: () => get<ContentGap>(`${BAKER}/content-gap`),
};
