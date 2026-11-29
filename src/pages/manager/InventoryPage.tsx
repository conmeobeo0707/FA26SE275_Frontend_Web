import BatchManagementPage from "@/pages/staff/BatchManagementPage"
import { InventoryView } from "@/components/inventory/InventoryView"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

export default function InventoryPage() {
  return <Tabs defaultValue="lots">
    <TabsList>
      <TabsTrigger value="lots">Lô hàng</TabsTrigger>
      <TabsTrigger value="overview">Tổng quan tồn kho</TabsTrigger>
    </TabsList>
    <TabsContent value="lots"><BatchManagementPage /></TabsContent>
    <TabsContent value="overview"><InventoryView canManage /></TabsContent>
  </Tabs>
}
