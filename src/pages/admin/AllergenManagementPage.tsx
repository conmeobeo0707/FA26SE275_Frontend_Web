import { useEffect, useMemo, useState } from "react"
import { Pencil, Plus, RefreshCw, Search, ShieldAlert, X } from "lucide-react"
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
import { adminAllergenService } from "@/services/allergenService"
import type { Allergen, SaveAllergenRequest } from "@/types"

// BE `SaveAllergenRequest`: name @NotBlank @Size(max = 100), description @Size(max = 255).
const NAME_MAX = 100
const DESCRIPTION_MAX = 255

type StatusFilter = "all" | "active" | "inactive"

interface AllergenFormState {
  name: string
  description: string
}

const EMPTY_FORM: AllergenFormState = { name: "", description: "" }

function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d")
}

/**
 * ADMIN catalog of allergens (`/api/v1/admin/allergens`): customers declare theirs, baker staff tag them on
 * ingredients, and recommendations then skip recipes containing a customer's allergens. Same layout as the
 * hobby page. There is no delete button: the BE `DELETE` only sets `active=false`, i.e. the same as the switch.
 * The catalog starts empty after deploy (no seed).
 */
export default function AllergenManagementPage() {
  const [allergens, setAllergens] = useState<Allergen[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)

  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all")

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<Allergen | null>(null)
  const [form, setForm] = useState<AllergenFormState>(EMPTY_FORM)
  const [formError, setFormError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  const [deactivateTarget, setDeactivateTarget] = useState<Allergen | null>(null)
  const [togglingId, setTogglingId] = useState<string | null>(null)

  async function loadAllergens() {
    setIsLoading(true)
    setLoadError(null)
    try {
      setAllergens(await adminAllergenService.list())
    } catch (e) {
      setLoadError(getApiErrorMessage(e, "Không tải được danh sách chất gây dị ứng."))
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    void loadAllergens()
  }, [])

  const visibleAllergens = useMemo(() => {
    const query = normalize(search.trim())
    return allergens.filter((allergen) => {
      if (statusFilter === "active" && !allergen.active) return false
      if (statusFilter === "inactive" && allergen.active) return false
      if (!query) return true
      return normalize(allergen.name).includes(query) || normalize(allergen.description ?? "").includes(query)
    })
  }, [allergens, search, statusFilter])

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

  function openEdit(allergen: Allergen) {
    setEditing(allergen)
    setForm({ name: allergen.name, description: allergen.description ?? "" })
    setFormError(null)
    setDialogOpen(true)
  }

  async function handleSave() {
    const name = form.name.trim()
    if (!name) return setFormError("Tên chất gây dị ứng không được để trống.")
    if (name.length > NAME_MAX) return setFormError(`Tên chất gây dị ứng tối đa ${NAME_MAX} ký tự.`)
    const description = form.description.trim()
    if (description.length > DESCRIPTION_MAX) return setFormError(`Mô tả tối đa ${DESCRIPTION_MAX} ký tự.`)

    // PUT replaces both fields, so an emptied description is sent as "absent" and the BE clears it.
    const payload: SaveAllergenRequest = { name, description: description || undefined }
    setIsSaving(true)
    setFormError(null)
    try {
      if (editing) await adminAllergenService.update(editing.id, payload)
      else await adminAllergenService.create(payload)
      setDialogOpen(false)
      toast.success(editing ? `Đã cập nhật “${name}”` : `Đã thêm “${name}”`)
      await loadAllergens()
    } catch (e) {
      setFormError(
        getApiErrorMessage(e, "Không lưu được chất gây dị ứng. Vui lòng thử lại.", {
          409: "Tên chất gây dị ứng này đã tồn tại.",
          404: "Chất gây dị ứng không còn tồn tại.",
        }),
      )
    } finally {
      setIsSaving(false)
    }
  }

  async function setActive(allergen: Allergen, active: boolean) {
    setTogglingId(allergen.id)
    try {
      const updated = await adminAllergenService.setActive(allergen.id, { active })
      setAllergens((list) => list.map((a) => (a.id === updated.id ? updated : a)))
      toast.success(active ? `Đã dùng lại “${allergen.name}”` : `Đã ngừng sử dụng “${allergen.name}”`)
    } catch (e) {
      toast.error(
        getApiErrorMessage(e, "Không cập nhật được trạng thái chất gây dị ứng.", { 404: "Chất gây dị ứng không còn tồn tại." }),
      )
    } finally {
      setDeactivateTarget(null)
      setTogglingId(null)
    }
  }

  function handleToggle(allergen: Allergen, nextActive: boolean) {
    // Deactivating hides it from customers and staff pickers, so confirm first; reactivating is immediate.
    if (nextActive) void setActive(allergen, true)
    else setDeactivateTarget(allergen)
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
              <Button variant="outline" size="sm" onClick={() => void loadAllergens()}>
                <RefreshCw className="h-4 w-4" />
                Thử lại
              </Button>
            </div>
          </TableCell>
        </TableRow>
      )
    }

    if (allergens.length === 0) {
      return (
        <TableRow className="hover:bg-transparent">
          <TableCell colSpan={4}>
            <div className="flex flex-col items-center gap-3 py-12 text-center">
              <IconCircle icon={ShieldAlert} size="lg" />
              <div>
                <p className="font-medium">Chưa có chất gây dị ứng nào</p>
                <p className="text-sm text-muted-foreground">
                  Thêm danh mục để khách hàng khai báo dị ứng và nhân viên làm bánh gắn cho nguyên liệu.
                </p>
              </div>
              <Button size="sm" onClick={openCreate}>
                <Plus className="h-4 w-4" />
                Thêm chất gây dị ứng
              </Button>
            </div>
          </TableCell>
        </TableRow>
      )
    }

    if (visibleAllergens.length === 0) {
      return (
        <TableRow className="hover:bg-transparent">
          <TableCell colSpan={4}>
            <div className="flex flex-col items-center gap-3 py-12 text-center">
              <IconCircle icon={Search} size="lg" />
              <p className="text-sm text-muted-foreground">Không có chất gây dị ứng nào khớp bộ lọc.</p>
              <Button variant="outline" size="sm" onClick={clearFilters}>
                Xóa bộ lọc
              </Button>
            </div>
          </TableCell>
        </TableRow>
      )
    }

    return visibleAllergens.map((allergen) => (
      <TableRow key={allergen.id} className={cn(!allergen.active && "bg-muted/30")}>
        <TableCell className="pl-6">
          <div className="flex items-center gap-3">
            <IconCircle icon={ShieldAlert} size="sm" tone={allergen.active ? "primary" : "muted"} />
            <span className={cn("font-medium", !allergen.active && "text-muted-foreground")}>{allergen.name}</span>
          </div>
        </TableCell>
        <TableCell className="max-w-96">
          {allergen.description ? (
            <p className="line-clamp-2 text-sm text-muted-foreground" title={allergen.description}>
              {allergen.description}
            </p>
          ) : (
            <span className="text-sm italic text-muted-foreground/70">Chưa có mô tả</span>
          )}
        </TableCell>
        <TableCell>
          <div className="flex items-center gap-3">
            <Switch
              checked={allergen.active}
              disabled={togglingId === allergen.id}
              onCheckedChange={(checked) => handleToggle(allergen, checked)}
              aria-label={allergen.active ? `Ngừng sử dụng ${allergen.name}` : `Dùng lại ${allergen.name}`}
            />
            <Badge className={allergen.active ? STATUS_TONE_CLASS.success : STATUS_TONE_CLASS.neutral}>
              {allergen.active ? "Đang dùng" : "Ngừng sử dụng"}
            </Badge>
          </div>
        </TableCell>
        <TableCell className="pr-6 text-right">
          <Button size="sm" variant="ghost" onClick={() => openEdit(allergen)}>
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
        title="Chất gây dị ứng"
        description="Danh mục khách hàng chọn khi khai báo dị ứng và nhân viên gắn cho nguyên liệu. Món đề xuất cho khách sẽ bỏ qua các món chứa chất khách đã khai báo."
        actions={
          <Button onClick={openCreate}>
            <Plus className="h-4 w-4" />
            Thêm chất gây dị ứng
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
              aria-label="Tìm chất gây dị ứng"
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
              <TabsTrigger value="inactive">Ngừng sử dụng</TabsTrigger>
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
        {!isLoading && !loadError && isFiltering && visibleAllergens.length > 0 && (
          <p className="border-t px-6 py-3 text-xs text-muted-foreground">
            Đang hiển thị {visibleAllergens.length}/{allergens.length} chất gây dị ứng
          </p>
        )}
      </Card>

      <Dialog open={dialogOpen} onOpenChange={(open) => !isSaving && setDialogOpen(open)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? "Sửa chất gây dị ứng" : "Thêm chất gây dị ứng"}</DialogTitle>
            <DialogDescription>
              {editing
                ? "Thay đổi tên hoặc mô tả hiển thị cho khách hàng và nhân viên."
                : "Chất mới được dùng ngay: khách hàng chọn được và nhân viên gắn được cho nguyên liệu."}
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
              <Label htmlFor="allergen-name">
                Tên chất gây dị ứng <span className="text-destructive">*</span>
              </Label>
              <Input
                id="allergen-name"
                autoFocus
                maxLength={NAME_MAX}
                placeholder="Ví dụ: Gluten"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              />
              <p className="text-right text-xs text-muted-foreground">
                {form.name.length}/{NAME_MAX}
              </p>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="allergen-description">Mô tả</Label>
              <Textarea
                id="allergen-description"
                maxLength={DESCRIPTION_MAX}
                rows={3}
                placeholder="Ví dụ: Có trong bột mì, lúa mạch, yến mạch"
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
        title={`Ngừng sử dụng “${deactivateTarget?.name ?? ""}”?`}
        description="Khách hàng và nhân viên sẽ không chọn mới được chất này. Khai báo của khách và nguyên liệu đã gắn trước đó vẫn được giữ, và bạn có thể dùng lại bất cứ lúc nào."
        confirmLabel="Ngừng sử dụng"
        destructive
        isLoading={!!deactivateTarget && togglingId === deactivateTarget.id}
        onOpenChange={(open) => !open && setDeactivateTarget(null)}
        onConfirm={() => deactivateTarget && void setActive(deactivateTarget, false)}
      />
    </div>
  )
}
