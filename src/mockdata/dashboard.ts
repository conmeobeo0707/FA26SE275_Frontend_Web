import {
  Users,
  Store,
  ShieldAlert,
  UserCog,
  Ticket,
  AlertTriangle,
  CheckCircle2,
  Megaphone,
  Eye,
  Sparkles,
  TrendingUp,
  BookmarkCheck,
  ChefHat,
  Star,
  Wand2,
} from "lucide-react";
import type { DashboardStat } from "@/types";

export const mockAdminDashboard = {
  stats: [
    { label: "Total Users", value: "12,480", icon: Users, description: "Across all roles" },
    { label: "Active Stores", value: 86, icon: Store, description: "Verified vendors" },
    { label: "Staff Members", value: 14, icon: UserCog, description: "Support & moderation" },
    { label: "Pending Reports", value: 23, icon: ShieldAlert, description: "Awaiting review" },
  ] satisfies DashboardStat[],
  recentReports: [
    { id: "r1", subject: "Recipe: Spicy Banh Mi", reason: "Inappropriate image", status: "pending" },
    { id: "r2", subject: "Comment on Sourdough Bread", reason: "Spam link", status: "pending" },
    { id: "r3", subject: "Store: QuickBake Supplies", reason: "Misleading listing", status: "resolved" },
  ],
  recentUsers: [
    { id: "u1", name: "Minh Pham", role: "baker", joinedAt: "2 hours ago" },
    { id: "u2", name: "The Flour Mill", role: "store", joinedAt: "5 hours ago" },
    { id: "u3", name: "Lisa Vu", role: "baker", joinedAt: "1 day ago" },
  ],
  aiModerationOverview: [
    { id: "m1", item: "Recipe: Extreme Sugar Cake", action: "Auto-flagged", confidence: 0.92 },
    { id: "m2", item: "Comment on Croissants", action: "Auto-approved", confidence: 0.98 },
    { id: "m3", item: "Recipe image upload", action: "Under review", confidence: 0.61 },
  ],
};

export const mockStaffDashboard = {
  stats: [
    { label: "Open Tickets", value: 18, icon: Ticket, description: "Unassigned or active" },
    { label: "Reports Pending", value: 9, icon: AlertTriangle, description: "Needs QA review" },
    { label: "High Priority Cases", value: 3, icon: ShieldAlert, description: "SLA at risk" },
    { label: "Resolved Today", value: 12, icon: CheckCircle2, description: "Closed tickets" },
  ] satisfies DashboardStat[],
  recentSupportRequests: [
    { id: "s1", user: "Kim Anh", topic: "Can't upload recipe video", status: "open" },
    { id: "s2", user: "David Ho", topic: "Payment question for store plan", status: "waiting" },
    { id: "s3", user: "Rosa M.", topic: "Report false positive", status: "open" },
  ],
  moderationQueue: [
    { id: "q1", item: "Recipe: 'Ultimate Carbonara'", flaggedBy: "AI", reason: "Possible duplicate content" },
    { id: "q2", item: "Comment thread on Tiramisu", flaggedBy: "User report", reason: "Offensive language" },
  ],
};

export const mockStoreDashboard = {
  stats: [
    { label: "Active Campaigns", value: 4, icon: Megaphone, description: "Currently running" },
    { label: "Product Views", value: "8,920", icon: Eye, description: "Last 30 days" },
    { label: "Recipe Matches", value: 57, icon: Sparkles, description: "AI-matched ingredients" },
    { label: "Trending Ingredients", value: 6, icon: TrendingUp, description: "This week" },
  ] satisfies DashboardStat[],
  campaignPerformance: [
    { id: "c1", name: "Autumn Flour Sale", reach: "12.4k", ctr: "3.2%", status: "active" },
    { id: "c2", name: "Baking Tools Bundle", reach: "8.1k", ctr: "2.7%", status: "active" },
    { id: "c3", name: "Back to Baking Promo", reach: "15.9k", ctr: "4.1%", status: "ended" },
  ],
  popularIngredients: [
    { id: "i1", name: "Bread Flour", trend: "+18%" },
    { id: "i2", name: "Cocoa Powder", trend: "+12%" },
    { id: "i3", name: "Active Dry Yeast", trend: "+9%" },
  ],
};

export const mockBakerDashboard = {
  stats: [
    { label: "Saved Recipes", value: 24, icon: BookmarkCheck, description: "In your favorites" },
    { label: "Recipes Created", value: 7, icon: ChefHat, description: "Published by you" },
    { label: "Recipes Completed", value: 31, icon: Star, description: "Marked as cooked" },
    { label: "Recommendations", value: 12, icon: Wand2, description: "New AI suggestions" },
  ] satisfies DashboardStat[],
  recommendedRecipes: ["recipe-2", "recipe-3", "recipe-4"],
  recentlyViewed: ["recipe-1", "recipe-4"],
  myRecipes: ["recipe-1", "recipe-2"],
};
