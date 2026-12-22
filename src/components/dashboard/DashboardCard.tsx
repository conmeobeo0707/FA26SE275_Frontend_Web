import type { ReactNode } from "react"
import { EmptyState } from "@/components/common/EmptyState"
import type { UseQueryResult } from "@tanstack/react-query"
import { RefreshCw } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { getApiErrorMessage } from "@/lib/apiError"
import { cn } from "@/lib/utils"

interface DashboardCardProps<T> {
  title: string
  description?: string
  action?: ReactNode
  className?: string
  query: UseQueryResult<T>
  /** Same height as the loaded content, so the page does not jump. */
  skeleton: ReactNode
  isEmpty?: (data: T) => boolean
  emptyText?: string
  children: (data: T) => ReactNode
}

/** A dashboard block that owns its loading, error (with retry) and empty states. */
export function DashboardCard<T>({
  title,
  description,
  action,
  className,
  query,
  skeleton,
  isEmpty,
  emptyText = "Chưa có dữ liệu trong khoảng này.",
  children,
}: DashboardCardProps<T>) {
  function renderBody() {
    if (query.data !== undefined) {
      return isEmpty?.(query.data) ? (
        <EmptyState compact title={emptyText} />
      ) : (
        children(query.data)
      )
    }
    if (query.isError) {
      return (
        <div role="alert" className="flex flex-col items-center gap-3 py-10 text-center">
          <p className="text-sm text-destructive">{getApiErrorMessage(query.error, "Không tải được dữ liệu.")}</p>
          <Button variant="outline" size="sm" disabled={query.isFetching} onClick={() => void query.refetch()}>
            <RefreshCw className="size-4" aria-hidden="true" />
            Thử lại
          </Button>
        </div>
      )
    }
    return (
      <div role="status" aria-label={`Đang tải ${title}`}>
        {skeleton}
      </div>
    )
  }

  return (
    <Card className={cn("min-w-0", className)}>
      <CardHeader>
        <CardTitle className="text-base">{title}</CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
        {action && <CardAction>{action}</CardAction>}
      </CardHeader>
      <CardContent>{renderBody()}</CardContent>
    </Card>
  )
}
