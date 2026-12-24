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
import { formatDateTime } from "@/lib/format"
import { RECEIPT_CATEGORY_TYPE_LABEL, RECEIPT_CATEGORY_TYPE_USAGE } from "@/lib/receiptVoucher"
import { receiptCategoryService } from "@/services/receiptCategoryService"
import type { ApiReceiptCategory } from "@/types"

interface ReceiptCategoriesTabProps {
  /** Loaded by the page, which also needs them for the filter and the voucher form. */
  categories: ApiReceiptCategory[]
  isLoading: boolean
  /** Load error, shown in the table with a retry button. */
  loadError: string | null
  onRetry: () => void
  isManager: boolean
  /** Opens the page's category dialog (the "Thêm danh mục" button lives in the page header). */
  onEdit: (category: ApiReceiptCategory) => void
  /** Switches to the receipt list, filtered by this category. */
  onViewVouchers: (category: ApiReceiptCategory) => void
  onDeleted: (id: string) => void
  reload: () => Promise<void>
}

/** Receipt categories. Everyone can read them; only Manager can add, edit or delete. */
export function ReceiptCategoriesTab({
  categories,
  isLoading,
  loadError,
  onRetry,
  isManager,
  onEdit,
  onViewVouchers,
  onDeleted,
  reload,
}: ReceiptCategoriesTabProps) {
  const [deleteTarget, setDeleteTarget] = useState<ApiReceiptCategory | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)

  async function handleDelete() {
    if (!deleteTarget) return
    setActionError(null)
    try {
      await receiptCategoryService.remove(deleteTarget.id)
      setDeleteTarget(null)
      onDeleted(deleteTarget.id)
      await reload()
    } catch (e) {
      setDeleteTarget(null)
      setActionError(
        getApiErrorMessage(e, "Không xóa được danh mục.", {
          403: "Chỉ Manager mới được xóa danh mục thu.",
          409: "Không thể xóa danh mục đang có phiếu thu tham chiếu.",
        }),
      )
    }
  }

  const columnCount = 5

  return (
    <>
      {actionError && <p role="alert" className="text-sm text-destructive">{actionError}</p>}
      {!isManager && (
        <p className="text-sm text-muted-foreground">Chỉ Quản lý mới được thêm, sửa hoặc xóa danh mục thu.</p>
      )}
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Tên danh mục</TableHead>
                  <TableHead>Loại</TableHead>
                  <TableHead>Dùng cho</TableHead>
                  <TableHead>Ngày tạo</TableHead>
                  <TableHead className="text-right">Thao tác</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow className="hover:bg-transparent">
                    <TableCell colSpan={columnCount} className="p-0">
                      <TableRowsSkeleton columns={["text", "badge", "text", "text", "actions"]} rows={3} />
                    </TableCell>
                  </TableRow>
                ) : loadError ? (
                  <TableErrorRow colSpan={columnCount} message={loadError} onRetry={onRetry} />
                ) : categories.length === 0 ? (
                  <TableEmptyRow colSpan={columnCount} icon={Tags} title="Chưa có danh mục thu nào" />
                ) : (
                  categories.map((c) => (
                    <TableRow key={c.id}>
                      <TableCell className="whitespace-nowrap font-semibold">{c.name}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{RECEIPT_CATEGORY_TYPE_LABEL[c.type]}</Badge>
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-muted-foreground">
                        {RECEIPT_CATEGORY_TYPE_USAGE[c.type]}
                      </TableCell>
                      <TableCell className="whitespace-nowrap tabular-nums text-muted-foreground">
                        {formatDateTime(c.createdAt)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-right">
                        <Button variant="ghost" size="sm" onClick={() => onViewVouchers(c)}>
                          Xem phiếu
                        </Button>
                        {isManager && (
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
