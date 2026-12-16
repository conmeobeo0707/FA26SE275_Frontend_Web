import { useState } from "react"

import { ConfirmationDialog } from "@/components/common/ConfirmationDialog"
import { ReceiptCategoryDialog } from "@/components/receiptVouchers/ReceiptCategoryDialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { getApiErrorMessage } from "@/lib/apiError"
import { formatDateTime } from "@/lib/format"
import { RECEIPT_CATEGORY_TYPE_LABEL } from "@/lib/receiptVoucher"
import { receiptCategoryService } from "@/services/receiptCategoryService"
import type { ApiReceiptCategory } from "@/types"

interface ReceiptCategoriesTabProps {
  /** Loaded by the page, which also needs them for the filter and the voucher form. */
  categories: ApiReceiptCategory[]
  error: string | null
  isManager: boolean
  onError: (message: string | null) => void
  onDeleted: (id: string) => void
  reload: () => Promise<void>
}

/** Receipt categories. Everyone can read them; only Manager can add, edit or delete. */
export function ReceiptCategoriesTab({ categories, error, isManager, onError, onDeleted, reload }: ReceiptCategoriesTabProps) {
  /** `key` changes on every open; `editing` is null when creating. */
  const [dialog, setDialog] = useState<{ open: boolean; key: number; editing: ApiReceiptCategory | null }>({
    open: false,
    key: 0,
    editing: null,
  })
  const [deleteTarget, setDeleteTarget] = useState<ApiReceiptCategory | null>(null)

  function openDialog(editing: ApiReceiptCategory | null) {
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
      await receiptCategoryService.remove(deleteTarget.id)
      setDeleteTarget(null)
      onDeleted(deleteTarget.id)
      await reload()
    } catch (e) {
      setDeleteTarget(null)
      onError(
        getApiErrorMessage(e, "Không xóa được danh mục.", {
          403: "Chỉ Manager mới được xóa danh mục thu.",
          409: "Không thể xóa danh mục đang có phiếu thu tham chiếu.",
        }),
      )
    }
  }

  return (
    <>
      {error && <p className="text-sm text-destructive">{error}</p>}
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {isManager ? "Quản lý có thể thêm, sửa và xóa danh mục thu." : "Chỉ Quản lý mới được thêm, sửa hoặc xóa danh mục thu."}
        </p>
        {isManager && <Button onClick={() => openDialog(null)}>Thêm danh mục</Button>}
      </div>
      <Card>
        <CardContent className="p-0">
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
                    <Badge variant="outline">{RECEIPT_CATEGORY_TYPE_LABEL[c.type]}</Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{formatDateTime(c.createdAt)}</TableCell>
                  {isManager && (
                    <TableCell className="text-right">
                      <Button variant="ghost" size="sm" onClick={() => openDialog(c)}>
                        Sửa
                      </Button>
                      <Button variant="ghost" size="sm" className="text-destructive" onClick={() => setDeleteTarget(c)}>
                        Xóa
                      </Button>
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <ReceiptCategoryDialog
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
