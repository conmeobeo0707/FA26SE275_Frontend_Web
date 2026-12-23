import type { ReactNode } from "react"
import { RotateCw } from "lucide-react"

import { Button } from "@/components/ui/button"
import { TableCell, TableRow } from "@/components/ui/table"
import { cn } from "@/lib/utils"

interface ErrorStateProps {
  message: ReactNode
  /** Shows the "Thử lại" button. */
  onRetry?: () => void
  /** Disables the button while the retry runs. */
  isRetrying?: boolean
  /** Message and button on one left-aligned line: for a field or a small block inside a form or dialog. */
  inline?: boolean
  /** Less padding: for a block inside a card, a sheet or a dialog. Ignored when `inline`. */
  compact?: boolean
  className?: string
}

/** A failed load, with a retry. The error counterpart of `EmptyState`: use it instead of a hand-made message + button. */
export function ErrorState({ message, onRetry, isRetrying = false, inline = false, compact = false, className }: ErrorStateProps) {
  const button = onRetry && (
    <Button type="button" variant="outline" size="sm" disabled={isRetrying} onClick={onRetry}>
      <RotateCw className={cn(isRetrying && "animate-spin")} aria-hidden="true" />
      Thử lại
    </Button>
  )
  if (inline) {
    return (
      <div role="alert" className={cn("flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-destructive", className)}>
        <p>{message}</p>
        {button}
      </div>
    )
  }
  return (
    <div role="alert" className={cn("flex flex-col items-center gap-3 px-4 text-center", compact ? "py-8" : "py-12", className)}>
      <p className="text-sm text-destructive">{message}</p>
      {button}
    </div>
  )
}

/** `ErrorState` as the only row of a table body. */
export function TableErrorRow({ colSpan, ...props }: Omit<ErrorStateProps, "inline"> & { colSpan: number }) {
  return (
    <TableRow className="hover:bg-transparent">
      <TableCell colSpan={colSpan} className="whitespace-normal">
        <ErrorState {...props} />
      </TableCell>
    </TableRow>
  )
}
