import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Cpu, Library, RefreshCw, ShieldAlert, Sparkles, UserCog, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { LinesSkeleton } from "@/components/ui/skeleton-patterns";
import { IconCircle } from "@/components/common/IconCircle";
import { EmptyState } from "@/components/common/EmptyState";
import { AiCards } from "@/components/dashboard/admin/AiCards";
import { CustomerCards } from "@/components/dashboard/admin/CustomerCards";
import { RecommendationCards } from "@/components/dashboard/admin/RecommendationCards";
import { RangeFilter } from "@/components/dashboard/RangeFilter";
import { ROUTES } from "@/config/routes";
import { useDashboardRange } from "@/hooks/useDashboardRange";
import { formatNumber } from "@/lib/format";
import { recommendationApiService } from "@/services/recommendationApiService";
import { AdminDashboardSummaryCards } from "./AdminDashboardSummaryCards";
import type { KnowledgeResponse } from "@/types";

const TOP_HOBBIES = 5;

/** Load one async section independently, so a failing endpoint only breaks its own card. */
function useSection<T>(load: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(false);

  const run = useCallback(async () => {
    setIsLoading(true);
    setError(false);
    try {
      setData(await load());
    } catch {
      setError(true);
    } finally {
      setIsLoading(false);
    }
  }, [load]);

  useEffect(() => {
    void run();
  }, [run]);

  return { data, isLoading, error, reload: run };
}

function SectionError({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center gap-3 py-8 text-center">
      <p className="text-sm text-destructive">Không tải được dữ liệu.</p>
      <Button variant="outline" size="sm" onClick={onRetry}>
        <RefreshCw className="h-4 w-4" />
        Thử lại
      </Button>
    </div>
  );
}

// function RecommendationStats({ section }: { section: ReturnType<typeof useSection<KnowledgeResponse>> }) {
//   if (section.isLoading) {
//     return (
//       <div className="grid gap-4 sm:grid-cols-3">
//         {Array.from({ length: 3 }).map((_, i) => (
//           <StatCardSkeleton key={i} />
//         ))}
//       </div>
//     );
//   }
//   if (section.error || !section.data) {
//     return (
//       <Card>
//         <CardContent>
//           <SectionError onRetry={() => void section.reload()} />
//         </CardContent>
//       </Card>
//     );
//   }
//   const k = section.data;
//   return (
//     <div className="grid gap-4 sm:grid-cols-3">
//       <StatCard
//         label="Nguyên liệu"
//         value={formatNumber(k.ingredients)}
//         icon={Carrot}
//         description="Trong các công thức đã publish"
//       />
//       <StatCard label="Lượt thích" value={formatNumber(k.likes)} icon={Heart} description="Bookmark + đánh giá 4–5★" />
//       <StatCard
//         label="Model gợi ý"
//         value={k.activeModelVersion === null ? "Mặc định" : `v${k.activeModelVersion}`}
//         icon={Cpu}
//         description={k.activeModelVersion === null ? "Chưa có model huấn luyện" : "Model đã huấn luyện đang dùng"}
//       />
//     </div>
//   );
// }

