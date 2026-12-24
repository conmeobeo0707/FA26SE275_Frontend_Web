import type { ReactNode } from "react"
import { EmptyState } from "@/components/common/EmptyState"
import { ErrorState } from "@/components/common/ErrorState"
import type { UseQueryResult } from "@tanstack/react-query"

import { InfoTip } from "@/components/dashboard/InfoTip"
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { getApiErrorMessage } from "@/lib/apiError"
import { cn } from "@/lib/utils"

interface DashboardCardProps<T> {
  title: string
  description?: string
  /** How the numbers are counted, shown in a ⓘ tooltip beside the title instead of a description line. */
  info?: ReactNode
  action?: ReactNode
  className?: string
  /** Classes for the body, e.g. `flex-1 justify-center` to centre short content in a stretched grid cell. */
  contentClassName?: string
  /**
   * Min-height class for the body (e.g. `DASHBOARD_LIST_MIN_HEIGHT`), so the card keeps its size while loading or
   * when the data is short, empty or failed. Empty and error states are centred in it.
   */
  reserveClassName?: string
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
  info,
  action,
  className,
  contentClassName,
  reserveClassName,
  query,
  skeleton,
  isEmpty,
  emptyText = "Chưa có dữ liệu trong khoảng này.",
  children,
}: DashboardCardProps<T>) {
  /** Inside a reserved body, a state message sits in the middle instead of at the top. */
  function centred(node: ReactNode) {
    return reserveClassName ? <div className="flex flex-1 flex-col justify-center">{node}</div> : node
  }

  function renderBody() {
    if (query.data !== undefined) {
      return isEmpty?.(query.data) ? centred(<EmptyState compact title={emptyText} />) : children(query.data)
    }
    if (query.isError) {
      return centred(
        <ErrorState
          compact
          message={getApiErrorMessage(query.error, "Không tải được dữ liệu.")}
          onRetry={() => void query.refetch()}
          isRetrying={query.isFetching}
        />,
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
        <CardTitle className="flex items-center gap-1.5 text-base">
          {title}
          {info && <InfoTip>{info}</InfoTip>}
        </CardTitle>
        {description && <CardDescription>{description}</CardDescription>}
        {action && <CardAction>{action}</CardAction>}
      </CardHeader>
      <CardContent className={cn(reserveClassName && cn("flex flex-col", reserveClassName), contentClassName)}>
        {renderBody()}
      </CardContent>
    </Card>
  )
}
