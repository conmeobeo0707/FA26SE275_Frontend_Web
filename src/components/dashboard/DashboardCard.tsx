import type { ReactNode } from "react"
import { EmptyState } from "@/components/common/EmptyState"
import { ErrorState } from "@/components/common/ErrorState"
import type { UseQueryResult } from "@tanstack/react-query"

import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { getApiErrorMessage } from "@/lib/apiError"
import { cn } from "@/lib/utils"

interface DashboardCardProps<T> {
  title: string
  description?: string
  action?: ReactNode
  className?: string
  /** Classes for the body, e.g. `flex-1 justify-center` to centre short content in a stretched grid cell. */
  contentClassName?: string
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
  contentClassName,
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
        <ErrorState
          compact
          message={getApiErrorMessage(query.error, "Không tải được dữ liệu.")}
          onRetry={() => void query.refetch()}
          isRetrying={query.isFetching}
        />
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
      <CardContent className={contentClassName}>{renderBody()}</CardContent>
    </Card>
  )
}
