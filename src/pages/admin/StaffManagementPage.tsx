import { useMemo, useState } from "react"
import { Search, Users } from "lucide-react"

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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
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
interface Staff {
  id: string
  fullName: string
  email: string
  phone: string
  position: string
  status: "active" | "inactive"
  joinDate: string
  avatar: string
}

const PLACEHOLDER_AVATAR = "https://placehold.co/40x40/d4b896/6b3d1e?text=S"
const formatDate = (s: string) => new Date(s).toLocaleDateString("vi-VN")

const STATUS_BADGE_CLASS: Record<Staff["status"], string> = {
  active: "bg-green-500/10 text-green-600 border border-green-500/30",
  inactive: "bg-red-500/10 text-red-600 border border-red-500/30",
}

// ─── MOCK DATA ───
const MOCK_STAFF: Staff[] = [
  { id: "1", fullName: "Phạm Thị Dung", email: "dung@baker.vn", phone: "0934567890", position: "Kho hàng", status: "active", joinDate: "2026-01-10", avatar: PLACEHOLDER_AVATAR },
  { id: "2", fullName: "Ngô Văn Hiếu", email: "hieu@baker.vn", phone: "0945678901", position: "Bán hàng", status: "active", joinDate: "2026-02-05", avatar: PLACEHOLDER_AVATAR },
  { id: "3", fullName: "Đặng Thị Lan", email: "lan@baker.vn", phone: "0956789012", position: "Kho hàng", status: "inactive", joinDate: "2025-11-20", avatar: PLACEHOLDER_AVATAR },
  { id: "4", fullName: "Bùi Văn Nam", email: "nam@baker.vn", phone: "0967890123", position: "Giao hàng", status: "active", joinDate: "2026-03-15", avatar: PLACEHOLDER_AVATAR },
  { id: "5", fullName: "Lý Thị Oanh", email: "oanh@baker.vn", phone: "0978901234", position: "Bán hàng", status: "active", joinDate: "2026-04-01", avatar: PLACEHOLDER_AVATAR },
]
// TODO: const { data: MOCK_STAFF = [] } = useQuery({ queryKey: ['admin-staff'], queryFn: () => api.get('/admin/staff') })

type StatusFilter = Staff["status"] | "all"

interface StaffFormState {
  fullName: string
  email: string
  phone: string
  position: string
  joinDate: string
  active: boolean
}

const EMPTY_FORM: StaffFormState = {
  fullName: "",
  email: "",
  phone: "",
  position: "",
  joinDate: "",
  active: true,
}

