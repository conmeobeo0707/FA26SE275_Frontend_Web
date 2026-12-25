import type { ApiStockInNote, ApiSupplier } from "@/types"

/** One supplier on the debt page. Summed from COMPLETED stock-in notes (BE-FALLBACK #4 in the page). */
export interface SupplierDebtRow {
  supplier: ApiSupplier
  total: number
  paid: number
  outstanding: number
  lastReceiptAt: string | null
  /** Notes still owing, oldest receipt first. */
  openNotes: ApiStockInNote[]
}

/** Amounts are handled in cents so 2-decimal values (BE allows them) add up exactly. */
export const toCents = (value: number | string): number => Math.round(Number(value) * 100)

