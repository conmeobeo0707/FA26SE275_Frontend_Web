import { useCallback, useEffect, useState } from "react"
import { toast } from "sonner"

import { ConfirmationDialog } from "@/components/common/ConfirmationDialog"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectSeparator, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { getRecipeErrorMessage } from "@/lib/apiError"
import { STATUS_TONE_CLASS } from "@/lib/statusStyles"
import { allergenService } from "@/services/allergenService"
import { ingredientService } from "@/services/ingredientService"
import type { Allergen, CatalogStatus, Ingredient, PageParams } from "@/types"
import { catalogNameDialogCopy, type CatalogNameDialogMode } from "./catalogCopy"
import { CatalogAliasDialog } from "./CatalogAliasDialog"
import { CatalogImportButton } from "./CatalogImportButton"
import { CatalogListShell } from "./CatalogListShell"
import { CatalogNameDialog } from "./CatalogNameDialog"
import { CatalogNameCell, CatalogRowActions, CatalogStatusFilter } from "./CatalogRowParts"
import { IngredientAllergenDialog } from "./IngredientAllergenDialog"
import { useApprovableCatalogList } from "./useCatalogList"

// The catalog IS `/api/v1/ingredients` since BE migration V52 (2026-11-22) — the old
// `/api/v1/management/ingredient-catalog/**` (active toggle, "unlinked names" tab) no longer exists.

const NAME_MAX_LENGTH = 150

/** Allergen filter values besides an allergen id. */
const ALLERGEN_FILTER_ALL = "all"
const ALLERGEN_FILTER_MISSING = "missing"

/** Tagged allergens as badges; inactive ones muted. "Chưa có" when none — which may also mean "contains none". */
function AllergenBadges({ allergens }: { allergens?: Allergen[] }) {
  if (!allergens?.length) return <span className="text-sm italic text-muted-foreground/70">Chưa có</span>
  return (
    <div className="flex flex-wrap gap-1">
      {allergens.map((allergen) => (
        <Badge
          key={allergen.id}
          className={allergen.active ? STATUS_TONE_CLASS.warning : STATUS_TONE_CLASS.neutral}
          title={allergen.active ? allergen.description ?? undefined : "Ngừng sử dụng"}
        >
          {allergen.name}
        </Badge>
      ))}
    </div>
  )
}

