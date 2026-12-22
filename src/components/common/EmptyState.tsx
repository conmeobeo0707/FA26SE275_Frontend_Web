import type { ComponentProps, ComponentType, ReactNode } from "react"

import { IconCircle } from "@/components/common/IconCircle"
import { TableCell, TableRow } from "@/components/ui/table"
import { cn } from "@/lib/utils"

interface EmptyStateProps {
  /** Shown in an `IconCircle` above the text. */
  icon?: ComponentType<{ className?: string }>
  iconTone?: ComponentProps<typeof IconCircle>["tone"]
  /** The main message. Bold when a `description` follows it, otherwise a muted line. */
  title: ReactNode
  description?: ReactNode
  /** Usually one `Button`, e.g. "Thêm …" or "Xóa bộ lọc". */
  action?: ReactNode
  /** Less padding and a smaller icon: for a block inside a card, a sheet or a dialog. */
  compact?: boolean
  className?: string
}

/** What a list, table or section shows when it has nothing to show. Use it instead of a hand-made message. */
export function EmptyState({ icon, iconTone = "muted", title, description, action, compact = false, className }: EmptyStateProps) {
  return (
    <div className={cn("flex flex-col items-center gap-3 px-4 text-center", compact ? "py-8" : "py-12", className)}>
      {icon && <IconCircle icon={icon} size={compact ? "md" : "lg"} tone={iconTone} />}
      {description ? (
        <div className="flex flex-col gap-1">
          <p className="font-medium">{title}</p>
          <p className="mx-auto max-w-md text-sm text-muted-foreground">{description}</p>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">{title}</p>
      )}
      {action}
    </div>
  )
}

/** `EmptyState` as the only row of a table body. */
export function TableEmptyRow({ colSpan, ...props }: EmptyStateProps & { colSpan: number }) {
  return (
    <TableRow className="hover:bg-transparent">
      <TableCell colSpan={colSpan} className="whitespace-normal">
        <EmptyState {...props} />
      </TableCell>
    </TableRow>
  )
}
