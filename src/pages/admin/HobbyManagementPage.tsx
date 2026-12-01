import { useEffect, useMemo, useState } from "react"
import { Pencil, Plus, RefreshCw, Search, Sparkles, X } from "lucide-react"
import { toast } from "sonner"

import { ConfirmationDialog } from "@/components/common/ConfirmationDialog"
import { IconCircle } from "@/components/common/IconCircle"
import { PageHeader } from "@/components/common/PageHeader"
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
import { TableRowsSkeleton } from "@/components/ui/skeleton-patterns"
import { Switch } from "@/components/ui/switch"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { getApiErrorMessage } from "@/lib/apiError"
import { STATUS_TONE_CLASS } from "@/lib/statusStyles"
import { cn } from "@/lib/utils"
import { adminHobbyService } from "@/services/hobbyService"
import type { Hobby, SaveHobbyRequest } from "@/types"

// BE `SaveHobbyRequest`: name @NotBlank @Size(max = 100), description @Size(max = 255).
const NAME_MAX = 100
const DESCRIPTION_MAX = 255

type StatusFilter = "all" | "active" | "inactive"

interface HobbyFormState {
  name: string
  description: string
}

const EMPTY_FORM: HobbyFormState = { name: "", description: "" }

function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d")
}

/**
 * ADMIN CRUD for hobbies (`/api/v1/admin/hobbies`) used by the recommendation engine.
 * There is no delete button: the BE `DELETE` is a soft delete that only sets `active=false`,
 * i.e. the same as switching a hobby off.
 */