export default function StaffManagementPage() {
  const isLoading = false

  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all")

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingStaff, setEditingStaff] = useState<Staff | null>(null)
  const [form, setForm] = useState<StaffFormState>(EMPTY_FORM)

  const [deactivateTarget, setDeactivateTarget] = useState<Staff | null>(null)

  const filteredStaff = useMemo(() => {
    const term = search.trim().toLowerCase()
    return MOCK_STAFF.filter((member) => {
      const matchesTerm =
        !term ||
        member.fullName.toLowerCase().includes(term) ||
        member.email.toLowerCase().includes(term)
      const matchesStatus = statusFilter === "all" || member.status === statusFilter
      return matchesTerm && matchesStatus
    })
  }, [search, statusFilter])

  function openCreateDialog() {
    setEditingStaff(null)
    setForm(EMPTY_FORM)
    setDialogOpen(true)
  }

  function openEditDialog(member: Staff) {
    setEditingStaff(member)
    setForm({
      fullName: member.fullName,
      email: member.email,
      phone: member.phone,
      position: member.position,
      joinDate: member.joinDate,
      active: member.status === "active",
    })
    setDialogOpen(true)
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-semibold tracking-tight">Quản lý nhân viên</h1>
          <Badge variant="secondary">{filteredStaff.length}</Badge>
        </div>
        <Button onClick={openCreateDialog}>Thêm nhân viên</Button>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Tìm theo tên hoặc email..."
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Select value={statusFilter} onValueChange={(value) => setStatusFilter(value as StatusFilter)}>
          <SelectTrigger className="w-full sm:w-48">
            <SelectValue placeholder="Tất cả trạng thái" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tất cả trạng thái</SelectItem>
            <SelectItem value="active">Đang hoạt động</SelectItem>
            <SelectItem value="inactive">Vô hiệu hóa</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="space-y-3 p-4">
              {Array.from({ length: 5 }).map((_, row) => (
                <div key={row} className="flex gap-4">
                  {Array.from({ length: 7 }).map((__, col) => (
                    <Skeleton key={col} className="h-8 flex-1" />
                  ))}
                </div>
              ))}
            </div>
          ) : filteredStaff.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-16 text-center">
              <Users className="size-8 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">Chưa có nhân viên nào</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Ảnh</TableHead>
                  <TableHead>Họ tên</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>SĐT</TableHead>
                  <TableHead>Vị trí</TableHead>
                  <TableHead>Trạng thái</TableHead>
                  <TableHead>Ngày vào</TableHead>
                  <TableHead className="text-right">Thao tác</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredStaff.map((member) => (
                  <TableRow key={member.id}>
                    <TableCell>
                      <img src={member.avatar} alt={member.fullName} className="size-8 rounded-full" />
                    </TableCell>
                    <TableCell className="font-medium">{member.fullName}</TableCell>
                    <TableCell className="text-muted-foreground">{member.email}</TableCell>
                    <TableCell>{member.phone}</TableCell>
                    <TableCell>{member.position}</TableCell>
                    <TableCell>
                      <Badge className={STATUS_BADGE_CLASS[member.status]}>
                        {member.status === "active" ? "Đang HĐ" : "Vô hiệu"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{formatDate(member.joinDate)}</TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="sm">
                            Thao tác
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => openEditDialog(member)}>Sửa</DropdownMenuItem>
                          <DropdownMenuItem
                            variant={member.status === "active" ? "destructive" : "default"}
                            onClick={() => setDeactivateTarget(member)}
                          >
                            {member.status === "active" ? "Vô hiệu hóa" : "Kích hoạt"}
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingStaff ? "Sửa nhân viên" : "Thêm nhân viên"}</DialogTitle>
            <DialogDescription>
              {editingStaff ? "Cập nhật thông tin nhân viên." : "Nhập thông tin để tạo nhân viên mới."}
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-4">
              <img src={PLACEHOLDER_AVATAR} alt="Avatar" className="size-14 rounded-full" />
              <Button type="button" variant="outline" size="sm">
                Thay ảnh
              </Button>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="staff-fullname">Họ tên*</Label>
              <Input
                id="staff-fullname"
                value={form.fullName}
                onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="staff-email">Email*</Label>
              <Input
                id="staff-email"
                type="email"
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="staff-phone">SĐT</Label>
              <Input
                id="staff-phone"
                value={form.phone}
                onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="staff-position">Vị trí</Label>
              <Input
                id="staff-position"
                value={form.position}
                onChange={(e) => setForm((f) => ({ ...f, position: e.target.value }))}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="staff-joindate">Ngày vào</Label>
              <Input
                id="staff-joindate"
                type="date"
                value={form.joinDate}
                onChange={(e) => setForm((f) => ({ ...f, joinDate: e.target.value }))}
              />
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="staff-active">Trạng thái</Label>
              <Switch
                id="staff-active"
                checked={form.active}
                onCheckedChange={(checked) => setForm((f) => ({ ...f, active: checked }))}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Hủy
            </Button>
            <Button onClick={() => setDialogOpen(false)}>Lưu</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deactivateTarget} onOpenChange={(open) => !open && setDeactivateTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {deactivateTarget?.status === "active" ? "Vô hiệu hóa nhân viên" : "Kích hoạt nhân viên"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              Bạn có chắc muốn {deactivateTarget?.status === "active" ? "vô hiệu hóa" : "kích hoạt"} nhân viên{" "}
              {deactivateTarget?.fullName}?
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
