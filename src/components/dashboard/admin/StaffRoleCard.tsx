import { Label, Pie, PieChart } from "recharts"

import { DashboardCard } from "@/components/dashboard/DashboardCard"
import { Badge } from "@/components/ui/badge"
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart"
import { Skeleton } from "@/components/ui/skeleton"
import { formatRate } from "@/lib/dashboardRange"
import { formatNumber } from "@/lib/format"
import { useAdminSummaryQuery } from "@/hooks/useAdminSummaryQuery"

const SIZE = 160

const ROLE_CONFIG = {
  MANAGER: { label: "Quản lý", color: "var(--color-series-1)" },
  STAFF: { label: "Nhân viên", color: "var(--color-series-2)" },
  BAKER_STAFF: { label: "Nhân viên làm bánh", color: "var(--color-series-3)" },
} satisfies ChartConfig

type Role = keyof typeof ROLE_CONFIG
const ROLES = Object.keys(ROLE_CONFIG) as Role[]

/** Staff accounts split by role (snapshot, ADMIN excluded). Counts come from the admin summary endpoint. */
export function StaffRoleCard({ className }: { className?: string }) {
  const query = useAdminSummaryQuery()

  return (
    <DashboardCard
      className={className}
      contentClassName="flex flex-1 flex-col justify-center"
      title="Nhân sự theo vai trò"
      // The only card below the KPI row that ignores the range filter.
      action={<Badge variant="outline">Hiện tại</Badge>}
      query={query}
      skeleton={
        <div className="flex items-center justify-center gap-6">
          <Skeleton className="rounded-full" style={{ height: SIZE, width: SIZE }} />
          <div className="flex flex-col gap-3">
            {ROLES.map((role) => (
              <Skeleton key={role} className="h-5 w-32" />
            ))}
          </div>
        </div>
      }
      isEmpty={(data) => data.staffAccounts.total === 0}
      emptyText="Chưa có dữ liệu."
    >
      {({ staffAccounts: { total, byRole } }) => {
        const data = ROLES.map((role) => ({ role, value: byRole[role], fill: `var(--color-${role})` }))
        return (
          <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-4">
            <ChartContainer
              config={ROLE_CONFIG}
              className="aspect-square"
              style={{ height: SIZE, width: SIZE }}
              aria-label={`Tổng ${formatNumber(total)} nhân sự`}
            >
              <PieChart>
                <ChartTooltip
                  cursor={false}
                  content={<ChartTooltipContent hideLabel nameKey="role" valueFormatter={(v) => formatNumber(v)} />}
                />
                <Pie
                  data={data}
                  dataKey="value"
                  nameKey="role"
                  innerRadius={52}
                  outerRadius={76}
                  strokeWidth={3}
                  isAnimationActive={false}
                >
                  <Label
                    content={({ viewBox }) =>
                      viewBox && "cx" in viewBox && "cy" in viewBox ? (
                        <text x={viewBox.cx} y={viewBox.cy} textAnchor="middle" dominantBaseline="middle">
                          <tspan x={viewBox.cx} y={viewBox.cy} className="fill-foreground text-2xl font-semibold">
                            {formatNumber(total)}
                          </tspan>
                          <tspan x={viewBox.cx} y={(viewBox.cy ?? 0) + 22} className="fill-muted-foreground text-xs">
                            nhân sự
                          </tspan>
                        </text>
                      ) : null
                    }
                  />
                </Pie>
              </PieChart>
            </ChartContainer>
            <ul className="flex min-w-0 flex-col gap-3">
              {ROLES.map((role) => (
                <li key={role} className="flex items-center gap-2 text-sm">
                  <span
                    aria-hidden
                    className="size-2.5 shrink-0 rounded-sm"
                    style={{ backgroundColor: ROLE_CONFIG[role].color }}
                  />
                  <span className="font-medium">{ROLE_CONFIG[role].label}</span>
                  <span className="tabular-nums text-muted-foreground">
                    {formatNumber(byRole[role])} · {formatRate((byRole[role] / total) * 100)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )
      }}
    </DashboardCard>
  )
}
