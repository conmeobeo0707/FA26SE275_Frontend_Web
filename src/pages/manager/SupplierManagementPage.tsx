import { SuppliersView } from "@/components/suppliers/SuppliersView"

// Backed by `/api/suppliers`. Manager can create, edit and delete; debt lives on the Supplier Debt page.
export default function SupplierManagementPage() {
  return <SuppliersView canDelete showDebtLink />
}
