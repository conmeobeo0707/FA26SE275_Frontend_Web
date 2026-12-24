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
  const isActive = sortField === field
  const Icon = !isActive ? ArrowUpDown : sortDir === "asc" ? ArrowUp : ArrowDown
  const ariaSort = isActive ? (sortDir === "asc" ? "ascending" : "descending") : "none"
  const nextDirLabel = isActive && sortDir === "asc" ? "giảm dần" : "tăng dần"
  return (
    <TableHead className={className} aria-sort={ariaSort}>
      <button
        type="button"
        onClick={() => onSort(field)}
        aria-label={`Sắp xếp theo ${label} ${nextDirLabel}`}
        className="inline-flex select-none items-center gap-1 hover:text-foreground"
      >
        {label}
        <Icon className="size-3.5 text-muted-foreground" aria-hidden="true" />
      </button>
    </TableHead>
  )
}
