import { OrdersView } from "@/components/orders/OrdersView"

// Backed by `/api/v1/staff/orders` (shared with the Manager order page — same endpoints for both roles).
export default function StaffOrdersPage() {
  return <OrdersView />
}