export function IngredientsTab() {
  const [allergenFilter, setAllergenFilter] = useState(ALLERGEN_FILTER_ALL)
  const [allergenOptions, setAllergenOptions] = useState<Allergen[]>([])

  useEffect(() => {
    // Only feeds the filter: if it fails, the filter still offers "Tất cả" / "Chưa có thông tin dị ứng".
    allergenService
      .listActive()
      .then(setAllergenOptions)
      .catch(() => {})
  }, [])

  const fetchPage = useCallback(
    (search: string | undefined, params: PageParams & { status?: CatalogStatus }) =>
      ingredientService.list(search, {
        ...params,
        ...(allergenFilter === ALLERGEN_FILTER_MISSING
          ? { missingAllergenInfo: true }
          : allergenFilter !== ALLERGEN_FILTER_ALL
            ? { allergenId: allergenFilter }
            : {}),
      }),
    [allergenFilter],
  )
  const list = useApprovableCatalogList(fetchPage, "Không thể tải danh mục nguyên liệu.")
  const [allergenTarget, setAllergenTarget] = useState<Ingredient | null>(null)

  function changeAllergenFilter(next: string) {
    setAllergenFilter(next)
    list.setPage(0)
  }

  function handleAllergensSaved(saved: Ingredient) {
    // A filtered view may no longer include the row, so refetch; otherwise patch it in place.
    if (allergenFilter !== ALLERGEN_FILTER_ALL) {
      list.reload()
      return
    }
    list.setItems((current) => current.map((item) => (item.id === saved.id ? { ...item, allergens: saved.allergens } : item)))
  }
  const [actionError, setActionError] = useState<string | null>(null)
  const [dialog, setDialog] = useState<{ open: boolean; mode: CatalogNameDialogMode; ingredient: Ingredient | null }>({
    open: false,
    mode: "create",
    ingredient: null,
  })
  const [aliasTarget, setAliasTarget] = useState<Ingredient | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Ingredient | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  const copy = catalogNameDialogCopy("nguyên liệu", dialog.mode)

  async function handleSave(name: string, aliases: string[]) {
    const { mode, ingredient } = dialog
    if (mode === "create") {
      await ingredientService.create({ name, aliases: aliases.length ? aliases.map((alias) => ({ alias })) : undefined })
      list.reload()
    } else if (mode === "approve" && ingredient) {
      // Approved items leave the pending list.
      const approved = await ingredientService.approve(ingredient.id, name !== ingredient.name ? { name } : undefined)
      if (!approved.allergens?.length) toast.warning(`“${approved.name}” chưa có thông tin dị ứng. Nhớ gắn chất nếu có.`)
      list.reload()
    } else if (ingredient) {
      const saved = await ingredientService.update(ingredient.id, { name })
      list.setItems((current) => current.map((item) => (item.id === saved.id ? { ...item, name: saved.name } : item)))
    }
  }

  async function handleDelete() {
    const target = deleteTarget
    if (!target) return
    setIsDeleting(true)
    setActionError(null)
    try {
      await ingredientService.remove(target.id)
      list.reload()
    } catch (err) {
      setActionError(getRecipeErrorMessage(err, `Không thể xóa "${target.name}" — có thể nguyên liệu đang được dùng trong công thức.`))
    } finally {
      setIsDeleting(false)
      setDeleteTarget(null)
    }
  }

  const tableHeader = (
    <TableHeader>
      <TableRow>
        <TableHead className="w-12 pl-4">#</TableHead>
        <TableHead>Tên nguyên liệu</TableHead>
        <TableHead>Chất gây dị ứng</TableHead>
        <TableHead className="text-right">Lượt dùng</TableHead>
        <TableHead className="pr-4 text-right">Thao tác</TableHead>
      </TableRow>
    </TableHeader>
  )

  return (
    <>
      <p className="mb-4 text-sm text-muted-foreground">
        Đơn vị không gắn với nguyên liệu — mỗi công thức tự chọn đơn vị cho từng dòng, từ danh sách ở tab "Đơn vị".
      </p>

      <CatalogListShell
        list={list}
        searchPlaceholder="Tìm theo tên nguyên liệu..."
        countLabel={`${list.totalElements} nguyên liệu`}
        addLabel="Thêm nguyên liệu"
        onAdd={() => setDialog({ open: true, mode: "create", ingredient: null })}
        actionError={actionError}
        onDismissError={() => setActionError(null)}
        emptyMessage={
          list.search
            ? `Không có nguyên liệu nào khớp "${list.search}".`
            : allergenFilter === ALLERGEN_FILTER_MISSING
              ? "Mọi nguyên liệu đều đã có thông tin dị ứng."
              : allergenFilter !== ALLERGEN_FILTER_ALL
                ? "Không có nguyên liệu nào chứa chất này."
                : list.isPendingView
                  ? "Không có nguyên liệu nào đang chờ duyệt."
                  : "Danh mục đang trống."
        }
        skeletonColumns={["text", "text", "badge", "text", "actions"]}
        tableHeader={tableHeader}
        filters={
          <>
            <CatalogStatusFilter value={list.status} onChange={list.changeStatus} />
            <Select value={allergenFilter} onValueChange={changeAllergenFilter}>
              <SelectTrigger aria-label="Lọc theo chất gây dị ứng" className="w-full sm:w-56">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALLERGEN_FILTER_ALL}>Dị ứng: tất cả</SelectItem>
                <SelectItem value={ALLERGEN_FILTER_MISSING}>Chưa có thông tin dị ứng</SelectItem>
                {allergenOptions.length > 0 && <SelectSeparator />}
                {allergenOptions.map((allergen) => (
                  <SelectItem key={allergen.id} value={allergen.id}>
                    Chứa {allergen.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </>
        }
        extraActions={<CatalogImportButton resource="ingredients" onImported={list.reload} />}
      >
        <Table>
          {tableHeader}
          <TableBody>
            {list.items.map((item, index) => (
              <TableRow key={item.id}>
                <TableCell className="pl-4 text-muted-foreground tabular-nums">{list.rowNumber(index)}</TableCell>
                <TableCell className="font-medium"><CatalogNameCell name={item.name} status={item.status} /></TableCell>
                <TableCell className="max-w-64"><AllergenBadges allergens={item.allergens} /></TableCell>
                <TableCell className="text-right tabular-nums text-muted-foreground">{item.usageCount ?? 0}</TableCell>
                <TableCell className="pr-4">
                  <CatalogRowActions
                    item={item}
                    onApprove={() => setDialog({ open: true, mode: "approve", ingredient: item })}
                    onAllergens={() => setAllergenTarget(item)}
                    onAliases={() => setAliasTarget(item)}
                    onRename={() => setDialog({ open: true, mode: "rename", ingredient: item })}
                    onDelete={() => setDeleteTarget(item)}
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CatalogListShell>

      <CatalogNameDialog
        open={dialog.open}
        onOpenChange={(open) => setDialog((current) => ({ ...current, open }))}
        title={copy.title}
        description={copy.description}
        label="Tên nguyên liệu"
        placeholder="VD: Bột mì đa dụng"
        maxLength={NAME_MAX_LENGTH}
        initialName={dialog.ingredient?.name ?? ""}
        aliasPlaceholder={dialog.mode === "create" ? "Cách nhau bằng dấu phẩy — VD: all-purpose flour, bột số 11" : undefined}
        submitLabel={copy.submitLabel}
        errorFallback={copy.errorFallback}
        onSubmit={handleSave}
      />

      <IngredientAllergenDialog ingredient={allergenTarget} onClose={() => setAllergenTarget(null)} onSaved={handleAllergensSaved} />

      <CatalogAliasDialog
        owner={aliasTarget}
        onClose={() => setAliasTarget(null)}
        service={ingredientService}
        description='Giúp ô tìm nguyên liệu và nhận diện ảnh khớp được tên tiếng Anh hoặc cách viết khác (VD: "bột mì đa dụng", "all-purpose flour").'
        maxLength={NAME_MAX_LENGTH}
        showLanguage
      />

      <ConfirmationDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title={`Xóa "${deleteTarget?.name ?? ""}" khỏi danh mục?`}
        description="Đây là xóa vĩnh viễn, kèm toàn bộ tên gọi khác của nguyên liệu."
        confirmLabel="Xóa"
        cancelLabel="Hủy"
        destructive
        isLoading={isDeleting}
        onConfirm={() => void handleDelete()}
      />
    </>
  )
}
