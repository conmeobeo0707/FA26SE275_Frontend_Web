import { useMemo, useState } from "react"
import { AlertTriangle, Search, UserX } from "lucide-react"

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

// ─── INTERFACES (update to match schema.json) ───
// Values match the backend's `role` column exactly (ADMIN/MANAGER/STAFF/BAKER_STAFF/CUSTOMER).
type UserRole = "ADMIN" | "MANAGER" | "STAFF" | "BAKER_STAFF" | "CUSTOMER"
type UserStatus = "active" | "inactive"

interface User {
  id: string
  fullName: string
  email: string
  phone: string
  role: UserRole
  status: UserStatus
  createdAt: string
  avatar: string
}

const PLACEHOLDER_AVATAR = "https://placehold.co/40x40/d4b896/6b3d1e?text=U"
const formatDate = (s: string) => new Date(s).toLocaleDateString("vi-VN")

const ROLE_LABELS: Record<UserRole, string> = {
  ADMIN: "Admin",
  MANAGER: "Manager",
  STAFF: "Staff",
  BAKER_STAFF: "BakerStaff",
  CUSTOMER: "Khách hàng",
}

const ROLE_BADGE_CLASS: Record<UserRole, string> = {
  ADMIN: "bg-red-500/10 text-red-600 border border-red-500/30",
  MANAGER: "bg-purple-500/10 text-purple-600 border border-purple-500/30",
  STAFF: "bg-green-500/10 text-green-600 border border-green-500/30",
  BAKER_STAFF: "bg-amber-500/10 text-amber-600 border border-amber-500/30",
  CUSTOMER: "bg-blue-500/10 text-blue-600 border border-blue-500/30",
}

const STATUS_BADGE_CLASS: Record<UserStatus, string> = {
  active: "bg-green-500/10 text-green-600 border border-green-500/30",
  inactive: "bg-red-500/10 text-red-600 border border-red-500/30",
}

// ─── MOCK DATA ───
const MOCK_USERS: User[] = [
  { id: "1", fullName: "Nguyễn Văn An", email: "an@baker.vn", phone: "0901234567", role: "MANAGER", status: "active", createdAt: "2026-01-15", avatar: PLACEHOLDER_AVATAR },
  { id: "2", fullName: "Trần Thị Bình", email: "binh@baker.vn", phone: "0912345678", role: "STAFF", status: "active", createdAt: "2026-02-20", avatar: PLACEHOLDER_AVATAR },
  { id: "3", fullName: "Lê Minh Cường", email: "cuong@baker.vn", phone: "0923456789", role: "BAKER_STAFF", status: "inactive", createdAt: "2026-03-10", avatar: PLACEHOLDER_AVATAR },
  { id: "4", fullName: "Phạm Thị Dung", email: "dung@baker.vn", phone: "0934567890", role: "STAFF", status: "active", createdAt: "2026-04-05", avatar: PLACEHOLDER_AVATAR },
  { id: "5", fullName: "Ngô Văn Hải", email: "hai@baker.vn", phone: "0945678901", role: "BAKER_STAFF", status: "active", createdAt: "2026-05-12", avatar: PLACEHOLDER_AVATAR },
  { id: "6", fullName: "Đặng Thị Lan", email: "lan@baker.vn", phone: "0956789012", role: "CUSTOMER", status: "active", createdAt: "2026-06-01", avatar: PLACEHOLDER_AVATAR },
  { id: "7", fullName: "Vũ Minh Phát", email: "phat@baker.vn", phone: "0967890123", role: "ADMIN", status: "active", createdAt: "2026-01-01", avatar: PLACEHOLDER_AVATAR },
  { id: "8", fullName: "Hoàng Thị Quỳnh", email: "quynh@baker.vn", phone: "0978901234", role: "MANAGER", status: "inactive", createdAt: "2026-07-20", avatar: PLACEHOLDER_AVATAR },
]
// TODO: const { data: MOCK_USERS = [], isLoading, isError } = useQuery({ queryKey: ['admin-users'], queryFn: () => api.get('/admin/users') })

const PAGE_SIZE = 10

type RoleFilter = UserRole | "all"
type StatusFilter = UserStatus | "all"

interface UserFormState {
  fullName: string
  email: string
  phone: string
  role: UserRole
  active: boolean
}

const EMPTY_FORM: UserFormState = {
  fullName: "",
  email: "",
  phone: "",
  role: "STAFF",
  active: true,
}

