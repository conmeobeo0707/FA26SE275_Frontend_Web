import { useEffect, useState } from "react"
import { Loader2, Pencil, Plus, RotateCw, Search, Tags, Trash2, X } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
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
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { TableRowsSkeleton } from "@/components/ui/skeleton-patterns"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { DataPagination } from "@/components/common/DataPagination"
import { PageHeader } from "@/components/common/PageHeader"
import { getApiErrorStatus, getRecipeErrorMessage } from "@/lib/apiError"
import { ingredientService } from "@/services/ingredientService"
import { recipeCategoryService } from "@/services/recipeCategoryService"
import { toolService } from "@/services/toolService"
import type { Ingredient, IngredientAlias } from "@/types"
import { NamedCatalogTab } from "./NamedCatalogTab"

// The catalog IS `/api/v1/ingredients` since BE migration V52 (2026-11-22) — the old
// `/api/v1/management/ingredient-catalog/**` (active toggle, "unlinked names" tab) no longer exists.

const PAGE_SIZE = 20
const NAME_MAX_LENGTH = 150

function AliasDialog({ ingredient, open, onOpenChange }: { ingredient: Ingredient | null; open: boolean; onOpenChange: (open: boolean) => void }) {
  const [aliases, setAliases] = useState<IngredientAlias[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [newAlias, setNewAlias] = useState("")
  const [newLang, setNewLang] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  /** BE currently restricts alias routes to role STAFF — show a clear notice instead of a generic error. */
  const [forbidden, setForbidden] = useState(false)

  useEffect(() => {
    if (!open || !ingredient) return
    let cancelled = false
    setIsLoading(true)
    setError(null)
    setForbidden(false)
    setNewAlias("")
    setNewLang("")
    ingredientService
      .listAliases(ingredient.id)
      .then((list) => {
        if (!cancelled) setAliases(list)
      })
      .catch((err) => {
        if (cancelled) return
        if (getApiErrorStatus(err) === 403) setForbidden(true)
        else setError(getRecipeErrorMessage(err, "Không thể tải danh sách tên gọi khác."))
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [open, ingredient])

  async function handleAdd() {
    const alias = newAlias.trim()
    if (!alias || !ingredient) return
    setError(null)
    setIsSubmitting(true)
    try {
      const created = await ingredientService.addAlias(ingredient.id, { alias, languageCode: newLang.trim() || undefined })
      setAliases((current) => [...current, created])
      setNewAlias("")
    } catch (err) {
      if (getApiErrorStatus(err) === 403) setForbidden(true)
      else setError(getRecipeErrorMessage(err, "Không thể thêm tên gọi khác."))
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleRemove(alias: IngredientAlias) {
    if (!ingredient) return
    setError(null)
    try {
      await ingredientService.removeAlias(ingredient.id, alias.id)
      setAliases((current) => current.filter((a) => a.id !== alias.id))
    } catch (err) {
      setError(getRecipeErrorMessage(err, "Không thể xóa tên gọi khác này."))
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Tên gọi khác — "{ingredient?.name}"</DialogTitle>
          <DialogDescription>
            Giúp ô tìm nguyên liệu và nhận diện ảnh khớp được tên tiếng Anh hoặc cách viết khác (VD: "bột mì đa dụng", "all-purpose flour").
          </DialogDescription>
        </DialogHeader>

        {forbidden ? (
          <p className="rounded-md border border-warning/30 bg-warning/10 px-3 py-2 text-sm text-warning">
            Tài khoản của bạn chưa được BE cấp quyền quản lý tên gọi khác (API hiện chỉ cho vai trò STAFF). Đã báo BE để mở cho Baker Staff.
          </p>
        ) : (
          <>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <div className="flex max-h-64 flex-col gap-2 overflow-y-auto">
              {isLoading ? (
                <p className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" /> Đang tải...</p>
              ) : aliases.length === 0 ? (
                <p className="text-sm text-muted-foreground">Chưa có tên gọi khác.</p>
              ) : (
                aliases.map((alias) => (
                  <div key={alias.id} className="flex items-center justify-between gap-2 rounded-md border px-3 py-1.5 text-sm">
                    <span className="flex items-center gap-2">
                      {alias.alias}
                      {alias.languageCode && <Badge variant="outline" className="uppercase">{alias.languageCode}</Badge>}
                    </span>
                    <Button variant="ghost" size="icon-sm" aria-label={`Xóa ${alias.alias}`} onClick={() => handleRemove(alias)}>
                      <X className="size-4" />
                    </Button>
                  </div>
                ))
              )}
            </div>
            <div className="flex gap-2">
              <Input
                placeholder="Tên gọi khác..."
                maxLength={NAME_MAX_LENGTH}
                value={newAlias}
                onChange={(e) => setNewAlias(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleAdd()}
              />
              <Input className="w-20" placeholder="vi/en" maxLength={10} value={newLang} onChange={(e) => setNewLang(e.target.value)} />
              <Button disabled={isSubmitting || !newAlias.trim()} onClick={handleAdd}>Thêm</Button>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}

function NameDialog({
  open,
  onOpenChange,
  ingredient,
  onSaved,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** null = create */
  ingredient: Ingredient | null
  onSaved: (saved: Ingredient, isNew: boolean) => void
}) {
  const [name, setName] = useState("")
  const [aliasText, setAliasText] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const isNew = !ingredient

  useEffect(() => {
    if (!open) return
    setName(ingredient?.name ?? "")
    setAliasText("")
    setError(null)
  }, [open, ingredient])

  async function handleSubmit() {
    const trimmed = name.trim()
    if (!trimmed) {
      setError("Vui lòng nhập tên nguyên liệu.")
      return
    }
    const aliases = aliasText
      .split(",")
      .map((a) => a.trim())
      .filter(Boolean)
    if (aliases.length > 20) {
      setError("Tối đa 20 tên gọi khác.")
      return
    }
    setIsSubmitting(true)
    setError(null)
    try {
      const saved = isNew
        ? await ingredientService.create({ name: trimmed, aliases: aliases.length ? aliases.map((alias) => ({ alias })) : undefined })
        : await ingredientService.update(ingredient.id, { name: trimmed })
      onSaved(saved, isNew)
      onOpenChange(false)
    } catch (err) {
      setError(getRecipeErrorMessage(err, isNew ? "Không thể tạo nguyên liệu." : "Không thể đổi tên nguyên liệu."))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isNew ? "Thêm nguyên liệu" : "Đổi tên nguyên liệu"}</DialogTitle>
          {!isNew && <DialogDescription>Tên mới áp dụng cho mọi công thức đang dùng nguyên liệu này.</DialogDescription>}
        </DialogHeader>
        {error && <p className="text-sm text-destructive">{error}</p>}
        <div className="grid gap-2">
          <Label htmlFor="ing-name">Tên nguyên liệu <span className="text-destructive">*</span></Label>
          <Input
            id="ing-name"
            autoFocus
            maxLength={NAME_MAX_LENGTH}
            placeholder="VD: Bột mì đa dụng"
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
          />
        </div>
        {isNew && (
          <div className="grid gap-2">
            <Label htmlFor="ing-aliases">Tên gọi khác (không bắt buộc)</Label>
            <Input
              id="ing-aliases"
              placeholder="Cách nhau bằng dấu phẩy — VD: all-purpose flour, bột số 11"
              value={aliasText}
              onChange={(e) => setAliasText(e.target.value)}
            />
          </div>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Hủy</Button>
          <Button disabled={isSubmitting} onClick={handleSubmit}>
            {isSubmitting && <Loader2 className="size-4 animate-spin" />}
            {isNew ? "Thêm" : "Lưu"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export default function IngredientCatalogPage() {
  const [searchInput, setSearchInput] = useState("")
  const [search, setSearch] = useState("")
  const [page, setPage] = useState(0)
  const [items, setItems] = useState<Ingredient[]>([])
  const [totalPages, setTotalPages] = useState(0)
  const [totalElements, setTotalElements] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [actionError, setActionError] = useState<string | null>(null)

  const [nameDialog, setNameDialog] = useState<{ open: boolean; ingredient: Ingredient | null }>({ open: false, ingredient: null })
  const [aliasTarget, setAliasTarget] = useState<Ingredient | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Ingredient | null>(null)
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
    ingredientService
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
        setLoadError(getRecipeErrorMessage(err, "Không thể tải danh mục nguyên liệu."))
        setIsLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [search, page, reloadKey])

  function handleSaved(saved: Ingredient, isNew: boolean) {
    if (isNew) setReloadKey((k) => k + 1)
    else setItems((current) => current.map((item) => (item.id === saved.id ? { ...item, name: saved.name } : item)))
  }

  async function handleDelete() {
    const target = deleteTarget
    if (!target) return
    setIsDeleting(true)
    setActionError(null)
    try {
      await ingredientService.remove(target.id)
      setReloadKey((k) => k + 1)
    } catch (err) {
      setActionError(
        getRecipeErrorMessage(err, `Không thể xóa "${target.name}" — có thể nguyên liệu đang được dùng trong công thức.`),
      )
    } finally {
      setIsDeleting(false)
      setDeleteTarget(null)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Danh mục nguyên liệu"
        description="Nguyên liệu, dụng cụ và danh mục công thức dùng chung cho mọi công thức."
      />

      <Tabs defaultValue="ingredients">
        <TabsList>
          <TabsTrigger value="ingredients">Nguyên liệu</TabsTrigger>
          <TabsTrigger value="tools">Dụng cụ</TabsTrigger>
          <TabsTrigger value="recipe-categories">Danh mục công thức</TabsTrigger>
        </TabsList>

        <TabsContent value="tools" className="mt-4">
          <NamedCatalogTab
            service={toolService}
            noun="dụng cụ"
            usageHint="Đây là xóa vĩnh viễn. Nếu dụng cụ đang được dùng trong công thức, thao tác có thể thất bại — hãy cân nhắc đổi tên thay vì xóa."
          />
        </TabsContent>

        <TabsContent value="recipe-categories" className="mt-4">
          <NamedCatalogTab
            service={recipeCategoryService}
            noun="danh mục"
            usageHint="Đây là xóa vĩnh viễn. Nếu danh mục đang được gán cho công thức, thao tác có thể thất bại — hãy cân nhắc đổi tên thay vì xóa."
          />
        </TabsContent>

        <TabsContent value="ingredients" className="mt-4 flex flex-col gap-4">
          <p className="text-sm text-muted-foreground">Đơn vị không lưu ở đây — mỗi công thức tự chọn đơn vị cho từng dòng.</p>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full sm:max-w-sm">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input className="pl-9" placeholder="Tìm theo tên nguyên liệu..." value={searchInput} onChange={(e) => setSearchInput(e.target.value)} />
            </div>
            <div className="flex items-center gap-3">
              {!isLoading && !loadError && <p className="text-sm text-muted-foreground">{totalElements} nguyên liệu</p>}
              <Button onClick={() => setNameDialog({ open: true, ingredient: null })}>
                <Plus className="size-4" /> Thêm nguyên liệu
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
                  <p className="text-sm text-muted-foreground">{search ? `Không có nguyên liệu nào khớp "${search}".` : "Danh mục đang trống."}</p>
                  <Button variant="outline" onClick={() => setNameDialog({ open: true, ingredient: null })}>
                    <Plus className="size-4" /> {search ? `Thêm "${search}"` : "Thêm nguyên liệu đầu tiên"}
                  </Button>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-12 pl-4">#</TableHead>
                      <TableHead>Tên nguyên liệu</TableHead>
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
                            <Button variant="ghost" size="sm" onClick={() => setAliasTarget(item)}>
                              <Tags className="size-4" /> Tên gọi khác
                            </Button>
                            <Button variant="ghost" size="icon-sm" title="Đổi tên" aria-label={`Đổi tên ${item.name}`} onClick={() => setNameDialog({ open: true, ingredient: item })}>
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
        </TabsContent>
      </Tabs>

      <NameDialog
        open={nameDialog.open}
        ingredient={nameDialog.ingredient}
        onOpenChange={(open) => setNameDialog((current) => ({ ...current, open }))}
        onSaved={handleSaved}
      />
      <AliasDialog ingredient={aliasTarget} open={!!aliasTarget} onOpenChange={(open) => !open && setAliasTarget(null)} />

      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xóa "{deleteTarget?.name}" khỏi danh mục?</AlertDialogTitle>
            <AlertDialogDescription>
              Đây là xóa vĩnh viễn, kèm toàn bộ tên gọi khác của nguyên liệu. Nếu nguyên liệu đang được dùng trong công thức, thao tác có thể
              thất bại — hãy cân nhắc đổi tên thay vì xóa.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Hủy</AlertDialogCancel>
            <AlertDialogAction disabled={isDeleting} className="bg-destructive text-white hover:bg-destructive/90" onClick={handleDelete}>
              Xóa
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
