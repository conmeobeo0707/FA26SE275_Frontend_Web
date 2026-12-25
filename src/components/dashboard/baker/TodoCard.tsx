import { DashboardCard } from "@/components/dashboard/DashboardCard"
import { WorkList } from "@/components/dashboard/WorkList"
import { Badge } from "@/components/ui/badge"
import { LinesSkeleton } from "@/components/ui/skeleton-patterns"
import { ROUTES } from "@/config/routes"
import { useDashboardQuery } from "@/hooks/useDashboardQuery"
import { roleDashboardService } from "@/services/roleDashboardService"
import type { BakerTodo, BakerTodoKey, RecipeDashboardScope } from "@/types"

const { comments, aiVideo, recipes, ingredientCatalog } = ROUTES.BAKERSTAFF

/** `ownOnly`: the page only lists the signed-in user's recipes, so it can't show the work counted for everyone. */
const TODO: Record<BakerTodoKey, { label: string; to: string; ownOnly?: boolean }> = {
  UNANSWERED_COMMENT: { label: "Bình luận chưa trả lời", to: comments, ownOnly: true },
  VIDEO_FAILED: { label: "Video tạo lỗi", to: aiVideo, ownOnly: true },
  STALE_DRAFT: { label: "Bản nháp quá 7 ngày", to: `${recipes}?status=DRAFT&sort=createdAt,asc`, ownOnly: true },
  INGREDIENT_APPROVAL: { label: "Nguyên liệu chờ duyệt", to: `${ingredientCatalog}?status=AI_GENERATED` },
  TOOL_APPROVAL: { label: "Dụng cụ chờ duyệt", to: `${ingredientCatalog}?tab=tools&status=AI_GENERATED` },
  UNIT_APPROVAL: { label: "Đơn vị chờ duyệt", to: `${ingredientCatalog}?tab=units&status=AI_GENERATED` },
  VEGETARIAN_TAG: { label: "Nguyên liệu chưa gắn nhãn chay", to: `${ingredientCatalog}?vegetarian=UNKNOWN` },
}
const KEYS = Object.keys(TODO) as BakerTodoKey[]

function itemsOf(todo: BakerTodo, ofRecipes: boolean, scope: RecipeDashboardScope) {
  return KEYS.filter((key) => Boolean(TODO[key].ownOnly) === ofRecipes).map((key) => ({
    key,
    label: TODO[key].label,
    count: todo.items.find((item) => item.key === key)?.count ?? 0,
    to: ofRecipes && scope === "ALL" ? undefined : TODO[key].to,
  }))
}

export function TodoCard({ scope, className }: { scope: RecipeDashboardScope; className?: string }) {
  // Same key as the summary cards, so it is only fetched once.
  const query = useDashboardQuery(["baker-todo", scope], () => roleDashboardService.bakerTodo(scope))

  return (
    <DashboardCard
      className={className}
      contentClassName="@container"
      title="Việc cần làm"
      action={<Badge variant="outline">Hiện tại</Badge>}
      query={query}
      skeleton={<LinesSkeleton lines={4} className="h-11 w-full" />}
    >
      {(todo) => (
        <div className="grid gap-6 @2xl:grid-cols-2">
          <section className="flex flex-col gap-2">
            <h3 className="text-sm font-medium text-muted-foreground">
              {scope === "MINE" ? "Công thức của tôi" : "Công thức của mọi nhân viên"}
            </h3>
            <WorkList items={itemsOf(todo, true, scope)} />
          </section>
          <section className="flex flex-col gap-2">
            <h3 className="text-sm font-medium text-muted-foreground">Danh mục dùng chung</h3>
            <WorkList items={itemsOf(todo, false, scope)} />
          </section>
        </div>
      )}
    </DashboardCard>
  )
}