export default function UserManagementPage() {
  const isLoading = false
  const isError = false

  const [search, setSearch] = useState("")
  const [roleFilter, setRoleFilter] = useState<RoleFilter>("all")
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all")
  const [page, setPage] = useState(1)

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingUser, setEditingUser] = useState<User | null>(null)
  const [form, setForm] = useState<UserFormState>(EMPTY_FORM)

  const [deactivateTarget, setDeactivateTarget] = useState<User | null>(null)

  const filteredUsers = useMemo(() => {
    const term = search.trim().toLowerCase()
    return MOCK_USERS.filter((user) => {
      const matchesTerm =
        !term ||
        user.fullName.toLowerCase().includes(term) ||
        user.email.toLowerCase().includes(term)
      const matchesRole = roleFilter === "all" || user.role === roleFilter
      const matchesStatus = statusFilter === "all" || user.status === statusFilter
      return matchesTerm && matchesRole && matchesStatus
    })
  }, [search, roleFilter, statusFilter])

  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / PAGE_SIZE))
  const pagedUsers = filteredUsers.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  function openCreateDialog() {
    setEditingUser(null)
    setForm(EMPTY_FORM)
    setDialogOpen(true)
  }

  function openEditDialog(user: User) {
    setEditingUser(user)
    setForm({
      fullName: user.fullName,
      email: user.email,
      phone: user.phone,
      role: user.role,
      active: user.status === "active",
    })
    setDialogOpen(true)
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-semibold tracking-tight">Quản lý tài khoản</h1>
          <Badge variant="secondary">{filteredUsers.length}</Badge>
        </div>
        <Button onClick={openCreateDialog}>Thêm tài khoản</Button>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Tìm theo tên hoặc email..."
            className="pl-9"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
          />
        </div>
        <Select
          value={roleFilter}
          onValueChange={(value) => {
            setRoleFilter(value as RoleFilter)
            setPage(1)
          }}
        >
          <SelectTrigger className="w-full sm:w-48">
            <SelectValue placeholder="Tất cả vai trò" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tất cả vai trò</SelectItem>
            <SelectItem value="ADMIN">Admin</SelectItem>
            <SelectItem value="MANAGER">Manager</SelectItem>
            <SelectItem value="STAFF">Staff</SelectItem>
            <SelectItem value="BAKER_STAFF">BakerStaff</SelectItem>
            <SelectItem value="CUSTOMER">Khách hàng</SelectItem>
          </SelectContent>
        </Select>
        <Select
          value={statusFilter}
          onValueChange={(value) => {
            setStatusFilter(value as StatusFilter)
            setPage(1)
          }}
        >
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
                  {Array.from({ length: 8 }).map((__, col) => (
                    <Skeleton key={col} className="h-8 flex-1" />
                  ))}
                </div>
              ))}
            </div>
          ) : isError ? (
            <div className="flex flex-col items-center gap-2 py-16 text-center">
              <AlertTriangle className="size-8 text-destructive" />
              <p className="text-sm text-muted-foreground">Không thể tải dữ liệu tài khoản.</p>
            </div>
          ) : pagedUsers.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-16 text-center">
              <UserX className="size-8 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">Không tìm thấy tài khoản nào phù hợp</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Ảnh</TableHead>
                  <TableHead>Họ tên</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>SĐT</TableHead>
                  <TableHead>Vai trò</TableHead>
                  <TableHead>Trạng thái</TableHead>
                  <TableHead>Ngày tạo</TableHead>
                  <TableHead className="text-right">Thao tác</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pagedUsers.map((user) => (
                  <TableRow key={user.id}>
                    <TableCell>
                      <img src={user.avatar} alt={user.fullName} className="size-8 rounded-full" />
                    </TableCell>
                    <TableCell className="font-medium">{user.fullName}</TableCell>
                    <TableCell className="text-muted-foreground">{user.email}</TableCell>
                    <TableCell>{user.phone}</TableCell>
                    <TableCell>
                      <Badge className={ROLE_BADGE_CLASS[user.role]}>{ROLE_LABELS[user.role]}</Badge>
                    </TableCell>
                    <TableCell>
                      <Badge className={STATUS_BADGE_CLASS[user.status]}>
                        {user.status === "active" ? "Đang HĐ" : "Vô hiệu"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{formatDate(user.createdAt)}</TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="sm">
                            Thao tác
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => openEditDialog(user)}>Xem</DropdownMenuItem>
                          <DropdownMenuItem onClick={() => openEditDialog(user)}>Sửa</DropdownMenuItem>
                          <DropdownMenuItem
                            variant={user.status === "active" ? "destructive" : "default"}
                            onClick={() => setDeactivateTarget(user)}
                          >
                            {user.status === "active" ? "Vô hiệu hóa" : "Kích hoạt"}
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

      {!isLoading && !isError && filteredUsers.length > 0 && (
        <div className="flex items-center justify-end gap-3">
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
            Trước
          </Button>
          <span className="text-sm text-muted-foreground">
            Trang {page} / {totalPages}
          </span>
          <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
            Sau
          </Button>
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingUser ? "Sửa tài khoản" : "Thêm tài khoản"}</DialogTitle>
            <DialogDescription>
              {editingUser ? "Cập nhật thông tin tài khoản." : "Nhập thông tin để tạo tài khoản mới."}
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
              <Label htmlFor="user-fullname">Họ tên*</Label>
              <Input
                id="user-fullname"
                value={form.fullName}
                onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="user-email">Email*</Label>
              <Input
                id="user-email"
                type="email"
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="user-phone">SĐT</Label>
              <Input
                id="user-phone"
                value={form.phone}
                onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
              />
            </div>
            <div className="grid gap-2">
              <Label>Vai trò*</Label>
              <Select value={form.role} onValueChange={(value) => setForm((f) => ({ ...f, role: value as UserRole }))}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ADMIN">Admin</SelectItem>
                  <SelectItem value="MANAGER">Manager</SelectItem>
                  <SelectItem value="STAFF">Staff</SelectItem>
                  <SelectItem value="BAKER_STAFF">BakerStaff</SelectItem>
                  <SelectItem value="CUSTOMER">Khách hàng</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center justify-between">
              <Label htmlFor="user-active">Trạng thái</Label>
              <Switch
                id="user-active"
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
              {deactivateTarget?.status === "active" ? "Vô hiệu hóa tài khoản" : "Kích hoạt tài khoản"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              Bạn có chắc muốn {deactivateTarget?.status === "active" ? "vô hiệu hóa" : "kích hoạt"} tài khoản{" "}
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
