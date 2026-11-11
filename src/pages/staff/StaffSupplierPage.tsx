import { SuppliersView } from "@/components/suppliers/SuppliersView"

// Backed by `/api/suppliers`. Staff can create and edit; deleting is Manager-only (see SuppliersView).
export default function StaffSupplierPage() {
  return <SuppliersView canDelete={false} />
}
