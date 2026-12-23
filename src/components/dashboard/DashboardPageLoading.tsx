import type { ReactNode } from "react"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import {
  BarChartSkeleton,
  LinesSkeleton,
  ListItemCardSkeleton,
  StatCardSkeleton,
  TableRowsSkeleton,
} from "@/components/ui/skeleton-patterns"
import { cn } from "@/lib/utils"

/*
 * Suspense fallbacks while a role dashboard's code is downloading. Each one mirrors
 * the loaded page block by block (same grids, same per-card skeletons as the real
 * <DashboardCard>s), so nothing jumps when the page arrives. When a dashboard's
 * layout changes, update its skeleton here too.
 */

/** Mimics a <DashboardCard>: title + description bars in the header, then the given body. */
function CardShell({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <Card className={cn("min-w-0", className)}>
      <CardHeader>
        <Skeleton className="h-5 w-40" />
        <Skeleton className="h-3.5 w-64 max-w-full" />
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  )
}

/** Mimics the shared <PageHeader> ("Chào mừng trở lại, …") rendered by Dashboard.tsx. */
function HeaderSkeleton() {
  return (
    <div className="flex flex-col gap-2">
      <Skeleton className="h-8 w-72 max-w-full" />
      <Skeleton className="h-4 w-80 max-w-full" />
    </div>
  )
}

/** Mimics a <SegmentedFilter> (e.g. the 7/30/90-day range filter). */
function FilterSkeleton({ className }: { className?: string }) {
  return <Skeleton className={cn("h-9 w-48 rounded-md", className)} />
}

/** Mimics a small muted section heading (<h2> in AdminDashboard). */
function SectionTitleSkeleton() {
  return <Skeleton className="h-4 w-36" />
}

function StatCardsSkeleton() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {Array.from({ length: 4 }).map((_, i) => (
        <StatCardSkeleton key={i} />
      ))}
    </div>
  )
}

function Page({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-6" aria-busy="true" aria-label={label}>
      <HeaderSkeleton />
      {children}
    </div>
  )
}

/** Mirrors AdminDashboard. */
export function AdminDashboardLoading() {
  return (
    <Page label="Đang tải bảng điều khiển">
      <div className="flex flex-col gap-6">
        <section className="flex flex-col gap-3">
          <SectionTitleSkeleton />
          <StatCardsSkeleton />
        </section>

        <section className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <SectionTitleSkeleton />
            <FilterSkeleton />
          </div>
          {/* CustomerCards */}
          <div className="grid gap-4 lg:grid-cols-2">
            <CardShell>
              <LinesSkeleton lines={5} className="h-10 w-full" />
            </CardShell>
            <CardShell>
              <BarChartSkeleton height={280} />
            </CardShell>
          </div>
          {/* AiCards */}
          <div className="grid gap-4 lg:grid-cols-2">
            <CardShell>
              <BarChartSkeleton height={240} />
            </CardShell>
            <CardShell>
              <LinesSkeleton lines={6} className="h-10 w-full" />
            </CardShell>
            <CardShell className="lg:col-span-2">
              <LinesSkeleton lines={3} />
            </CardShell>
          </div>
          {/* RecommendationCards */}
          <div className="grid gap-4 lg:grid-cols-2">
            <CardShell>
              <BarChartSkeleton height={240} />
            </CardShell>
            <CardShell>
              <BarChartSkeleton bars={6} height={240} />
            </CardShell>
          </div>
        </section>

        {/* TopHobbiesCard + QuickLinksCard */}
        <div className="grid gap-6 lg:grid-cols-3">
          <CardShell className="lg:col-span-2">
            <LinesSkeleton lines={5} className="h-8 w-full" />
          </CardShell>
          <CardShell>
            <LinesSkeleton lines={6} className="h-10 w-full" />
          </CardShell>
        </div>
      </div>
    </Page>
  )
}

