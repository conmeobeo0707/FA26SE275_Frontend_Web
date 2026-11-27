import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination"
import { cn } from "@/lib/utils"

interface DataPaginationProps {
  /** 1-based current page */
  page: number
  totalPages: number
  onPageChange: (page: number) => void
  className?: string
  /** Pages shown on each side of the current page before collapsing into an ellipsis */
  siblingCount?: number
}

function getPageNumbers(
  current: number,
  total: number,
  siblingCount: number
): (number | "ellipsis")[] {
  const totalVisible = siblingCount * 2 + 5
  if (total <= totalVisible) {
    return Array.from({ length: total }, (_, i) => i + 1)
  }

  const leftSibling = Math.max(current - siblingCount, 1)
  const rightSibling = Math.min(current + siblingCount, total)
  const showLeftEllipsis = leftSibling > 2
  const showRightEllipsis = rightSibling < total - 1

  const pages: (number | "ellipsis")[] = [1]

  if (showLeftEllipsis) {
    pages.push("ellipsis")
  } else {
    for (let i = 2; i < leftSibling; i++) pages.push(i)
  }

  for (let i = leftSibling; i <= rightSibling; i++) {
    if (i !== 1 && i !== total) pages.push(i)
  }

  if (showRightEllipsis) {
    pages.push("ellipsis")
  } else {
    for (let i = rightSibling + 1; i < total; i++) pages.push(i)
  }

  pages.push(total)
  return pages
}

export function DataPagination({
  page,
  totalPages,
  onPageChange,
  className,
  siblingCount = 1,
}: DataPaginationProps) {
  if (totalPages <= 1) return null

  const isFirst = page <= 1
  const isLast = page >= totalPages
  const pages = getPageNumbers(page, totalPages, siblingCount)

  return (
    <Pagination className={cn("justify-end", className)}>
      <PaginationContent>
        <PaginationItem>
          <PaginationPrevious
            href="#"
            onClick={(e) => {
              e.preventDefault()
              if (!isFirst) onPageChange(page - 1)
            }}
            aria-disabled={isFirst}
            className={isFirst ? "pointer-events-none opacity-50" : undefined}
          />
        </PaginationItem>
        {pages.map((p, i) =>
          p === "ellipsis" ? (
            <PaginationItem key={`ellipsis-${i}`}>
              <PaginationEllipsis />
            </PaginationItem>
          ) : (
            <PaginationItem key={p}>
              <PaginationLink
                href="#"
                isActive={p === page}
                onClick={(e) => {
                  e.preventDefault()
                  if (p !== page) onPageChange(p)
                }}
              >
                {p}
              </PaginationLink>
            </PaginationItem>
          )
        )}
        <PaginationItem>
          <PaginationNext
            href="#"
            onClick={(e) => {
              e.preventDefault()
              if (!isLast) onPageChange(page + 1)
            }}
            aria-disabled={isLast}
            className={isLast ? "pointer-events-none opacity-50" : undefined}
          />
        </PaginationItem>
      </PaginationContent>
    </Pagination>
  )
}
