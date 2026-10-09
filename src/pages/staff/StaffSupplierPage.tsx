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
  status: "active" | "inactive"
}
interface ImportHistory { receiptCode: string; date: string; totalAmount: number; itemCount: number; status: "received" | "cancelled" }

const formatVND = (n: number) => n.toLocaleString("vi-VN") + " ₫"
const formatDate = (s: string) => new Date(s).toLocaleDateString("vi-VN")

// ─── MOCK DATA ───
const MOCK_SUPPLIERS: Supplier[] = [
  { id: "1", name: "Cty TNHH Predma", code: "NCC-001", contactPerson: "Nguyễn Văn Kiên", phone: "0281234567", email: "kien@predma.vn", address: "123 Lý Thường Kiệt, Q10, HCM", status: "active" },
  { id: "2", name: "Cty CP Anchor VN", code: "NCC-002", contactPerson: "Trần Thị Linh", phone: "0282345678", email: "linh@anchor.vn", address: "456 CMT8, Q3, HCM", status: "active" },
  { id: "3", name: "Đại lý Bơ Tươi Ngon", code: "NCC-003", contactPerson: "Phạm Văn Minh", phone: "0901234567", email: "minh@botuoi.vn", address: "78 Đinh Tiên Hoàng, Bình Thạnh", status: "active" },
]
const MOCK_IMPORT_HISTORY: ImportHistory[] = [
  { receiptCode: "PN-001", date: "2026-10-01", totalAmount: 1900000, itemCount: 1, status: "received" },
  { receiptCode: "PN-004", date: "2026-09-15", totalAmount: 2400000, itemCount: 2, status: "received" },
]
// TODO: useQuery(['staff-suppliers'], ...)

type StatusFilter = Supplier["status"] | "all"

interface SupplierFormState {
  name: string
  code: string
  contactPerson: string
  phone: string
  email: string
  address: string
  active: boolean
}
const EMPTY_FORM: SupplierFormState = { name: "", code: "", contactPerson: "", phone: "", email: "", address: "", active: true }

export default function StaffSupplierPage() {
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all")

  const [historyTarget, setHistoryTarget] = useState<Supplier | null>(null)

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null)
  const [form, setForm] = useState<SupplierFormState>(EMPTY_FORM)

  const filteredSuppliers = useMemo(() => {
    const term = search.trim().toLowerCase()
    return MOCK_SUPPLIERS.filter((supplier) => {
      const matchesTerm =
        !term || supplier.name.toLowerCase().includes(term) || supplier.code.toLowerCase().includes(term)
      const matchesStatus = statusFilter === "all" || supplier.status === statusFilter
      return matchesTerm && matchesStatus
    })
  }, [search, statusFilter])

  const historyTotal = useMemo(
    () => MOCK_IMPORT_HISTORY.filter((h) => h.status === "received").reduce((sum, h) => sum + h.totalAmount, 0),
    []
  )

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
      active: supplier.status === "active",
    })
    setDialogOpen(true)
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">Nhà cung cấp</h1>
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
                    <TableCell>
                      <Badge className={supplier.status === "active" ? "bg-green-500/10 text-green-600 border border-green-500/30" : "bg-red-500/10 text-red-600 border border-red-500/30"}>
                        {supplier.status === "active" ? "Đang HĐ" : "Vô hiệu"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="sm" onClick={() => setHistoryTarget(supplier)}>Lịch sử nhập</Button>
                        <Button variant="ghost" size="sm" onClick={() => openEditDialog(supplier)}>Sửa</Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Sheet open={!!historyTarget} onOpenChange={(open) => !open && setHistoryTarget(null)}>
        <SheetContent className="sm:max-w-lg">
          {historyTarget && (
            <>
              <SheetHeader>
                <SheetTitle>{historyTarget.name}</SheetTitle>
                <SheetDescription>{historyTarget.code} · {historyTarget.contactPerson} · {historyTarget.phone}</SheetDescription>
              </SheetHeader>
              <div className="flex flex-col gap-3 px-4">
                <div className="rounded-lg border p-3 text-sm">
                  <p className="text-muted-foreground">{historyTarget.address}</p>
                  <p className="text-muted-foreground">{historyTarget.email}</p>
                </div>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Mã phiếu</TableHead>
                      <TableHead>Ngày</TableHead>
                      <TableHead>Số MH</TableHead>
                      <TableHead>Tổng tiền</TableHead>
                      <TableHead>TT</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {MOCK_IMPORT_HISTORY.map((h) => (
                      <TableRow key={h.receiptCode}>
                        <TableCell className="font-medium">{h.receiptCode}</TableCell>
                        <TableCell className="text-muted-foreground">{formatDate(h.date)}</TableCell>
                        <TableCell>{h.itemCount}</TableCell>
                        <TableCell>{formatVND(h.totalAmount)}</TableCell>
                        <TableCell>
                          <Badge className={h.status === "received" ? "bg-green-500/10 text-green-600 border border-green-500/30" : "bg-red-500/10 text-red-600 border border-red-500/30"}>
                            {h.status === "received" ? "Đã nhận" : "Đã hủy"}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                <p className="text-right text-sm font-semibold">Tổng đã nhập: {formatVND(historyTotal)}</p>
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
            <div className="grid gap-2">
              <Label htmlFor="ss-name">Tên*</Label>
              <Input id="ss-name" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="ss-code">Mã NCC</Label>
              <Input id="ss-code" value={form.code} onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="ss-contact">Người LH*</Label>
              <Input id="ss-contact" value={form.contactPerson} onChange={(e) => setForm((f) => ({ ...f, contactPerson: e.target.value }))} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="ss-phone">SĐT*</Label>
              <Input id="ss-phone" value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="ss-email">Email</Label>
              <Input id="ss-email" type="email" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="ss-address">Địa chỉ</Label>
              <Input id="ss-address" value={form.address} onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))} />
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="ss-active">Trạng thái</Label>
              <Switch id="ss-active" checked={form.active} onCheckedChange={(checked) => setForm((f) => ({ ...f, active: checked }))} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Hủy</Button>
            <Button onClick={() => setDialogOpen(false)}>Lưu</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
