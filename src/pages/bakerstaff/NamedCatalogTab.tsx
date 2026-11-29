import { useEffect, useState } from "react"
import { Loader2, Pencil, Plus, RotateCw, Search, Trash2, X } from "lucide-react"

import { ConfirmationDialog } from "@/components/common/ConfirmationDialog"
import { DataPagination } from "@/components/common/DataPagination"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { TableRowsSkeleton } from "@/components/ui/skeleton-patterns"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { getRecipeErrorMessage } from "@/lib/apiError"
import type { ApiPageResponse, PageParams } from "@/types"

const PAGE_SIZE = 20
const NAME_MAX_LENGTH = 150

interface NamedItem {
  id: string
  name: string
}

/** The shared shape of `toolService` and `recipeCategoryService` (both `{ name }` catalogs). */
export interface NamedCatalogService<T extends NamedItem> {
  list(search?: string, params?: PageParams): Promise<ApiPageResponse<T>>
  create(payload: { name: string }): Promise<T>
  update(id: string, payload: { name: string }): Promise<T>
  remove(id: string): Promise<void>
}

interface NamedCatalogTabProps<T extends NamedItem> {
  service: NamedCatalogService<T>
  /** Lower-case noun used in labels, e.g. "dụng cụ". */
  noun: string
  /** Shown in the delete confirmation: what a delete can break. */
  usageHint: string
}

/**
 * Paged, searchable list of a flat `{ id, name }` catalog with create / rename / delete.
 * Used for tools (`/api/v1/tools`) and recipe categories (`/api/v1/recipe-categories`).
 */
