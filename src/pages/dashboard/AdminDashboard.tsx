import { useCallback, useEffect, useState, type ComponentType } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Cpu, Library, RefreshCw, ShieldAlert, Sparkles, UserCog, Users } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { LinesSkeleton, ListItemCardSkeleton } from "@/components/ui/skeleton-patterns";
import { IconCircle } from "@/components/common/IconCircle";
import { AiCards } from "@/components/dashboard/admin/AiCards";
import { CustomerCards } from "@/components/dashboard/admin/CustomerCards";
import { RecommendationCards } from "@/components/dashboard/admin/RecommendationCards";
import { RangeFilter } from "@/components/dashboard/RangeFilter";
import { ROUTES } from "@/config/routes";
import { useDashboardRange } from "@/hooks/useDashboardRange";
import { formatNumber, formatRelativeTimeUtc } from "@/lib/format";
import { STATUS_TONE_CLASS } from "@/lib/statusStyles";
import { adminAccountService } from "@/services/adminAccountService";
import { adminCustomerService } from "@/services/adminCustomerService";
import { recommendationApiService } from "@/services/recommendationApiService";
import { AdminDashboardInsightCards } from "./AdminDashboardInsightCards";
import { AdminDashboardSummaryCards } from "./AdminDashboardSummaryCards";
import { AccountStatus, StaffRole, type KnowledgeResponse } from "@/types";

const RECENT_LIMIT = 5;
const TOP_HOBBIES = 5;

const ROLE_LABELS: Record<StaffRole, string> = {
  [StaffRole.Staff]: "Nhân viên",
  [StaffRole.Manager]: "Quản lý",
  [StaffRole.BakerStaff]: "Nhân viên làm bánh",
};

const STATUS_LABELS: Record<AccountStatus, { label: string; className: string }> = {
  [AccountStatus.Active]: { label: "Hoạt động", className: STATUS_TONE_CLASS.success },
  [AccountStatus.Blocked]: { label: "Bị khóa", className: STATUS_TONE_CLASS.danger },
  [AccountStatus.Inactive]: { label: "Ngừng", className: STATUS_TONE_CLASS.warning },
};

interface RecentAccount {
  id: string;
  name: string;
  avatarUrl?: string;
  subtitle: string;
  status: AccountStatus;
  createdAt: string;
}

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

function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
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

function RecentAccountsCard({
  title,
  description,
  icon,
  viewAllTo,
  section,
}: {
  title: string;
  description: string;
  icon: ComponentType<{ className?: string }>;
  viewAllTo: string;
  section: ReturnType<typeof useSection<RecentAccount[]>>;
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-2 space-y-0">
        <div className="flex items-start gap-3">
          <IconCircle icon={icon} size="sm" tone="primary" />
          <div>
            <CardTitle className="text-base">{title}</CardTitle>
            <CardDescription>{description}</CardDescription>
          </div>
        </div>
        <Button variant="ghost" size="sm" asChild>
          <Link to={viewAllTo}>
            Xem tất cả
            <ArrowRight className="h-4 w-4" />
          </Link>
        </Button>
      </CardHeader>
      <CardContent>
        {section.isLoading ? (
          <ListItemCardSkeleton items={RECENT_LIMIT} />
        ) : section.error ? (
          <SectionError onRetry={() => void section.reload()} />
        ) : !section.data || section.data.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">Chưa có tài khoản nào.</p>
        ) : (
          <ul className="flex flex-col divide-y">
            {section.data.map((account) => (
              <li key={account.id} className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
                <Avatar className="size-9">
                  {account.avatarUrl && <AvatarImage src={account.avatarUrl} alt={account.name} />}
                  <AvatarFallback className="text-xs">{initials(account.name)}</AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{account.name}</p>
                  <p className="truncate text-xs text-muted-foreground">{account.subtitle}</p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1">
                  <Badge className={STATUS_LABELS[account.status]?.className ?? STATUS_TONE_CLASS.neutral}>
                    {STATUS_LABELS[account.status]?.label ?? account.status}
                  </Badge>
                  <span className="text-xs text-muted-foreground">{formatRelativeTimeUtc(account.createdAt)}</span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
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
          <p className="py-8 text-center text-sm text-muted-foreground">Chưa có dữ liệu sở thích.</p>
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

// Both list endpoints already default to newest first (accounts: createdAt desc, customers: user.createdAt desc).
const loadRecentStaff = async (): Promise<RecentAccount[]> => {
  const page = await adminAccountService.list({ page: 0, size: RECENT_LIMIT });
  return page.content.map((a) => ({
    id: a.id,
    name: a.fullName,
    avatarUrl: a.avatarUrl,
    subtitle: `${ROLE_LABELS[a.role] ?? a.role} · ${a.email}`,
    status: a.status,
    createdAt: a.createdAt,
  }));
};

const loadRecentCustomers = async (): Promise<RecentAccount[]> => {
  const page = await adminCustomerService.list({ page: 0, size: RECENT_LIMIT });
  return page.content.map((c) => ({
    id: c.customerId,
    name: c.fullName,
    avatarUrl: c.avatarUrl,
    subtitle: c.email,
    status: c.status,
    createdAt: c.createdAt,
  }));
};

const loadKnowledge = () => recommendationApiService.getKnowledge();

/**
 * Admin dashboard. Account count cards come from `GET /api/v1/admin/dashboard/summary`; the customer, AI and
 * recommendation blocks follow the 7/30/90-day filter, the rest is a snapshot.
 */
export function AdminDashboard() {
  const knowledge = useSection(loadKnowledge);
  const recentStaff = useSection(loadRecentStaff);
  const recentCustomers = useSection(loadRecentCustomers);
  const { days, setDays, range, previous } = useDashboardRange();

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
        <AdminDashboardInsightCards range={range} previous={previous} />
        <CustomerCards range={range} />
        <AiCards range={range} />
        <RecommendationCards range={range} />
      </section>

      <div className="grid gap-6 lg:grid-cols-3">
        <TopHobbiesCard section={knowledge} />
        <QuickLinksCard />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <RecentAccountsCard
          title="Nhân sự mới nhất"
          description="Tài khoản quản lý và nhân viên vừa tạo"
          icon={UserCog}
          viewAllTo={ROUTES.ADMIN.staff}
          section={recentStaff}
        />
        <RecentAccountsCard
          title="Khách hàng mới nhất"
          description="Khách vừa đăng ký trên ứng dụng"
          icon={Users}
          viewAllTo={ROUTES.ADMIN.customers}
          section={recentCustomers}
        />
      </div>
    </div>
  );
}
