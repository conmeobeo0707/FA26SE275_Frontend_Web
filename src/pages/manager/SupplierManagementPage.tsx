import { useMemo, useState } from "react"
import { Search } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { Switch } from "@/components/ui/switch"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

// ─── INTERFACES ───
interface Supplier {
  id: string
  name: string
  code: string
  contactPerson: string
  phone: string
  email: string
  address: string
  taxCode: string
  totalDebt: number
  totalOrders: number
  status: "active" | "inactive"
  createdAt: string
}
interface DebtInvoice { invoiceCode: string; amount: number; dueDate: string; description: string; status: "pending" | "partial" | "paid" }

const formatVND = (n: number) => n.toLocaleString("vi-VN") + " ₫"
const formatDate = (s: string) => new Date(s).toLocaleDateString("vi-VN")

// ─── MOCK DATA ───
const MOCK_SUPPLIERS: Supplier[] = [
  { id: "1", name: "Cty TNHH Predma", code: "NCC-001", contactPerson: "Nguyễn Văn Kiên", phone: "0281234567", email: "kien@predma.vn", address: "123 Lý Thường Kiệt, Q10, HCM", taxCode: "0312345678", totalDebt: 12500000, totalOrders: 45, status: "active", createdAt: "2025-06-01" },
  { id: "2", name: "Cty CP Anchor VN", code: "NCC-002", contactPerson: "Trần Thị Linh", phone: "0282345678", email: "linh@anchor.vn", address: "456 CMT8, Q3, HCM", taxCode: "0323456789", totalDebt: 0, totalOrders: 30, status: "active", createdAt: "2025-07-15" },
  { id: "3", name: "Đại lý Bơ Tươi Ngon", code: "NCC-003", contactPerson: "Phạm Văn Minh", phone: "0901234567", email: "minh@botuoi.vn", address: "78 Đinh Tiên Hoàng, Bình Thạnh", taxCode: "0334567890", totalDebt: 5800000, totalOrders: 22, status: "active", createdAt: "2025-09-01" },
]
const MOCK_DEBT: DebtInvoice[] = [
  { invoiceCode: "INV-001", amount: 5000000, dueDate: "2026-10-15", description: "Bột mì lô T10", status: "pending" },
  { invoiceCode: "INV-002", amount: 7500000, dueDate: "2026-10-30", description: "Phụ gia T10", status: "partial" },
]
// TODO: useQuery(['suppliers', filters], ...)

const DEBT_STATUS_LABEL: Record<DebtInvoice["status"], string> = { pending: "Chưa thanh toán", partial: "Thanh toán một phần", paid: "Đã thanh toán" }
const DEBT_STATUS_BADGE_CLASS: Record<DebtInvoice["status"], string> = {
  pending: "bg-amber-500/10 text-amber-600 border border-amber-500/30",
  partial: "bg-blue-500/10 text-blue-600 border border-blue-500/30",
  paid: "bg-green-500/10 text-green-600 border border-green-500/30",
}

type StatusFilter = Supplier["status"] | "all"

interface SupplierFormState {
  name: string
  code: string
  contactPerson: string
  phone: string
  email: string
  address: string
  taxCode: string
  active: boolean
}

const EMPTY_FORM: SupplierFormState = {
  name: "", code: "", contactPerson: "", phone: "", email: "", address: "", taxCode: "", active: true,
}