export function NamedCatalogTab<T extends NamedItem>({ service, noun, usageHint }: NamedCatalogTabProps<T>) {
  const [searchInput, setSearchInput] = useState("")
  const [search, setSearch] = useState("")
  const [page, setPage] = useState(0)
  const [items, setItems] = useState<T[]>([])
  const [totalPages, setTotalPages] = useState(0)
  const [totalElements, setTotalElements] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [actionError, setActionError] = useState<string | null>(null)

  const [dialog, setDialog] = useState<{ open: boolean; item: T | null }>({ open: false, item: null })
  const [name, setName] = useState("")
  const [formError, setFormError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  const [deleteTarget, setDeleteTarget] = useState<T | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim())
      setPage(0)
    }, 400)
    return () => clearTimeout(timer)
  }, [searchInput])

  useEffect(() => {
    let cancelled = false
    setIsLoading(true)
    setLoadError(null)
    service
      .list(search || undefined, { page, size: PAGE_SIZE, sort: "name,asc" })
      .then((res) => {
        if (cancelled) return
        if (res.content.length === 0 && page > 0 && res.totalPages > 0) {
          setPage(Math.min(page - 1, res.totalPages - 1))
          return
        }
        setItems(res.content)
        setTotalPages(res.totalPages)
        setTotalElements(res.totalElements)
        setIsLoading(false)
      })
      .catch((err) => {
        if (cancelled) return
        setLoadError(getRecipeErrorMessage(err, `Không thể tải danh sách ${noun}.`))
        setIsLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [service, noun, search, page, reloadKey])

  function openDialog(item: T | null) {
    setDialog({ open: true, item })
    setName(item?.name ?? "")
    setFormError(null)
  }

  async function handleSave() {
    const trimmed = name.trim()
    if (!trimmed) return setFormError(`Vui lòng nhập tên ${noun}.`)
    const editing = dialog.item
    setIsSaving(true)
    setFormError(null)
    try {
      if (editing) {
        const saved = await service.update(editing.id, { name: trimmed })
        setItems((current) => current.map((item) => (item.id === saved.id ? saved : item)))
      } else {
        await service.create({ name: trimmed })
        setReloadKey((k) => k + 1)
      }
      setDialog({ open: false, item: null })
    } catch (err) {
      setFormError(getRecipeErrorMessage(err, editing ? `Không thể đổi tên ${noun}.` : `Không thể thêm ${noun}.`))
    } finally {
      setIsSaving(false)
    }
  }

  async function handleDelete() {
    const target = deleteTarget
    if (!target) return
    setIsDeleting(true)
    setActionError(null)
    try {
      await service.remove(target.id)
      setReloadKey((k) => k + 1)
    } catch (err) {
      setActionError(getRecipeErrorMessage(err, `Không thể xóa "${target.name}" — có thể ${noun} đang được dùng trong công thức.`))
    } finally {
      setIsDeleting(false)
      setDeleteTarget(null)
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input className="pl-9" placeholder={`Tìm theo tên ${noun}...`} value={searchInput} onChange={(e) => setSearchInput(e.target.value)} />
        </div>
        <div className="flex items-center gap-3">
          {!isLoading && !loadError && <p className="text-sm text-muted-foreground">{totalElements} {noun}</p>}
          <Button onClick={() => openDialog(null)}>
            <Plus className="size-4" /> Thêm {noun}
          </Button>
        </div>
      </div>

      {actionError && (
        <div className="flex items-start justify-between gap-2 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          <span>{actionError}</span>
          <button type="button" onClick={() => setActionError(null)} aria-label="Đóng"><X className="size-4" /></button>
        </div>
      )}

      <Card className="py-0">
        <CardContent className="p-0">
          {isLoading ? (
            <TableRowsSkeleton columns={["text", "actions"]} rows={8} />
          ) : loadError ? (
            <div className="flex flex-col items-center gap-3 py-16 text-center">
              <p className="text-sm text-destructive">{loadError}</p>
              <Button variant="outline" onClick={() => setReloadKey((k) => k + 1)}><RotateCw className="size-4" /> Thử lại</Button>
            </div>
          ) : items.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-16 text-center">
              <p className="text-sm text-muted-foreground">{search ? `Không có ${noun} nào khớp "${search}".` : "Danh sách đang trống."}</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12 pl-4">#</TableHead>
                  <TableHead>Tên {noun}</TableHead>
                  <TableHead className="pr-4 text-right">Thao tác</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((item, index) => (
                  <TableRow key={item.id}>
                    <TableCell className="pl-4 text-muted-foreground tabular-nums">{page * PAGE_SIZE + index + 1}</TableCell>
                    <TableCell className="font-medium">{item.name}</TableCell>
                    <TableCell className="pr-4">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="icon-sm" title="Đổi tên" aria-label={`Đổi tên ${item.name}`} onClick={() => openDialog(item)}>
                          <Pencil className="size-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          className="text-destructive hover:text-destructive"
                          title="Xóa"
                          aria-label={`Xóa ${item.name}`}
                          onClick={() => setDeleteTarget(item)}
                        >
                          <Trash2 className="size-4" />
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

      {totalPages > 1 && <DataPagination page={page + 1} totalPages={totalPages} onPageChange={(p) => setPage(p - 1)} />}

      <Dialog open={dialog.open} onOpenChange={(open) => !isSaving && setDialog((current) => ({ ...current, open }))}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{dialog.item ? `Đổi tên ${noun}` : `Thêm ${noun}`}</DialogTitle>
            {dialog.item && <DialogDescription>Tên mới áp dụng cho mọi công thức đang dùng {noun} này.</DialogDescription>}
          </DialogHeader>
          {formError && <p className="text-sm text-destructive">{formError}</p>}
          <div className="grid gap-2">
            <Label htmlFor="named-catalog-name">Tên {noun} <span className="text-destructive">*</span></Label>
            <Input
              id="named-catalog-name"
              autoFocus
              maxLength={NAME_MAX_LENGTH}
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && void handleSave()}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" disabled={isSaving} onClick={() => setDialog({ open: false, item: null })}>Hủy</Button>
            <Button disabled={isSaving} onClick={() => void handleSave()}>
              {isSaving && <Loader2 className="size-4 animate-spin" />}
              {dialog.item ? "Lưu" : "Thêm"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmationDialog
        open={!!deleteTarget}
        title={`Xóa "${deleteTarget?.name ?? ""}"?`}
        description={usageHint}
        confirmLabel="Xóa"
        destructive
        isLoading={isDeleting}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        onConfirm={() => void handleDelete()}
      />
    </div>
  )
}
