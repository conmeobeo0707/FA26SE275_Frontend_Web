import { useState } from "react"

import { ConfirmationDialog } from "@/components/common/ConfirmationDialog"
import { ExpenseCategoryDialog } from "@/components/expenseVouchers/ExpenseCategoryDialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { getApiErrorMessage } from "@/lib/apiError"
import { EXPENSE_CATEGORY_TYPE_LABEL } from "@/lib/expenseVoucher"
import { formatDateTime } from "@/lib/format"
import { expenseCategoryService } from "@/services/expenseCategoryService"
import type { ApiExpenseCategory } from "@/types"

interface ExpenseCategoriesTabProps {
  /** Loaded by the page, which also needs them for the voucher form. */
  categories: ApiExpenseCategory[]
  error: string | null
  isManager: boolean
  onError: (message: string | null) => void
  reload: () => Promise<void>
}

/** Expense categories. Everyone can read them; only Manager can add, edit or delete. */
export function ExpenseCategoriesTab({ categories, error, isManager, onError, reload }: ExpenseCategoriesTabProps) {
  /** `key` changes on every open; `editing` is null when creating. */
  const [dialog, setDialog] = useState<{ open: boolean; key: number; editing: ApiExpenseCategory | null }>({
    open: false,
    key: 0,
    editing: null,
  })
  const [deleteTarget, setDeleteTarget] = useState<ApiExpenseCategory | null>(null)

  function openDialog(editing: ApiExpenseCategory | null) {
    setDialog((current) => ({ open: true, key: current.key + 1, editing }))
  }
  function setDialogOpen(open: boolean) {
    setDialog((current) => ({ ...current, open }))
  }

  async function handleSaved() {
    setDialogOpen(false)
    await reload()
  }

  async function handleDelete() {
    if (!deleteTarget) return
    onError(null)
    try {
      await expenseCategoryService.remove(deleteTarget.id)
      setDeleteTarget(null)
      await reload()
    } catch (e) {
      setDeleteTarget(null)
      onError(
        getApiErrorMessage(e, "Không xóa được danh mục.", {
          400: "Không thể xóa danh mục đang có phiếu chi tham chiếu.",
        }),
      )
    }
  }

  return (
    <>
      {error && <p className="text-sm text-destructive">{error}</p>}
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {isManager ? "Quản lý danh mục chi dùng khi tạo phiếu chi." : "Chỉ Quản lý mới được thêm, sửa hoặc xóa danh mục chi."}
        </p>
        {isManager && <Button onClick={() => openDialog(null)}>Thêm danh mục</Button>}
      </div>
      <Card>
        <CardContent className="p-0">
          {categories.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-16 text-center">
              <p className="text-sm text-muted-foreground">Chưa có danh mục chi nào</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Tên</TableHead>
                  <TableHead>Loại</TableHead>
                  <TableHead>Ngày tạo</TableHead>
                  {isManager && <TableHead className="text-right">Thao tác</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {categories.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell className="font-medium">{c.name}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{EXPENSE_CATEGORY_TYPE_LABEL[c.type]}</Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{formatDateTime(c.createdAt)}</TableCell>
                    {isManager && (
                      <TableCell className="text-right">
                        <Button variant="ghost" size="sm" onClick={() => openDialog(c)}>Sửa</Button>
                        <Button variant="ghost" size="sm" className="text-destructive" onClick={() => setDeleteTarget(c)}>Xóa</Button>
                      </TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <ExpenseCategoryDialog
        key={dialog.key}
        open={dialog.open}
        editing={dialog.editing}
        onOpenChange={setDialogOpen}
        onSaved={handleSaved}
      />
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