export default function SupplierManagementPage() {
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all")

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null)
  const [form, setForm] = useState<SupplierFormState>(EMPTY_FORM)

  const [debtTarget, setDebtTarget] = useState<Supplier | null>(null)
  const [deactivateTarget, setDeactivateTarget] = useState<Supplier | null>(null)

  const filteredSuppliers = useMemo(() => {
    const term = search.trim().toLowerCase()
    return MOCK_SUPPLIERS.filter((supplier) => {
      const matchesTerm =
        !term || supplier.name.toLowerCase().includes(term) || supplier.code.toLowerCase().includes(term)
      const matchesStatus = statusFilter === "all" || supplier.status === statusFilter
      return matchesTerm && matchesStatus
    })
  }, [search, statusFilter])

  const totalDebt = useMemo(() => MOCK_SUPPLIERS.reduce((sum, s) => sum + s.totalDebt, 0), [])

  function openCreateDialog() {
    setEditingSupplier(null)
    setForm(EMPTY_FORM)
    setDialogOpen(true)
  }

  function openEditDialog(supplier: Supplier) {
    setEditingSupplier(supplier)
    setForm({
      name: supplier.name,
      code: supplier.code,
      contactPerson: supplier.contactPerson,
      phone: supplier.phone,
      email: supplier.email,
      address: supplier.address,
      taxCode: supplier.taxCode,
      active: supplier.status === "active",
    })
    setDialogOpen(true)
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-semibold tracking-tight">Quản lý nhà cung cấp</h1>
          <Badge variant="secondary">{filteredSuppliers.length}</Badge>
        </div>
        <Button onClick={openCreateDialog}>Thêm nhà cung cấp</Button>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input placeholder="Tìm theo tên hoặc mã NCC..." className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as StatusFilter)}>
          <SelectTrigger className="w-full sm:w-48"><SelectValue placeholder="Trạng thái" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tất cả trạng thái</SelectItem>
            <SelectItem value="active">Đang hoạt động</SelectItem>
            <SelectItem value="inactive">Vô hiệu hóa</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <p className={`text-sm font-medium ${totalDebt > 0 ? "text-red-600" : "text-muted-foreground"}`}>
        Tổng công nợ: {formatVND(totalDebt)}
      </p>

      <Card>
        <CardContent className="p-0">
          {filteredSuppliers.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-16 text-center">
              <p className="text-sm text-muted-foreground">Không tìm thấy nhà cung cấp</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Mã NCC</TableHead>
                  <TableHead>Tên</TableHead>
                  <TableHead>Người LH</TableHead>
                  <TableHead>SĐT</TableHead>
                  <TableHead>Tổng đơn</TableHead>
                  <TableHead>Công nợ</TableHead>
                  <TableHead>TT</TableHead>
                  <TableHead className="text-right">Thao tác</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredSuppliers.map((supplier) => (
                  <TableRow key={supplier.id}>
                    <TableCell className="font-medium">{supplier.code}</TableCell>
                    <TableCell>{supplier.name}</TableCell>
                    <TableCell>{supplier.contactPerson}</TableCell>
                    <TableCell>{supplier.phone}</TableCell>
                    <TableCell>{supplier.totalOrders}</TableCell>
                    <TableCell className={supplier.totalDebt > 0 ? "font-bold text-red-600" : "text-muted-foreground"}>
                      {supplier.totalDebt > 0 ? formatVND(supplier.totalDebt) : "-"}
                    </TableCell>
                    <TableCell>
                      <Badge className={supplier.status === "active" ? "bg-green-500/10 text-green-600 border border-green-500/30" : "bg-red-500/10 text-red-600 border border-red-500/30"}>
                        {supplier.status === "active" ? "Đang HĐ" : "Vô hiệu"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="sm" onClick={() => openEditDialog(supplier)}>Sửa</Button>
                        <Button variant="ghost" size="sm" onClick={() => setDebtTarget(supplier)}>Công nợ</Button>
                        <Button variant="ghost" size="sm" onClick={() => setDeactivateTarget(supplier)}>
                          {supplier.status === "active" ? "Vô hiệu hóa" : "Kích hoạt"}
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Sheet open={!!debtTarget} onOpenChange={(open) => !open && setDebtTarget(null)}>
        <SheetContent>
          {debtTarget && (
            <>
              <SheetHeader>
                <SheetTitle>{debtTarget.name}</SheetTitle>
                <SheetDescription>{debtTarget.code} · Công nợ hiện tại: {formatVND(debtTarget.totalDebt)}</SheetDescription>
              </SheetHeader>
              <div className="px-4">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Hóa đơn</TableHead>
                      <TableHead>Số tiền</TableHead>
                      <TableHead>Hạn</TableHead>
                      <TableHead>Mô tả</TableHead>
                      <TableHead>TT</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {MOCK_DEBT.map((invoice) => (
                      <TableRow key={invoice.invoiceCode}>
                        <TableCell className="font-medium">{invoice.invoiceCode}</TableCell>
                        <TableCell>{formatVND(invoice.amount)}</TableCell>
                        <TableCell className="text-muted-foreground">{formatDate(invoice.dueDate)}</TableCell>
                        <TableCell className="text-muted-foreground">{invoice.description}</TableCell>
                        <TableCell>
                          <Badge className={DEBT_STATUS_BADGE_CLASS[invoice.status]}>{DEBT_STATUS_LABEL[invoice.status]}</Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingSupplier ? "Sửa nhà cung cấp" : "Thêm nhà cung cấp"}</DialogTitle>
            <DialogDescription>
              {editingSupplier ? "Cập nhật thông tin nhà cung cấp." : "Nhập thông tin để tạo nhà cung cấp mới."}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-2">
                <Label htmlFor="s-name">Tên*</Label>
                <Input id="s-name" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="s-code">Mã NCC*</Label>
                <Input id="s-code" value={form.code} onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-2">
                <Label htmlFor="s-contact">Người LH*</Label>
                <Input id="s-contact" value={form.contactPerson} onChange={(e) => setForm((f) => ({ ...f, contactPerson: e.target.value }))} />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="s-phone">SĐT*</Label>
                <Input id="s-phone" value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} />
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="s-email">Email</Label>
              <Input id="s-email" type="email" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="s-address">Địa chỉ</Label>
              <Input id="s-address" value={form.address} onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="s-tax">MST</Label>
              <Input id="s-tax" value={form.taxCode} onChange={(e) => setForm((f) => ({ ...f, taxCode: e.target.value }))} />
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="s-active">Trạng thái</Label>
              <Switch id="s-active" checked={form.active} onCheckedChange={(checked) => setForm((f) => ({ ...f, active: checked }))} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Hủy</Button>
            <Button onClick={() => setDialogOpen(false)}>Lưu</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deactivateTarget} onOpenChange={(open) => !open && setDeactivateTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {deactivateTarget?.status === "active" ? "Vô hiệu hóa nhà cung cấp" : "Kích hoạt nhà cung cấp"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              Bạn có chắc muốn {deactivateTarget?.status === "active" ? "vô hiệu hóa" : "kích hoạt"} {deactivateTarget?.name}?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Hủy</AlertDialogCancel>
            <AlertDialogAction onClick={() => setDeactivateTarget(null)}>Xác nhận</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