export default function HobbyManagementPage() {
  const [hobbies, setHobbies] = useState<Hobby[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)

  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all")

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<Hobby | null>(null)
  const [form, setForm] = useState<HobbyFormState>(EMPTY_FORM)
  const [formError, setFormError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  const [deactivateTarget, setDeactivateTarget] = useState<Hobby | null>(null)
  const [togglingId, setTogglingId] = useState<string | null>(null)

  async function loadHobbies() {
    setIsLoading(true)
    setLoadError(null)
    try {
      setHobbies(await adminHobbyService.list())
    } catch (e) {
      setLoadError(getApiErrorMessage(e, "Không tải được danh sách sở thích."))
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    void loadHobbies()
  }, [])

  const visibleHobbies = useMemo(() => {
    const query = normalize(search.trim())
    return hobbies.filter((hobby) => {
      if (statusFilter === "active" && !hobby.active) return false
      if (statusFilter === "inactive" && hobby.active) return false
      if (!query) return true
      return normalize(hobby.name).includes(query) || normalize(hobby.description ?? "").includes(query)
    })
  }, [hobbies, search, statusFilter])

  const isFiltering = search.trim() !== "" || statusFilter !== "all"

  function clearFilters() {
    setSearch("")
    setStatusFilter("all")
  }

  function openCreate() {
    setEditing(null)
    setForm(EMPTY_FORM)
    setFormError(null)
    setDialogOpen(true)
  }

  function openEdit(hobby: Hobby) {
    setEditing(hobby)
    setForm({ name: hobby.name, description: hobby.description ?? "" })
    setFormError(null)
    setDialogOpen(true)
  }

  async function handleSave() {
    const name = form.name.trim()
    if (!name) return setFormError("Tên sở thích không được để trống.")
    if (name.length > NAME_MAX) return setFormError(`Tên sở thích tối đa ${NAME_MAX} ký tự.`)
    const description = form.description.trim()
    if (description.length > DESCRIPTION_MAX) return setFormError(`Mô tả tối đa ${DESCRIPTION_MAX} ký tự.`)

    const payload: SaveHobbyRequest = { name, description: description || undefined }
    setIsSaving(true)
    setFormError(null)
    try {
      if (editing) await adminHobbyService.update(editing.id, payload)
      else await adminHobbyService.create(payload)
      setDialogOpen(false)
      toast.success(editing ? `Đã cập nhật sở thích “${name}”` : `Đã thêm sở thích “${name}”`)
      await loadHobbies()
    } catch (e) {
      setFormError(
        getApiErrorMessage(e, "Không lưu được sở thích. Vui lòng thử lại.", {
          409: "Tên sở thích đã tồn tại.",
          404: "Sở thích không còn tồn tại.",
        }),
      )
    } finally {
      setIsSaving(false)
    }
  }

  async function setActive(hobby: Hobby, active: boolean) {
    setTogglingId(hobby.id)
    try {
      const updated = await adminHobbyService.setActive(hobby.id, { active })
      setHobbies((list) => list.map((h) => (h.id === updated.id ? updated : h)))
      toast.success(active ? `Đã bật “${hobby.name}”` : `Đã tắt “${hobby.name}”`)
    } catch (e) {
      toast.error(getApiErrorMessage(e, "Không cập nhật được trạng thái sở thích.", { 404: "Sở thích không còn tồn tại." }))
    } finally {
      setDeactivateTarget(null)
      setTogglingId(null)
    }
  }

  function handleToggle(hobby: Hobby, nextActive: boolean) {
    // Switching off hides the hobby from customers, so confirm first; switching back on is immediate.
    if (nextActive) void setActive(hobby, true)
    else setDeactivateTarget(hobby)
  }

  function renderBody() {
    if (isLoading) {
      return (
        <TableRow className="hover:bg-transparent">
          <TableCell colSpan={4} className="p-0">
            <TableRowsSkeleton columns={["icon-text", "text", "badge", "actions"]} rows={6} />
          </TableCell>
        </TableRow>
      )
    }

    if (loadError) {
      return (
        <TableRow className="hover:bg-transparent">
          <TableCell colSpan={4}>
            <div className="flex flex-col items-center gap-3 py-10 text-center">
              <p role="alert" className="text-sm text-destructive">
                {loadError}
              </p>
              <Button variant="outline" size="sm" onClick={() => void loadHobbies()}>
                <RefreshCw className="h-4 w-4" />
                Thử lại
              </Button>
            </div>
          </TableCell>
        </TableRow>
      )
    }

    if (hobbies.length === 0) {
      return (
        <TableRow className="hover:bg-transparent">
          <TableCell colSpan={4}>
            <div className="flex flex-col items-center gap-3 py-12 text-center">
              <IconCircle icon={Sparkles} size="lg" />
              <div>
                <p className="font-medium">Chưa có sở thích nào</p>
                <p className="text-sm text-muted-foreground">Thêm sở thích để khách hàng chọn khi tạo hồ sơ.</p>
              </div>
              <Button size="sm" onClick={openCreate}>
                <Plus className="h-4 w-4" />
                Thêm sở thích
              </Button>
            </div>
          </TableCell>
        </TableRow>
      )
    }

    if (visibleHobbies.length === 0) {
      return (
        <TableRow className="hover:bg-transparent">
          <TableCell colSpan={4}>
            <div className="flex flex-col items-center gap-3 py-12 text-center">
              <IconCircle icon={Search} size="lg" />
              <p className="text-sm text-muted-foreground">Không có sở thích nào khớp bộ lọc.</p>
              <Button variant="outline" size="sm" onClick={clearFilters}>
                Xóa bộ lọc
              </Button>
            </div>
          </TableCell>
        </TableRow>
      )
    }

    return visibleHobbies.map((hobby) => (
      <TableRow key={hobby.id} className={cn(!hobby.active && "bg-muted/30")}>
        <TableCell className="pl-6">
          <div className="flex items-center gap-3">
            <IconCircle icon={Sparkles} size="sm" tone={hobby.active ? "primary" : "muted"} />
            <span className={cn("font-medium", !hobby.active && "text-muted-foreground")}>{hobby.name}</span>
          </div>
        </TableCell>
        <TableCell className="max-w-96">
          {hobby.description ? (
            <p className="line-clamp-2 text-sm text-muted-foreground" title={hobby.description}>
              {hobby.description}
            </p>
          ) : (
            <span className="text-sm italic text-muted-foreground/70">Chưa có mô tả</span>
          )}
        </TableCell>
        <TableCell>
          <div className="flex items-center gap-3">
            <Switch
              checked={hobby.active}
              disabled={togglingId === hobby.id}
              onCheckedChange={(checked) => handleToggle(hobby, checked)}
              aria-label={hobby.active ? `Tắt ${hobby.name}` : `Bật ${hobby.name}`}
            />
            <Badge className={hobby.active ? STATUS_TONE_CLASS.success : STATUS_TONE_CLASS.neutral}>
              {hobby.active ? "Đang dùng" : "Đã tắt"}
            </Badge>
          </div>
        </TableCell>
        <TableCell className="pr-6 text-right">
          <Button size="sm" variant="ghost" onClick={() => openEdit(hobby)}>
            <Pencil className="h-4 w-4" />
            Sửa
          </Button>
        </TableCell>
      </TableRow>
    ))
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Sở thích"
        description="Danh sách sở thích khách hàng chọn khi tạo hồ sơ, dùng để gợi ý công thức."
        actions={
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Thêm sở thích
          </Button>
        }
      />

      <Card className="gap-0 py-0">
        <div className="flex flex-col gap-3 border-b p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm theo tên hoặc mô tả…"
              className="pl-9 pr-9"
              aria-label="Tìm sở thích"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground"
                aria-label="Xóa tìm kiếm"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
          <Tabs value={statusFilter} onValueChange={(v) => setStatusFilter(v as StatusFilter)}>
            <TabsList>
              <TabsTrigger value="all">Tất cả</TabsTrigger>
              <TabsTrigger value="active">Đang dùng</TabsTrigger>
              <TabsTrigger value="inactive">Đã tắt</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-6">Tên</TableHead>
                <TableHead>Mô tả</TableHead>
                <TableHead>Trạng thái</TableHead>
                <TableHead className="pr-6 text-right">Thao tác</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>{renderBody()}</TableBody>
          </Table>
        </CardContent>
        {!isLoading && !loadError && isFiltering && visibleHobbies.length > 0 && (
          <p className="border-t px-6 py-3 text-xs text-muted-foreground">
            Đang hiển thị {visibleHobbies.length}/{hobbies.length} sở thích
          </p>
        )}
      </Card>

      <Dialog open={dialogOpen} onOpenChange={(open) => !isSaving && setDialogOpen(open)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? "Sửa sở thích" : "Thêm sở thích"}</DialogTitle>
            <DialogDescription>
              {editing ? "Thay đổi tên hoặc mô tả hiển thị cho khách hàng." : "Sở thích mới được bật ngay và khách hàng có thể chọn."}
            </DialogDescription>
          </DialogHeader>
          <form
            className="flex flex-col gap-4"
            onSubmit={(e) => {
              e.preventDefault()
              void handleSave()
            }}
          >
            {formError && (
              <p role="alert" className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {formError}
              </p>
            )}
            <div className="grid gap-2">
              <Label htmlFor="hobby-name">
                Tên sở thích <span className="text-destructive">*</span>
              </Label>
              <Input
                id="hobby-name"
                autoFocus
                maxLength={NAME_MAX}
                placeholder="Ví dụ: Làm bánh mì"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              />
              <p className="text-right text-xs text-muted-foreground">
                {form.name.length}/{NAME_MAX}
              </p>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="hobby-description">Mô tả</Label>
              <Textarea
                id="hobby-description"
                maxLength={DESCRIPTION_MAX}
                rows={3}
                placeholder="Mô tả ngắn giúp khách hàng hiểu sở thích này"
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              />
              <p className="text-right text-xs text-muted-foreground">
                {form.description.length}/{DESCRIPTION_MAX}
              </p>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" disabled={isSaving} onClick={() => setDialogOpen(false)}>
                Đóng
              </Button>
              <Button type="submit" disabled={isSaving || !form.name.trim()}>
                {isSaving ? "Đang lưu…" : editing ? "Lưu thay đổi" : "Thêm"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmationDialog
        open={!!deactivateTarget}
        title={`Tắt sở thích “${deactivateTarget?.name ?? ""}”?`}
        description="Khách hàng sẽ không còn thấy và chọn được sở thích này. Sở thích khách đã chọn trước đó vẫn được giữ, và bạn có thể bật lại bất cứ lúc nào."
        confirmLabel="Tắt"
        destructive
        isLoading={!!deactivateTarget && togglingId === deactivateTarget.id}
        onOpenChange={(open) => !open && setDeactivateTarget(null)}
        onConfirm={() => deactivateTarget && void setActive(deactivateTarget, false)}
      />
    </div>
  )
}
