import { useCallback, useEffect, useMemo, useState } from "react"
import { Plus, Search } from "lucide-react"
import { Link } from "react-router-dom"

import { SortableTableHead, type SortDir } from "@/components/common/SortableTableHead"
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Textarea } from "@/components/ui/textarea"
import { ROUTES } from "@/config/routes"
import { getApiErrorMessage } from "@/lib/apiError"
import { formatDate } from "@/lib/format"
import { supplierApiService } from "@/services/supplierApiService"
import type { ApiSupplier, SupplierRequest } from "@/types"

const PAGE_SIZE = 20
// Mirrors the backend's `SupplierRequest` constraints.
const NAME_MAX = 255
const PHONE_MAX = 20
const EMAIL_MAX = 100
const ADDRESS_MAX = 5000
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

interface FormState {
  supplierName: string
  phoneNumber: string
  email: string
  address: string
}

const EMPTY_FORM: FormState = { supplierName: "", phoneNumber: "", email: "", address: "" }

type SortField = "createdAt"

const SORT_ACCESSOR: Record<SortField, (s: ApiSupplier) => number> = {
  createdAt: (s) => new Date(s.createdAt).getTime(),
}

interface SuppliersViewProps {
  /** Delete is destructive (BE answers 409 once a stock-in note references the supplier), so only Manager gets it. */
  canDelete: boolean
  /** Shows a shortcut to the supplier-debt page (Manager only route). */
  showDebtLink?: boolean
}

