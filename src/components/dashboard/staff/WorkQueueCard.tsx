import { DashboardCard } from "@/components/dashboard/DashboardCard"
import { WorkList } from "@/components/dashboard/WorkList"
import { LinesSkeleton } from "@/components/ui/skeleton-patterns"
import { ROUTES } from "@/config/routes"
import { STAFF_KPI_KEYS, useStaffWorkQueueQuery } from "@/hooks/useStaffWorkQueueQuery"
import type { StaffWorkKey, StaffWorkQueue } from "@/types"

type CardWorkKey = Exclude<StaffWorkKey, (typeof STAFF_KPI_KEYS)[number]>

/** Work not already shown in the KPI row. Names match the sidebar; rows under "Của tôi" do not repeat "tôi". */
const WORK: Record<CardWorkKey, { label: string; to: string }> = {
  QUOTE_HANDLE: { label: "Yêu cầu đặt sỉ đang xử lý", to: `${ROUTES.STAFF.requestQuotes}?status=IN_PROGRESS` },
  STOCKTAKE_COUNT: { label: "Phiếu kiểm kho được giao", to: `${ROUTES.STAFF.inventoryCheck}?status=ASSIGNED` },
  DISPOSAL_FINISH: { label: "Phiếu xuất hủy đang làm", to: `${ROUTES.STAFF.damagedGoods}?status=PENDING` },
  DISPOSAL_START: { label: "Phiếu xuất hủy chờ thực hiện", to: `${ROUTES.STAFF.damagedGoods}?status=PENDING` },
  STOCK_IN_COMPLETE: { label: "Phiếu nhập hàng chờ hoàn tất", to: `${ROUTES.STAFF.purchaseReceipts}?status=PENDING` },
}

const GROUPS = [
  { scope: "MINE", title: "Của tôi" },
  { scope: "SHARED", title: "Chung" },
] as const

function isCardWork(key: StaffWorkKey): key is CardWorkKey {
  return key in WORK
}

function itemsOf(queue: StaffWorkQueue, scope: "MINE" | "SHARED") {
  return queue.items.flatMap((item) =>
    item.scope === scope && isCardWork(item.key) ? [{ key: item.key, count: item.count, ...WORK[item.key] }] : [],
  )
}

/** Refreshes every minute together with the KPI row (same query). */
export function WorkQueueCard({ className }: { className?: string }) {
  const query = useStaffWorkQueueQuery()

  return (
    <DashboardCard
      className={className}
      contentClassName="@container flex flex-1 flex-col justify-center"
      title="Việc cần làm"
      query={query}
      skeleton={<LinesSkeleton lines={5} className="h-11 w-full" />}
    >
      {(queue) => (
        <div className="grid gap-6 @2xl:grid-cols-2">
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
