import type { ReactNode } from "react"
import { DASHBOARD_LIST_MIN_HEIGHT, DASHBOARD_LIST_ROWS } from "@/components/dashboard/listProps"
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

/**
 * Mimics a <DashboardCard>: title + description bars in the header, then the given body.
 * `reserveClassName` matches the card's own, for ranked lists that keep room for all their rows.
 */
function CardShell({
  className,
  reserveClassName,
  children,
}: {
  className?: string
  reserveClassName?: string
  children: ReactNode
}) {
  return (
    <Card className={cn("min-w-0", className)}>
      <CardHeader>
        <Skeleton className="h-5 w-40" />
        <Skeleton className="h-3.5 w-64 max-w-full" />
      </CardHeader>
      <CardContent className={reserveClassName}>{children}</CardContent>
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

/** Mimics a <DonutChart> with three legend lines, inline so this fallback chunk does not pull in Recharts. */
function DonutSkeleton() {
  return (
    <div className="flex flex-col items-center gap-4">
      <Skeleton className="size-40 rounded-full" />
      <div className="flex w-full flex-col gap-2 border-t pt-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-5 w-full" />
        ))}
      </div>
    </div>
  )
}

/** Mirrors ManagerDashboard. */
export function ManagerDashboardLoading() {
  return (
    <Page label="Đang tải bảng điều khiển">
      <section className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <SectionTitleSkeleton />
          <FilterSkeleton />
        </div>
        <StatCardsSkeleton />
      </section>
      <section className="flex flex-col gap-3">
        <SectionTitleSkeleton />
        <div className="grid gap-4 lg:grid-cols-12">
          {/* RevenueCard + OrderOutcomeCard */}
          <CardShell className="lg:col-span-8">
            <BarChartSkeleton height={260} />
          </CardShell>
          <CardShell className="lg:col-span-4">
            <DonutSkeleton />
          </CardShell>
          {/* SupportRequestsCard + TopProductsCard */}
          <CardShell className="lg:col-span-4" reserveClassName={DASHBOARD_LIST_MIN_HEIGHT}>
            <LinesSkeleton lines={DASHBOARD_LIST_ROWS} className="h-8 w-full" />
          </CardShell>
          <CardShell className="lg:col-span-8" reserveClassName={DASHBOARD_LIST_MIN_HEIGHT}>
            <TableRowsSkeleton columns={["avatar", "text", "badge", "text", "text"]} />
          </CardShell>
          {/* VoucherCard */}
          <CardShell className="lg:col-span-12" reserveClassName={DASHBOARD_LIST_MIN_HEIGHT}>
            <TableRowsSkeleton columns={["text", "text", "text", "text"]} />
          </CardShell>
        </div>
      </section>
      <section className="flex flex-col gap-3">
        <SectionTitleSkeleton />
        <div className="grid gap-4 lg:grid-cols-12">
          {/* NetProfitCard + ProfitWaterfallCard */}
          <CardShell className="lg:col-span-4">
            <BarChartSkeleton bars={6} height={260} />
          </CardShell>
          <CardShell className="lg:col-span-8">
            <BarChartSkeleton bars={7} height={260} />
          </CardShell>
          {/* SlowItemsCard + InventoryValueCard */}
          <CardShell className="lg:col-span-8" reserveClassName={DASHBOARD_LIST_MIN_HEIGHT}>
            <TableRowsSkeleton columns={["text", "text", "text", "text", "text"]} />
          </CardShell>
          <CardShell className="lg:col-span-4">
            <DonutSkeleton />
          </CardShell>
        </div>
      </section>
    </Page>
  )
}

/** Mirrors StaffDashboard (no stat-card row, no range filter). */
export function StaffDashboardLoading() {
  return (
    <Page label="Đang tải bảng điều khiển">
      <section className="flex flex-col gap-3">
        <SectionTitleSkeleton />
        <StatCardsSkeleton />
      </section>
      <section className="flex flex-col gap-3">
        <SectionTitleSkeleton />
        <div className="grid gap-4 lg:grid-cols-12">
          {/* OrderFlowCard + WorkQueueCard */}
          <CardShell className="lg:col-span-8">
            <BarChartSkeleton height={280} />
          </CardShell>
          <CardShell className="lg:col-span-4">
            <LinesSkeleton lines={5} className="h-11 w-full" />
          </CardShell>
          {/* OldestOrdersCard + RestockCard */}
          <CardShell className="lg:col-span-4" reserveClassName={DASHBOARD_LIST_MIN_HEIGHT}>
            <ListItemCardSkeleton items={DASHBOARD_LIST_ROWS} />
          </CardShell>
          <CardShell className="lg:col-span-8" reserveClassName={DASHBOARD_LIST_MIN_HEIGHT}>
            <TableRowsSkeleton columns={["text", "text", "text", "text", "text"]} />
          </CardShell>
          {/* SoonestLotsCard + ExpirySummaryCard */}
          <CardShell className="lg:col-span-8" reserveClassName={DASHBOARD_LIST_MIN_HEIGHT}>
            <TableRowsSkeleton columns={["text", "text", "text", "text"]} />
          </CardShell>
          <CardShell className="lg:col-span-4">
            <LinesSkeleton lines={5} className="h-8 w-full" />
          </CardShell>
        </div>
      </section>
    </Page>
  )
}

/** Mirrors BakerstaffDashboard. */
export function BakerstaffDashboardLoading() {
  return (
    <Page label="Đang tải bảng điều khiển">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <FilterSkeleton className="w-44" />
        <Skeleton className="h-9 w-36 rounded-md" />
      </div>
      <section className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <SectionTitleSkeleton />
          <FilterSkeleton />
        </div>
        <StatCardsSkeleton />
      </section>
      <section className="flex flex-col gap-3">
        <SectionTitleSkeleton />
        <div className="grid gap-4 lg:grid-cols-12">
          {/* ViewsChartCard + TodoCard */}
          <CardShell className="lg:col-span-8">
            <BarChartSkeleton height={280} />
          </CardShell>
          <CardShell className="lg:col-span-4">
            <LinesSkeleton lines={4} className="h-11 w-full" />
          </CardShell>
          {/* RatingSummaryCard + BookmarksChartCard */}
          <CardShell className="lg:col-span-4">
            <LinesSkeleton lines={5} className="h-8 w-full" />
          </CardShell>
          <CardShell className="lg:col-span-8">
            <BarChartSkeleton height={240} />
          </CardShell>
          {/* RecipePerformanceCard + LowRatedCard */}
          <CardShell className="lg:col-span-8" reserveClassName={DASHBOARD_LIST_MIN_HEIGHT}>
            <TableRowsSkeleton columns={["text", "text", "text", "text", "text"]} />
          </CardShell>
          <CardShell className="lg:col-span-4" reserveClassName={DASHBOARD_LIST_MIN_HEIGHT}>
            <LinesSkeleton lines={5} className="h-11 w-full" />
          </CardShell>
          {/* ContentGapCard */}
          <CardShell className="lg:col-span-12">
            <LinesSkeleton lines={6} className="h-8 w-full" />
          </CardShell>
        </div>
      </section>
    </Page>
  )
}
