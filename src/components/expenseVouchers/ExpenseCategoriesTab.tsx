import { useState } from "react"
import { Tags } from "lucide-react"

import { ConfirmationDialog } from "@/components/common/ConfirmationDialog"
import { TableEmptyRow } from "@/components/common/EmptyState"
import { TableErrorRow } from "@/components/common/ErrorState"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { TableRowsSkeleton } from "@/components/ui/skeleton-patterns"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { getApiErrorMessage } from "@/lib/apiError"
import { EXPENSE_CATEGORY_TYPE_LABEL, EXPENSE_CATEGORY_TYPE_NOTE } from "@/lib/expenseVoucher"
import { formatDateTime } from "@/lib/format"
import { expenseCategoryService } from "@/services/expenseCategoryService"
import type { ApiExpenseCategory } from "@/types"

interface ExpenseCategoriesTabProps {
  /** Loaded by the page, which also needs them for the filter and the voucher form. */
  categories: ApiExpenseCategory[]
  isLoading: boolean
  /** Load error, shown in the table with a retry button. */
  loadError: string | null
  onRetry: () => void
  isManager: boolean
  /** Opens the page's category dialog (the "Thêm danh mục" button lives in the page header). */
  onEdit: (category: ApiExpenseCategory) => void
  reload: () => Promise<void>
}

const COLUMN_COUNT = 5

/** Expense categories. Everyone can read them; only Manager can add, edit or delete. */
export function ExpenseCategoriesTab({
  categories,
  isLoading,
  loadError,
  onRetry,
  isManager,
  onEdit,
  reload,
}: ExpenseCategoriesTabProps) {
  const [deleteTarget, setDeleteTarget] = useState<ApiExpenseCategory | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  async function handleDelete() {
    if (!deleteTarget) return
    setActionError(null)
    try {
      await expenseCategoryService.remove(deleteTarget.id)
      setDeleteTarget(null)
      await reload()
    } catch (e) {
      setDeleteTarget(null)
      setActionError(
        getApiErrorMessage(e, "Không xóa được danh mục.", {
          400: "Không thể xóa danh mục đang có phiếu chi tham chiếu.",
        }),
      )
    }
  }

  return (
    <>
      {actionError && <p role="alert" className="text-sm text-destructive">{actionError}</p>}
      {!isManager && (
        <p className="text-sm text-muted-foreground">Chỉ Quản lý mới được thêm, sửa hoặc xóa danh mục chi.</p>
      )}
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Tên danh mục</TableHead>
                  <TableHead>Loại</TableHead>
                  <TableHead>Ghi chú</TableHead>
                  <TableHead>Ngày tạo</TableHead>
                  <TableHead className="text-right">Thao tác</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow className="hover:bg-transparent">
                    <TableCell colSpan={COLUMN_COUNT} className="p-0">
                      <TableRowsSkeleton columns={["text", "badge", "text", "text", "actions"]} rows={4} />
                    </TableCell>
                  </TableRow>
                ) : loadError ? (
                  <TableErrorRow colSpan={COLUMN_COUNT} message={loadError} onRetry={onRetry} />
                ) : categories.length === 0 ? (
                  <TableEmptyRow colSpan={COLUMN_COUNT} icon={Tags} title="Chưa có danh mục chi nào" />
                ) : (
                  categories.map((c) => (
                    <TableRow key={c.id}>
                      <TableCell className="whitespace-nowrap font-semibold">{c.name}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{EXPENSE_CATEGORY_TYPE_LABEL[c.type]}</Badge>
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-muted-foreground">
                        {EXPENSE_CATEGORY_TYPE_NOTE[c.type] ?? "—"}
                      </TableCell>
                      <TableCell className="whitespace-nowrap tabular-nums text-muted-foreground">
                        {formatDateTime(c.createdAt)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-right">
                        {isManager ? (
                          <>
                            <Button variant="ghost" size="sm" onClick={() => onEdit(c)}>
                              Sửa
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-destructive"
                              onClick={() => setDeleteTarget(c)}
                            >
                              Xóa
                            </Button>
                          </>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      <ConfirmationDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title={`Xóa danh mục “${deleteTarget?.name ?? ""}”?`}
        description="Thao tác này không thể hoàn tác."
        confirmLabel="Xóa"
        cancelLabel="Đóng"
        onConfirm={() => void handleDelete()}
      />
    </>
  )
}
