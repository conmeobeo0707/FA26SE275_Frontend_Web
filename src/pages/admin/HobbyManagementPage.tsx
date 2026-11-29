import { useEffect, useState } from "react"

import { ConfirmationDialog } from "@/components/common/ConfirmationDialog"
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
import { Switch } from "@/components/ui/switch"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Textarea } from "@/components/ui/textarea"
import { getApiErrorMessage } from "@/lib/apiError"
import { STATUS_TONE_CLASS } from "@/lib/statusStyles"
import { adminHobbyService } from "@/services/hobbyService"
import type { Hobby, SaveHobbyRequest } from "@/types"

// BE `SaveHobbyRequest`: name @NotBlank @Size(max = 100), description @Size(max = 255).
const NAME_MAX = 100
const DESCRIPTION_MAX = 255

interface HobbyFormState {
  name: string
  description: string
}

const EMPTY_FORM: HobbyFormState = { name: "", description: "" }

/**
 * ADMIN CRUD for hobbies (`/api/v1/admin/hobbies`) used by the recommendation engine.
 * There is no delete button: the BE `DELETE` is a soft delete that only sets `active=false`,
 * i.e. the same as switching a hobby off.
 */
export default function HobbyManagementPage() {
  const [hobbies, setHobbies] = useState<Hobby[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<Hobby | null>(null)
  const [form, setForm] = useState<HobbyFormState>(EMPTY_FORM)
  const [formError, setFormError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  const [deactivateTarget, setDeactivateTarget] = useState<Hobby | null>(null)
  const [togglingId, setTogglingId] = useState<string | null>(null)

  async function loadHobbies() {
    setIsLoading(true)
    setError(null)
    try {
      setHobbies(await adminHobbyService.list())
    } catch (e) {
      setError(getApiErrorMessage(e, "Không tải được danh sách sở thích."))
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    void loadHobbies()
  }, [])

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
    setError(null)
    try {
      const updated = await adminHobbyService.setActive(hobby.id, { active })
      setHobbies((list) => list.map((h) => (h.id === updated.id ? updated : h)))
      setDeactivateTarget(null)
    } catch (e) {
      setDeactivateTarget(null)
      setError(getApiErrorMessage(e, "Không cập nhật được trạng thái sở thích.", { 404: "Sở thích không còn tồn tại." }))
    } finally {
      setTogglingId(null)
    }
  }

  function handleToggle(hobby: Hobby, nextActive: boolean) {
    // Switching off hides the hobby from customers, so confirm first; switching back on is immediate.
    if (nextActive) void setActive(hobby, true)
    else setDeactivateTarget(hobby)
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Sở thích"
        description="Danh sách sở thích khách hàng chọn khi tạo hồ sơ, dùng để gợi ý công thức."
        actions={<Button onClick={openCreate}>Thêm sở thích</Button>}
      />

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Tên</TableHead>
                <TableHead>Mô tả</TableHead>
                <TableHead>Trạng thái</TableHead>
                <TableHead className="text-right">Thao tác</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={4} className="py-12 text-center text-muted-foreground">
                    Đang tải…
                  </TableCell>
                </TableRow>
              ) : hobbies.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="py-12 text-center text-muted-foreground">
                    Chưa có sở thích nào
                  </TableCell>
                </TableRow>
              ) : (
                hobbies.map((hobby) => (
                  <TableRow key={hobby.id}>
                    <TableCell className="font-medium">{hobby.name}</TableCell>
                    <TableCell className="max-w-80 truncate text-muted-foreground">{hobby.description || "—"}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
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
                    <TableCell className="text-right">
                      <Button size="sm" variant="ghost" onClick={() => openEdit(hobby)}>
                        Sửa
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={(open) => !isSaving && setDialogOpen(open)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? "Sửa sở thích" : "Thêm sở thích"}</DialogTitle>
            <DialogDescription>
              {editing ? "Thay đổi tên hoặc mô tả hiển thị cho khách hàng." : "Sở thích mới được bật ngay và khách hàng có thể chọn."}
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-4">
            {formError && (
              <p role="alert" className="text-sm text-destructive">
                {formError}
              </p>
            )}
            <div className="grid gap-2">
              <Label htmlFor="hobby-name">Tên sở thích*</Label>
              <Input
                id="hobby-name"
                maxLength={NAME_MAX}
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="hobby-description">Mô tả</Label>
              <Textarea
                id="hobby-description"
                maxLength={DESCRIPTION_MAX}
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              />
              <p className="text-right text-xs text-muted-foreground">
                {form.description.length}/{DESCRIPTION_MAX}
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" disabled={isSaving} onClick={() => setDialogOpen(false)}>
              Đóng
            </Button>
            <Button disabled={isSaving} onClick={() => void handleSave()}>
              {isSaving ? "Đang lưu…" : "Lưu"}
            </Button>
          </DialogFooter>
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
