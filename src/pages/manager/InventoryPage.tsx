import BatchManagementPage from "@/pages/batches/BatchManagementPage"
import { InventoryOverviewTab } from "@/components/inventory/InventoryOverviewTab"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useUrlState } from "@/hooks/useUrlState"

const TAB_VALUES = ["lots", "overview"] as const
type InventoryTab = (typeof TAB_VALUES)[number]

export default function InventoryPage() {
  // Active tab lives in the URL so reload/Back/shared links reopen the same tab.
  const [tab, setTab] = useUrlState<InventoryTab>("tab", "lots", TAB_VALUES)

  return <Tabs value={tab} onValueChange={(value) => setTab(value as InventoryTab)}>
    <TabsList>
      <TabsTrigger value="lots">Lô hàng</TabsTrigger>
      <TabsTrigger value="overview">Tổng quan tồn kho</TabsTrigger>
    </TabsList>
    <TabsContent value="lots"><BatchManagementPage /></TabsContent>
    <TabsContent value="overview"><InventoryOverviewTab canManage /></TabsContent>
  </Tabs>
}
