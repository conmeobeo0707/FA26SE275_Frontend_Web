import { useEffect, useMemo, useState } from "react"
import { Search, Users } from "lucide-react"
import { adminAccountService } from "@/services/adminAccountService"
import { AccountStatus, StaffRole, type StaffAccount } from "@/types"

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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

// ─── INTERFACES ───
// Backend only manages STAFF/MANAGER/BAKER_STAFF accounts here (not ADMIN or
// CUSTOMER) — see UserManagementPage.tsx for the broader, still-mocked view.
type StaffStatus = "active" | "inactive"

const PLACEHOLDER_AVATAR = "https://placehold.co/40x40/d4b896/6b3d1e?text=S"
const formatDate = (s: string) => new Date(s).toLocaleDateString("vi-VN")
const toStaffStatus = (status: StaffAccount["status"]): StaffStatus => (status === "ACTIVE" ? "active" : "inactive")

const STATUS_BADGE_CLASS: Record<StaffStatus, string> = {
  active: "bg-green-500/10 text-green-600 border border-green-500/30",
  inactive: "bg-red-500/10 text-red-600 border border-red-500/30",
}

const ROLE_LABELS: Record<StaffRole, string> = {
  [StaffRole.Staff]: "Nhân viên",
  [StaffRole.Manager]: "Quản lý",
  [StaffRole.BakerStaff]: "Thợ làm bánh",
}

type StatusFilter = StaffStatus | "all"

interface StaffFormState {
  fullName: string
  email: string
  phone: string
  role: StaffRole
  active: boolean
}

const EMPTY_FORM: StaffFormState = {
  fullName: "",
  email: "",
  phone: "",
  role: StaffRole.Staff,
  active: true,
}

export default function StaffManagementPage() {
  const [staff, setStaff] = useState<StaffAccount[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all")

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingStaff, setEditingStaff] = useState<StaffAccount | null>(null)
  const [form, setForm] = useState<StaffFormState>(EMPTY_FORM)
  const [isSaving, setIsSaving] = useState(false)

  const [deactivateTarget, setDeactivateTarget] = useState<StaffAccount | null>(null)

  async function loadStaff() {
    setIsLoading(true)
    setError(null)
    try {
      setStaff(await adminAccountService.list())
    } catch {
      setError("Failed to load staff accounts. Please try again.")
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadStaff()
  }, [])

  const filteredStaff = useMemo(() => {
    const term = search.trim().toLowerCase()
    return staff.filter((member) => {
      const matchesTerm =
        !term ||
        member.fullName.toLowerCase().includes(term) ||
        member.email.toLowerCase().includes(term)
      const matchesStatus = statusFilter === "all" || toStaffStatus(member.status) === statusFilter
      return matchesTerm && matchesStatus
    })
  }, [staff, search, statusFilter])

  function openCreateDialog() {
    setEditingStaff(null)
    setForm(EMPTY_FORM)
    setDialogOpen(true)
  }

  function openEditDialog(member: StaffAccount) {
    setEditingStaff(member)
    setForm({
      fullName: member.fullName,
      email: member.email,
      phone: member.phone ?? "",
      role: member.role,
      active: member.status === "ACTIVE",
    })
    setDialogOpen(true)
  }

  async function handleSaveStaff() {
    setIsSaving(true)
    setError(null)
    try {
      if (editingStaff) {
        await adminAccountService.update(editingStaff.id, {
          fullName: form.fullName,
          role: form.role,
          phone: form.phone || undefined,
        })
      } else {
        await adminAccountService.create({
          fullName: form.fullName,
          email: form.email,
          role: form.role,
          phone: form.phone || undefined,
        })
      }
      setDialogOpen(false)
      await loadStaff()
    } catch {
      setError("Failed to save staff account. Please try again.")
    } finally {
      setIsSaving(false)
    }
  }

  async function handleConfirmToggleStatus() {
    if (!deactivateTarget) return
    setError(null)
    try {
      await adminAccountService.setStatus(deactivateTarget.id, {
        status: deactivateTarget.status === "ACTIVE" ? AccountStatus.Inactive : AccountStatus.Active,
      })
      setDeactivateTarget(null)
      await loadStaff()
    } catch {
      setError("Failed to update account status. Please try again.")
    }
  }

  return (
    <div className="flex flex-col gap-6">
      {error && <p className="text-sm text-destructive">{error}</p>}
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
                  <TableHead>Ngày tạo</TableHead>
                  <TableHead className="text-right">Thao tác</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredStaff.map((member) => {
                  const status = toStaffStatus(member.status)
                  return (
                  <TableRow key={member.id}>
                    <TableCell>
                      <img src={member.avatarUrl || PLACEHOLDER_AVATAR} alt={member.fullName} className="size-8 rounded-full" />
                    </TableCell>
                    <TableCell className="font-medium">{member.fullName}</TableCell>
                    <TableCell className="text-muted-foreground">{member.email}</TableCell>
                    <TableCell>{member.phone}</TableCell>
                    <TableCell>{ROLE_LABELS[member.role]}</TableCell>
                    <TableCell>
                      <Badge className={STATUS_BADGE_CLASS[status]}>
                        {status === "active" ? "Đang HĐ" : "Vô hiệu"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{formatDate(member.createdAt)}</TableCell>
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
                            variant={status === "active" ? "destructive" : "default"}
                            onClick={() => setDeactivateTarget(member)}
                          >
                            {status === "active" ? "Vô hiệu hóa" : "Kích hoạt"}
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                  )
                })}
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
                disabled={!!editingStaff}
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
              <Label>Vị trí*</Label>
              <Select value={form.role} onValueChange={(value) => setForm((f) => ({ ...f, role: value as StaffRole }))}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.values(StaffRole).map((role) => (
                    <SelectItem key={role} value={role}>{ROLE_LABELS[role]}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Hủy
            </Button>
            <Button onClick={handleSaveStaff} disabled={isSaving}>{isSaving ? "Đang lưu…" : "Lưu"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deactivateTarget} onOpenChange={(open) => !open && setDeactivateTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {deactivateTarget?.status === "ACTIVE" ? "Vô hiệu hóa nhân viên" : "Kích hoạt nhân viên"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              Bạn có chắc muốn {deactivateTarget?.status === "ACTIVE" ? "vô hiệu hóa" : "kích hoạt"} nhân viên{" "}
              {deactivateTarget?.fullName}?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Hủy</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmToggleStatus}>Xác nhận</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