function TopHobbiesCard({ section }: { section: ReturnType<typeof useSection<KnowledgeResponse>> }) {
  const hobbies = (section.data?.learnedHobbies ?? []).slice(0, TOP_HOBBIES);
  const max = Math.max(...hobbies.map((h) => h.likes), 0);

  return (
    <Card className="lg:col-span-2">
      <CardHeader className="flex flex-row items-start justify-between gap-2 space-y-0">
        <div className="flex items-start gap-3">
          <IconCircle icon={Sparkles} size="sm" tone="primary" />
          <div>
            <CardTitle className="text-base">Sở thích được yêu thích nhất</CardTitle>
            <CardDescription>Theo lượt bookmark và đánh giá 4–5★ của khách có sở thích đó</CardDescription>
          </div>
        </div>
        <Button variant="ghost" size="sm" asChild>
          <Link to={ROUTES.ADMIN.recommendationKnowledge}>
            Chi tiết
            <ArrowRight className="h-4 w-4" />
          </Link>
        </Button>
      </CardHeader>
      <CardContent>
        {section.isLoading ? (
          <LinesSkeleton lines={TOP_HOBBIES} className="h-8 w-full" />
        ) : section.error ? (
          <SectionError onRetry={() => void section.reload()} />
        ) : hobbies.length === 0 ? (
          <EmptyState compact title="Chưa có dữ liệu sở thích." />
        ) : (
          <ul className="flex flex-col gap-4">
            {hobbies.map((hobby) => {
              const top = hobby.categories[0];
              return (
                <li key={hobby.hobby} className="flex flex-col gap-1.5">
                  <div className="flex items-baseline justify-between gap-2 text-sm">
                    <span className="truncate font-medium">{hobby.hobby}</span>
                    <span className="shrink-0 tabular-nums text-muted-foreground">
                      {formatNumber(hobby.likes)} lượt thích
                    </span>
                  </div>
                  <Progress value={max > 0 ? (hobby.likes / max) * 100 : 0} />
                  {top && (
                    <p className="text-xs text-muted-foreground">
                      Thích nhất: {top.category ?? "(Danh mục không xác định)"} · ×{top.lift.toFixed(1)}
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

const QUICK_LINKS = [
  { to: ROUTES.ADMIN.staff, label: "Quản lý nhân sự", description: "Tạo, phân quyền, khóa tài khoản", icon: UserCog },
  { to: ROUTES.ADMIN.customers, label: "Quản lý khách hàng", description: "Thông tin và trạng thái khách", icon: Users },
  { to: ROUTES.ADMIN.hobbies, label: "Sở thích", description: "Danh sách sở thích khách chọn", icon: Sparkles },
  { to: ROUTES.ADMIN.allergens, label: "Chất gây dị ứng", description: "Danh mục dị ứng khách khai báo", icon: ShieldAlert },
  { to: ROUTES.ADMIN.recommendationKnowledge, label: "Kho tri thức gợi ý", description: "Dữ liệu hệ thống đã học", icon: Library },
  { to: ROUTES.ADMIN.recommendationTraining, label: "Huấn luyện model", description: "Học lại trọng số gợi ý", icon: Cpu },
];

function QuickLinksCard() {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Truy cập nhanh</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-1">
        {QUICK_LINKS.map((item) => (
          <Link
            key={item.to}
            to={item.to}
            className="group flex items-center gap-3 rounded-lg p-2 transition-colors hover:bg-muted"
          >
            <IconCircle icon={item.icon} size="sm" tone="mutedPrimary" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium">{item.label}</p>
              <p className="truncate text-xs text-muted-foreground">{item.description}</p>
            </div>
            <ArrowRight className="h-4 w-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
          </Link>
        ))}
      </CardContent>
    </Card>
  );
}

const loadKnowledge = () => recommendationApiService.getKnowledge();

/**
 * Admin dashboard. Account count cards come from `GET /api/v1/admin/dashboard/summary`; the customer, AI and
 * recommendation blocks follow the 7/30/90-day filter, the rest is a snapshot.
 */
export function AdminDashboard() {
  const knowledge = useSection(loadKnowledge);
  const { days, setDays, range } = useDashboardRange();

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-medium text-muted-foreground">Tổng quan</h2>
        <AdminDashboardSummaryCards />
      </section>

      {/* <section className="flex flex-col gap-3">
        <h2 className="text-sm font-medium text-muted-foreground">Hệ thống gợi ý công thức</h2>
        <RecommendationStats section={knowledge} />
      </section> */}

      <section className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-medium text-muted-foreground">Khách hàng và AI theo kỳ</h2>
          <RangeFilter value={days} onChange={setDays} />
        </div>
        <CustomerCards range={range} />
        <AiCards range={range} />
        <RecommendationCards range={range} />
      </section>

      <div className="grid gap-6 lg:grid-cols-3">
        <TopHobbiesCard section={knowledge} />
        <QuickLinksCard />
      </div>
    </div>
  );
}
