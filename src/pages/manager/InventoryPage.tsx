import { InventoryView } from "@/components/inventory/InventoryView"

// Manager can send low-stock alerts and sees expiring lots (see InventoryView).
export default function InventoryPage() {
  return <InventoryView canManage />
}
