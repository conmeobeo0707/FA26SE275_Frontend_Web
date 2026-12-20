import type { UseQueryResult } from "@tanstack/react-query"
import { Link } from "react-router-dom"

import { BarList } from "@/components/dashboard/BarList"
import { DashboardCard } from "@/components/dashboard/DashboardCard"
import { Figure } from "@/components/dashboard/Figure"
import { Button } from "@/components/ui/button"
import { LinesSkeleton } from "@/components/ui/skeleton-patterns"
import { ROUTES } from "@/config/routes"
import { formatDate, formatVND } from "@/lib/format"
import type { CashFlowReport } from "@/types"

/** Current supplier debt. The BE sends it along with the cash flow, whatever the chosen year. */
export function SupplierDebtCard({ query }: { query: UseQueryResult<CashFlowReport> }) {
  return (
    <DashboardCard
      title="Nợ nhà cung cấp hiện tại"
      description="Không theo năm đang chọn, chỉ tính phiếu nhập đã hoàn tất"
      action={
        <Button asChild variant="link" size="sm" className="h-auto p-0">
          <Link to={ROUTES.MANAGER.supplierDebt}>Xem công nợ</Link>
        </Button>
      }
      query={query}
      skeleton={<LinesSkeleton lines={3} className="h-8 w-full" />}
      isEmpty={(data) => data.supplierDebts.length === 0}
      emptyText="Không còn nợ nhà cung cấp nào."
    >
      {(data) => (
        <div className="flex flex-col gap-5">
          <Figure label="Tổng nợ" value={formatVND(data.totalSupplierDebt)} />
          <div className="max-h-80 overflow-y-auto" tabIndex={0} role="region" aria-label="Danh sách nợ nhà cung cấp">
            <BarList
              items={data.supplierDebts.map((supplier) => ({
                key: supplier.supplierId,
                label: supplier.name,
                value: supplier.debt,
                display: formatVND(supplier.debt),
                hint: `Phiếu nhập cũ nhất còn nợ: ${formatDate(supplier.oldestReceiptDate)}`,
              }))}
            />
          </div>
        </div>
      )}
    </DashboardCard>
  )
}
