import { useNavigate } from "react-router-dom"

import BatchManagementPage from "@/pages/batches/BatchManagementPage"
import { PageHeader } from "@/components/common/PageHeader"
import { InventoryOverviewTab } from "@/components/inventory/InventoryOverviewTab"
import { LowStockAlertButton } from "@/components/inventory/LowStockAlertButton"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ROUTES } from "@/config/routes"
import { LOT_EXPIRY_FILTERS, LOT_URL_KEYS, type LotExpiryFilter } from "@/hooks/useInventoryLots"
import { useUrlPage, useUrlState } from "@/hooks/useUrlState"

const TAB_VALUES = ["lots", "overview"] as const
type InventoryTab = (typeof TAB_VALUES)[number]

export default function InventoryPage() {
  const navigate = useNavigate()
  // Active tab lives in the URL so reload/Back/shared links reopen the same tab.
  const [tab, setTab] = useUrlState<InventoryTab>("tab", "lots", TAB_VALUES)
  // Written here only so the overview's expiry banner can open the lots tab already filtered.
  const [, setLotExpiry] = useUrlState<LotExpiryFilter>(LOT_URL_KEYS.expiry, "ALL", LOT_EXPIRY_FILTERS)
  const [, setLotPage] = useUrlPage(LOT_URL_KEYS.page)

  function showLots(expiry: LotExpiryFilter) {
    setLotExpiry(expiry)
    setLotPage(0)
    setTab("lots")
  }

  // One header for both tabs (the tabs render without their own); only the button follows the tab.
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Kho hàng"
        description="Theo dõi lô hàng, hạn sử dụng và mức tồn của từng sản phẩm."
        actions={tab === "lots" ? (
          <Button variant="outline" onClick={() => navigate(ROUTES.MANAGER.damagedGoods)}>
            Xem phiếu xuất hủy
          </Button>
        ) : (
          <LowStockAlertButton />
        )}
      />
      <Tabs value={tab} onValueChange={(value) => setTab(value as InventoryTab)} className="gap-6">
        <TabsList>
          <TabsTrigger value="lots">Lô hàng</TabsTrigger>
          <TabsTrigger value="overview">Tổng quan tồn kho</TabsTrigger>
        </TabsList>
        <TabsContent value="lots"><BatchManagementPage showHeader={false} /></TabsContent>
        <TabsContent value="overview"><InventoryOverviewTab onShowLots={showLots} /></TabsContent>
      </Tabs>
    </div>
  )
}
