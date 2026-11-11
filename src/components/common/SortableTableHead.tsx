import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react"

import { TableHead } from "@/components/ui/table"

export type SortDir = "asc" | "desc"

export function SortableTableHead<F extends string>({
  label,
  field,
  sortField,
  sortDir,
  onSort,
  className,
}: {
  label: string
  field: F
  sortField: F | null
  sortDir: SortDir
  onSort: (field: F) => void
  className?: string
}) {
  const Icon = sortField !== field ? ArrowUpDown : sortDir === "asc" ? ArrowUp : ArrowDown
  return (
    <TableHead className={className}>
      <button
        type="button"
        onClick={() => onSort(field)}
        className="inline-flex select-none items-center gap-1 hover:text-foreground"
      >
        {label}
        <Icon className="size-3.5 text-muted-foreground" />
      </button>
    </TableHead>
  )
}
