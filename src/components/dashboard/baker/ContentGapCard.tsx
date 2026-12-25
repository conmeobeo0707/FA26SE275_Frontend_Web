import { BarList } from "@/components/dashboard/BarList"
import { DashboardCard } from "@/components/dashboard/DashboardCard"
import { DASHBOARD_LIST_MIN_HEIGHT, DASHBOARD_LIST_ROWS } from "@/components/dashboard/listProps"
import { Badge } from "@/components/ui/badge"
import { LinesSkeleton } from "@/components/ui/skeleton-patterns"
import { useDashboardQuery } from "@/hooks/useDashboardQuery"
import { formatNumber } from "@/lib/format"
import { cn } from "@/lib/utils"
import { roleDashboardService } from "@/services/roleDashboardService"
import type { ContentGap } from "@/types"

const SKILL_LABEL: Record<ContentGap["customersBySkill"][number]["key"], string> = {
  BEGINNER: "Mới bắt đầu",
  INTERMEDIATE: "Trung bình",
  ADVANCED: "Nâng cao",
  UNKNOWN: "Chưa khai báo",
}

const DIFFICULTY_LABEL: Record<ContentGap["recipesByDifficulty"][number]["key"], string> = {
  EASY: "Dễ",
  MEDIUM: "Trung bình",
  HARD: "Khó",
}

/** Always about every staff recipe: the BE takes no scope or period here. */
export function ContentGapCard({ className }: { className?: string }) {
  const query = useDashboardQuery(["content-gap"], roleDashboardService.contentGap)

  return (
    <DashboardCard
      className={className}
      contentClassName="@container"
      title="Nên viết gì tiếp theo"
      info="Tính trên công thức đã xuất bản của mọi nhân viên, không theo bộ lọc; lượt xem tính trong 90 ngày gần nhất. Loại được xem nhiều mà ít công thức là loại nên viết thêm."
      action={<Badge variant="outline">Hiện tại</Badge>}
      query={query}
      skeleton={<LinesSkeleton lines={6} className="h-8 w-full" />}
    >
      {(data) => (
        <div className="flex flex-col gap-6 @2xl:flex-row">
          <section className="min-w-0 flex-1">
            <h3 className="mb-2 text-sm font-medium">Lượt xem mỗi công thức</h3>
            {data.categories.length === 0 ? (
              <p className={cn("flex items-center justify-center text-sm text-muted-foreground", DASHBOARD_LIST_MIN_HEIGHT)}>
                Chưa có công thức nào được đăng.
              </p>
            ) : (
              <div className={DASHBOARD_LIST_MIN_HEIGHT}>
                <BarList
                  items={data.categories.slice(0, DASHBOARD_LIST_ROWS).map((category) => ({
                    key: category.id ?? "none",
                    label: category.name ?? "Chưa có danh mục",
                    value: category.viewsPerRecipe,
                    display: formatNumber(category.viewsPerRecipe),
                    hint: `${formatNumber(category.recipes)} công thức · ${formatNumber(category.views)} lượt xem`,
                  }))}
                />
              </div>
            )}
          </section>
          <div className="grid min-w-0 flex-1 gap-6 @lg:grid-cols-2">
            <section>
              <h3 className="mb-2 text-sm font-medium">Khách theo trình độ</h3>
              <BarList
                total={data.customersBySkill.reduce((sum, item) => sum + item.count, 0)}
                items={data.customersBySkill.map((item) => ({
                  key: item.key,
                  label: SKILL_LABEL[item.key] ?? item.key,
                  value: item.count,
                  display: formatNumber(item.count),
                  color: item.key === "UNKNOWN" ? "var(--color-muted-foreground)" : undefined,
                }))}
              />
            </section>
            <section>
              <h3 className="mb-2 text-sm font-medium">Công thức theo độ khó</h3>
              <BarList
                total={data.recipesByDifficulty.reduce((sum, item) => sum + item.count, 0)}
                items={data.recipesByDifficulty.map((item) => ({
                  key: item.key,
                  label: DIFFICULTY_LABEL[item.key] ?? item.key,
                  value: item.count,
                  display: formatNumber(item.count),
                }))}
              />
            </section>
          </div>
        </div>
      )}
    </DashboardCard>
  )
}
