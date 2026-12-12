import type { ComponentProps, ReactNode } from "react"
import { Plus, RotateCw, Search, X } from "lucide-react"

import { DataPagination } from "@/components/common/DataPagination"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { TableRowsSkeleton } from "@/components/ui/skeleton-patterns"
import { Table, TableBody, TableCell, TableRow } from "@/components/ui/table"
/** The parts of `useCatalogList`'s result the shell reads. */
interface CatalogListState {
  searchInput: string
  setSearchInput(value: string): void
  isLoading: boolean
  loadError: string | null
  reload(): void
  items: readonly unknown[]
  page: number
  totalPages: number
  setPage(page: number): void
  rowNumber(index: number): number
}

interface CatalogListShellProps {
  list: CatalogListState
  searchPlaceholder: string
  /** e.g. "12 đơn vị" — shown below the table once loaded (in the toolbar it would resize the search box). */
  countLabel: string
  addLabel: string
  onAdd: () => void
  actionError: string | null
  onDismissError: () => void
  emptyMessage: string
  skeletonColumns: ComponentProps<typeof TableRowsSkeleton>["columns"]
  /** The `<TableHeader>` of the populated table — kept visible (with skeleton rows below it) while loading. */
  tableHeader?: ReactNode
  /** Extra controls right of the search box (e.g. a status filter). */
  filters?: ReactNode
  /** Extra buttons left of the add button. */
  extraActions?: ReactNode
  /** The populated table. */
  children: ReactNode
}

/** Search bar, add button, error banner, loading / error / empty states and pagination around a catalog table. */
export function CatalogListShell({
  list,
  searchPlaceholder,
  countLabel,
  addLabel,
  onAdd,
  actionError,
  onDismissError,
  emptyMessage,
  skeletonColumns,
  tableHeader,
  filters,
  extraActions,
  children,
}: CatalogListShellProps) {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex w-full flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
          <div className="relative w-full sm:w-40 sm:max-w-sm sm:grow">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input aria-label={searchPlaceholder} className="pl-9" placeholder={searchPlaceholder} value={list.searchInput} onChange={(e) => list.setSearchInput(e.target.value)} />
          </div>
          {filters}
        </div>
        <div className="flex shrink-0 items-center gap-3">
          {extraActions}
          <Button onClick={onAdd}>
            <Plus className="size-4" /> {addLabel}
          </Button>
        </div>
      </div>

      {actionError && (
        <div className="flex items-start justify-between gap-2 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          <span>{actionError}</span>
          <button type="button" onClick={onDismissError} aria-label="Đóng"><X className="size-4" /></button>
        </div>
      )}

      <Card className="py-0">
        <CardContent className="p-0">
          {list.isLoading ? (
            tableHeader ? (
              <Table>
                {tableHeader}
                <TableBody>
                  <TableRow className="hover:bg-transparent">
                    <TableCell colSpan={skeletonColumns.length} className="p-0">
                      <TableRowsSkeleton columns={skeletonColumns} rows={8} />
                    </TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            ) : (
              <TableRowsSkeleton columns={skeletonColumns} rows={8} />
            )
          ) : list.loadError ? (
            <div className="flex flex-col items-center gap-3 py-16 text-center">
              <p className="text-sm text-destructive">{list.loadError}</p>
              <Button variant="outline" onClick={list.reload}><RotateCw className="size-4" /> Thử lại</Button>
            </div>
          ) : list.items.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-16 text-center">
              <p className="text-sm text-muted-foreground">{emptyMessage}</p>
            </div>
          ) : (
            children
          )}
        </CardContent>
      </Card>

      <div className="flex flex-col items-center gap-3 sm:flex-row">
        {!list.isLoading && !list.loadError && list.items.length > 0 && (
          <p className="text-sm text-muted-foreground">
            Hiển thị {list.rowNumber(0)}–{list.rowNumber(list.items.length - 1)} / {countLabel}
          </p>
        )}
        {list.totalPages > 1 && (
          <DataPagination
            page={list.page + 1}
            totalPages={list.totalPages}
            onPageChange={(p) => list.setPage(p - 1)}
            className="sm:mr-0 sm:ml-auto sm:w-auto"
          />
        )}
      </div>
    </div>
  )
}
