import { ChevronRight } from "lucide-react"
import { Link } from "react-router-dom"

import { formatNumber } from "@/lib/format"
import { cn } from "@/lib/utils"

export interface WorkListItem {
  key: string
  label: string
  count: number
  /** Page listing this work. Without it the row is plain text. */
  to?: string
}

const ROW_CLASS = "flex min-h-11 items-center gap-3 rounded-lg border px-3 py-2 text-sm"

/** Waiting work with its count. Rows with nothing to do stay in place but are dimmed. */
export function WorkList({ items }: { items: WorkListItem[] }) {
  return (
    <ul className="flex flex-col gap-2">
      {items.map(({ key, label, count, to }) => {
        const content = (
          <>
            <span className={cn("min-w-0 flex-1", count === 0 ? "text-muted-foreground" : "font-medium")}>{label}</span>
            <span className={cn("tabular-nums", count === 0 ? "text-muted-foreground" : "text-base font-semibold")}>
              {formatNumber(count)}
            </span>
          </>
        )
        return (
          <li key={key}>
            {to ? (
              <Link to={to} className={cn(ROW_CLASS, "transition-colors hover:bg-muted")}>
                {content}
                <ChevronRight className="size-4 text-muted-foreground" aria-hidden="true" />
              </Link>
            ) : (
              <div className={ROW_CLASS}>{content}</div>
            )}
          </li>
        )
      })}
    </ul>
  )
}