/** Supplier list + create/edit/delete, backed by `/api/suppliers`. Shared by the Manager and Staff supplier pages. */
export function SuppliersView({ canDelete, showDebtLink = false }: SuppliersViewProps) {
  const [keywordInput, setKeywordInput] = useState("")
  const [keyword, setKeyword] = useState("")
  const [page, setPage] = useState(0)
  const [suppliers, setSuppliers] = useState<ApiSupplier[]>([])
  const [totalElements, setTotalElements] = useState(0)
  const [totalPages, setTotalPages] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<ApiSupplier | null>(null)
  const [form, setForm] = useState<FormState>(EMPTY_FORM)
  const [formError, setFormError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  const [deleteTarget, setDeleteTarget] = useState<ApiSupplier | null>(null)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  const [sortField, setSortField] = useState<SortField | null>(null)
  const [sortDir, setSortDir] = useState<SortDir>("asc")

  function handleSort(field: SortField) {
    if (sortField !== field) {
      setSortField(field)
      setSortDir("asc")
    } else {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"))
    }
  }

  // Debounce the server-side keyword search.
  useEffect(() => {
    const id = setTimeout(() => {
      setKeyword(keywordInput.trim())
      setPage(0)
    }, 350)
    return () => clearTimeout(id)
  }, [keywordInput])

  const load = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const result = await supplierApiService.list({
        keyword: keyword || undefined,
        page,
        size: PAGE_SIZE,
        sort: "supplierName,asc",
      })
      setSuppliers(result.content)
      setTotalElements(result.totalElements)
      setTotalPages(result.totalPages)
    } catch (e) {
      setError(getApiErrorMessage(e, "Không tải được danh sách nhà cung cấp. Vui lòng thử lại."))
    } finally {
      setIsLoading(false)
    }
  }, [keyword, page])

  useEffect(() => {
    load()
  }, [load])

  const sortedSuppliers = useMemo(() => {
    if (!sortField) return suppliers
    const accessor = SORT_ACCESSOR[sortField]
    const sorted = [...suppliers].sort((a, b) => accessor(a) - accessor(b))
    return sortDir === "asc" ? sorted : sorted.reverse()
  }, [suppliers, sortField, sortDir])

  function openCreate() {
    setEditing(null)
    setForm(EMPTY_FORM)
    setFormError(null)
    setDialogOpen(true)
  }

  function openEdit(supplier: ApiSupplier) {
    setEditing(supplier)
    setForm({
      supplierName: supplier.supplierName,
      phoneNumber: supplier.phoneNumber ?? "",
      email: supplier.email ?? "",
      address: supplier.address ?? "",
    })
    setFormError(null)
    setDialogOpen(true)
  }

  function validate(): string | null {
    const name = form.supplierName.trim()
    if (!name) return "Tên nhà cung cấp là bắt buộc."
    if (name.length > NAME_MAX) return `Tên nhà cung cấp tối đa ${NAME_MAX} ký tự.`
    if (form.phoneNumber.trim().length > PHONE_MAX) return `Số điện thoại tối đa ${PHONE_MAX} ký tự.`
    const email = form.email.trim()
    if (email) {
      if (email.length > EMAIL_MAX) return `Email tối đa ${EMAIL_MAX} ký tự.`
      if (!EMAIL_RE.test(email)) return "Email không đúng định dạng."
    }
    if (form.address.length > ADDRESS_MAX) return `Địa chỉ tối đa ${ADDRESS_MAX} ký tự.`
    return null
  }

  async function handleSave() {
    const problem = validate()
    if (problem) {
      setFormError(problem)
      return
    }
    // Optional fields are omitted (not sent as "") — the backend validates `@Email` on a blank string.
    const payload: SupplierRequest = {
      supplierName: form.supplierName.trim(),
      phoneNumber: form.phoneNumber.trim() || undefined,
      email: form.email.trim() || undefined,
      address: form.address.trim() || undefined,
    }
    setIsSaving(true)
    setFormError(null)
    try {
      if (editing) await supplierApiService.update(editing.supplierId, payload)
      else await supplierApiService.create(payload)
      setDialogOpen(false)
      await load()
    } catch (e) {
      setFormError(
        getApiErrorMessage(e, "Không lưu được nhà cung cấp. Vui lòng thử lại.", {
          404: "Nhà cung cấp không còn tồn tại. Danh sách sẽ được tải lại.",
        }),
      )
    } finally {
      setIsSaving(false)
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return
    setIsDeleting(true)
    setDeleteError(null)
    try {
      await supplierApiService.remove(deleteTarget.supplierId)
      setDeleteTarget(null)
      // Deleting the last row of a page would otherwise leave us on an empty page.
      if (suppliers.length === 1 && page > 0) setPage(page - 1)
      else await load()
    } catch (e) {
      // The BE message for a referenced supplier is "Supplier is referenced by stock-in notes and cannot be deleted".
      setDeleteError(
        getApiErrorMessage(e, "Không xóa được nhà cung cấp.", {
          409: "Nhà cung cấp đang được phiếu nhập tham chiếu nên không thể xóa.",
          404: "Nhà cung cấp không còn tồn tại.",
        }),
      )
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center gap-3">
        <h1 className="text-2xl font-semibold tracking-tight">Quản lý nhà cung cấp</h1>
        <Badge variant="secondary">{totalElements}</Badge>
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative max-w-md flex-1">
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Tìm theo tên, điện thoại hoặc email..."
            className="pl-9"
            value={keywordInput}
            onChange={(e) => setKeywordInput(e.target.value)}
          />
        </div>
        <div className="flex items-center gap-2">
          {showDebtLink && (
            <Button variant="outline" asChild>
              <Link to={ROUTES.MANAGER.supplierDebt}>Xem công nợ</Link>
            </Button>
          )}
          <Button onClick={openCreate}>
            <Plus className="size-4" />
            Thêm nhà cung cấp
          </Button>
        </div>
      </div>

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="flex flex-col gap-2 p-4">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </div>
          ) : suppliers.length === 0 ? (
            <div className="py-16 text-center text-sm text-muted-foreground">Không tìm thấy nhà cung cấp nào</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Tên</TableHead>
                  <TableHead>Điện thoại</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Địa chỉ</TableHead>
                  <SortableTableHead label="Ngày tạo" field="createdAt" sortField={sortField} sortDir={sortDir} onSort={handleSort} />
                  <TableHead className="text-right">Thao tác</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sortedSuppliers.map((s) => (
                  <TableRow key={s.supplierId}>
                    <TableCell className="font-medium">{s.supplierName}</TableCell>
                    <TableCell>{s.phoneNumber ?? "—"}</TableCell>
                    <TableCell>{s.email ?? "—"}</TableCell>
                    <TableCell className="max-w-64 truncate text-muted-foreground">{s.address ?? "—"}</TableCell>
                    <TableCell className="text-muted-foreground">{formatDate(s.createdAt)}</TableCell>
                    <TableCell className="text-right">
                      <Button variant="ghost" size="sm" onClick={() => openEdit(s)}>
                        Sửa
                      </Button>
                      {canDelete && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-destructive"
                          onClick={() => {
                            setDeleteError(null)
                            setDeleteTarget(s)
                          }}
                        >
                          Xóa
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {totalPages > 1 && (
        <div className="flex items-center justify-end gap-3 text-sm">
          <span className="text-muted-foreground">
            Trang {page + 1} / {totalPages}
          </span>
          <Button variant="outline" size="sm" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>
            Trước
          </Button>
          <Button variant="outline" size="sm" disabled={page + 1 >= totalPages} onClick={() => setPage((p) => p + 1)}>
            Sau
          </Button>
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? "Sửa nhà cung cấp" : "Thêm nhà cung cấp"}</DialogTitle>
            <DialogDescription>Chỉ tên là bắt buộc.</DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-4">
            {formError && <p className="text-sm text-destructive">{formError}</p>}
            <div className="flex flex-col gap-2">
              <Label htmlFor="sp-name">Tên nhà cung cấp *</Label>
              <Input
                id="sp-name"
                maxLength={NAME_MAX}
                value={form.supplierName}
                onChange={(e) => setForm((f) => ({ ...f, supplierName: e.target.value }))}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <Label htmlFor="sp-phone">Điện thoại</Label>
                <Input
                  id="sp-phone"
                  maxLength={PHONE_MAX}
                  value={form.phoneNumber}
                  onChange={(e) => setForm((f) => ({ ...f, phoneNumber: e.target.value }))}
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="sp-email">Email</Label>
                <Input
                  id="sp-email"
                  type="email"
                  maxLength={EMAIL_MAX}
                  value={form.email}
                  onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                />
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="sp-address">Địa chỉ</Label>
              <Textarea
                id="sp-address"
                maxLength={ADDRESS_MAX}
                value={form.address}
                onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" disabled={isSaving} onClick={() => setDialogOpen(false)}>
              Đóng
            </Button>
            <Button disabled={isSaving} onClick={handleSave}>
              Lưu
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xóa nhà cung cấp “{deleteTarget?.supplierName}”?</AlertDialogTitle>
            <AlertDialogDescription>
              Thao tác này không thể hoàn tác. Nhà cung cấp đã có phiếu nhập sẽ không xóa được.
            </AlertDialogDescription>
          </AlertDialogHeader>
          {deleteError && <p className="text-sm text-destructive">{deleteError}</p>}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Đóng</AlertDialogCancel>
            <Button variant="destructive" disabled={isDeleting} onClick={handleDelete}>
              Xóa
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
