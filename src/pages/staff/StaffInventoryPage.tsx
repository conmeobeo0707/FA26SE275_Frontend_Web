import { InventoryView } from "@/components/inventory/InventoryView"

// Staff gets a shortcut to create a stocktake session instead of Manager-only alerting (see InventoryView).
export default function StaffInventoryPage() {
  return <InventoryView canManage={false} />
}
