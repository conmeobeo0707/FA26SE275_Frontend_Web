import { OrdersView } from "@/components/orders/OrdersView"

// Backed by `/api/v1/staff/orders` (shared with the Staff order page — same endpoints for both roles).
export default function OrderManagementPage() {
  return <OrdersView />
}
