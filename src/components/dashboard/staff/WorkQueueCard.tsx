import { DashboardCard } from "@/components/dashboard/DashboardCard"
import { WorkList } from "@/components/dashboard/WorkList"
import { LinesSkeleton } from "@/components/ui/skeleton-patterns"
import { ROUTES } from "@/config/routes"
import { useDashboardQuery } from "@/hooks/useDashboardQuery"
import { roleDashboardService } from "@/services/roleDashboardService"
import type { StaffWorkKey, StaffWorkQueue } from "@/types"

const REFRESH_MS = 60_000

const WORK: Record<StaffWorkKey, { label: string; to: string }> = {
  ORDER_CONFIRM: { label: "Đơn chờ xác nhận", to: `${ROUTES.STAFF.orders}?status=PENDING` },
  // Also counts READY_TO_SHIP orders, but the order page only filters one status at a time.
  ORDER_SHIP: { label: "Đơn chờ giao vận chuyển", to: `${ROUTES.STAFF.orders}?status=CONFIRMED` },
  SHIPMENT_ISSUE: { label: "Vận đơn gặp sự cố", to: ROUTES.STAFF.orders },
  QUOTE_CLAIM: { label: "Đặt sỉ chưa ai nhận", to: `${ROUTES.STAFF.requestQuotes}?status=PENDING` },
  QUOTE_HANDLE: { label: "Đặt sỉ tôi đang xử lý", to: `${ROUTES.STAFF.requestQuotes}?status=IN_PROGRESS` },
  STOCKTAKE_COUNT: { label: "Kiểm kho giao cho tôi", to: `${ROUTES.STAFF.inventoryCheck}?status=ASSIGNED` },
  DISPOSAL_START: { label: "Phiếu hủy chờ thực hiện", to: `${ROUTES.STAFF.damagedGoods}?status=PENDING` },
  DISPOSAL_FINISH: { label: "Phiếu hủy tôi đang làm", to: `${ROUTES.STAFF.damagedGoods}?status=PENDING` },
  STOCK_IN_COMPLETE: { label: "Phiếu nhập chờ hoàn tất", to: `${ROUTES.STAFF.purchaseReceipts}?status=PENDING` },
}

const GROUPS = [
  { scope: "MINE", title: "Của tôi" },
  { scope: "SHARED", title: "Chung" },
] as const

function itemsOf(queue: StaffWorkQueue, scope: "MINE" | "SHARED") {
  return queue.items
    .filter((item) => item.scope === scope && item.key in WORK)
    .map((item) => ({ key: item.key, count: item.count, ...WORK[item.key] }))
}

export function WorkQueueCard() {
  const query = useDashboardQuery(["work-queue"], roleDashboardService.workQueue, { refetchInterval: REFRESH_MS })

  return (
    <DashboardCard
      title="Việc cần làm ngay"
      description="Tự cập nhật mỗi phút"
      query={query}
      skeleton={<LinesSkeleton lines={6} className="h-11 w-full" />}
    >
      {(queue) => (
        <div className="grid gap-6 lg:grid-cols-2">
          {GROUPS.map(({ scope, title }) => (
            <section key={scope} className="flex flex-col gap-2">
              <h3 className="text-sm font-medium text-muted-foreground">{title}</h3>
              <WorkList items={itemsOf(queue, scope)} />
            </section>
          ))}
        </div>
      )}
    </DashboardCard>
  )
}