/** Mirrors ManagerDashboard. */
export function ManagerDashboardLoading() {
  return (
    <Page label="Đang tải bảng điều khiển">
      <div className="flex justify-end">
        <FilterSkeleton />
      </div>
      <StatCardsSkeleton />
      {/* RevenueCharts */}
      <div className="grid gap-4 lg:grid-cols-2">
        <CardShell>
          <BarChartSkeleton height={240} />
        </CardShell>
        <CardShell>
          <BarChartSkeleton height={240} />
        </CardShell>
      </div>
      {/* ProfitCharts */}
      <div className="grid gap-4 lg:grid-cols-5">
        <CardShell className="lg:col-span-3">
          <BarChartSkeleton bars={7} height={260} />
        </CardShell>
        <CardShell className="lg:col-span-2">
          <BarChartSkeleton bars={6} height={260} />
        </CardShell>
      </div>
      {/* TopProductsCard + RecentOrdersCard */}
      <div className="grid items-start gap-4 xl:grid-cols-5">
        <CardShell className="xl:col-span-3">
          <TableRowsSkeleton columns={["avatar", "text", "badge", "text", "text"]} />
        </CardShell>
        <CardShell className="xl:col-span-2">
          <ListItemCardSkeleton items={5} />
        </CardShell>
      </div>
      {/* InventoryHealthCard + OrderIssuesCard */}
      <div className="grid items-start gap-4 xl:grid-cols-2">
        <CardShell>
          <TableRowsSkeleton columns={["text", "text", "text", "text", "text"]} />
        </CardShell>
        <CardShell>
          <LinesSkeleton lines={5} className="h-8 w-full" />
        </CardShell>
      </div>
      {/* DiscountCards */}
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <CardShell>
          <TableRowsSkeleton columns={["text", "text", "text", "text"]} />
        </CardShell>
        <CardShell>
          <LinesSkeleton lines={5} className="h-8 w-full" />
        </CardShell>
      </div>
    </Page>
  )
}

/** Mirrors StaffDashboard (no stat-card row, no range filter). */
export function StaffDashboardLoading() {
  return (
    <Page label="Đang tải bảng điều khiển">
      {/* WorkQueueCard */}
      <CardShell>
        <LinesSkeleton lines={6} className="h-11 w-full" />
      </CardShell>
      {/* OldestOrdersCard + OrderFlowCard */}
      <div className="grid items-start gap-4 xl:grid-cols-2">
        <CardShell>
          <ListItemCardSkeleton items={5} />
        </CardShell>
        <CardShell>
          <BarChartSkeleton height={280} />
        </CardShell>
      </div>
      {/* ExpirySummaryCard + SoonestLotsCard */}
      <div className="grid items-start gap-4 xl:grid-cols-2">
        <CardShell>
          <LinesSkeleton lines={5} className="h-8 w-full" />
        </CardShell>
        <CardShell>
          <ListItemCardSkeleton items={5} />
        </CardShell>
      </div>
      {/* RestockCard */}
      <CardShell>
        <TableRowsSkeleton columns={["text", "text", "text", "text", "text"]} />
      </CardShell>
    </Page>
  )
}

/** Mirrors BakerstaffDashboard. */
export function BakerstaffDashboardLoading() {
  return (
    <Page label="Đang tải bảng điều khiển">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <FilterSkeleton className="w-44" />
          <FilterSkeleton />
        </div>
        <Skeleton className="h-9 w-36 rounded-md" />
      </div>
      <StatCardsSkeleton />
      {/* TodoCard */}
      <CardShell>
        <LinesSkeleton lines={4} className="h-11 w-full" />
      </CardShell>
      {/* EngagementCharts */}
      <div className="grid gap-4 lg:grid-cols-2">
        <CardShell>
          <BarChartSkeleton height={220} />
        </CardShell>
        <CardShell>
          <BarChartSkeleton height={220} />
        </CardShell>
      </div>
      {/* RecipePerformanceCard */}
      <CardShell>
        <TableRowsSkeleton columns={["text", "text", "text", "text", "text"]} />
      </CardShell>
      {/* RatingSummaryCard + ContentGapCard */}
      <div className="grid items-start gap-4 xl:grid-cols-2">
        <CardShell>
          <LinesSkeleton lines={5} className="h-8 w-full" />
        </CardShell>
        <CardShell>
          <LinesSkeleton lines={6} className="h-8 w-full" />
        </CardShell>
      </div>
    </Page>
  )
}
