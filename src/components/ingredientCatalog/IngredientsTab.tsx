import { useCallback, useEffect, useState } from "react"
import { toast } from "sonner"

import { ConfirmationDialog } from "@/components/common/ConfirmationDialog"
import { Badge } from "@/components/ui/badge"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { getRecipeErrorMessage } from "@/lib/apiError"
import { STATUS_TONE_CLASS } from "@/lib/statusStyles"
import { cn } from "@/lib/utils"
import { VEGETARIAN_STATUSES, VEGETARIAN_STATUS_LABEL, VEGETARIAN_STATUS_TONE } from "@/lib/vegetarianStatus"
import { allergenService } from "@/services/allergenService"
import { ingredientService } from "@/services/ingredientService"
import { VegetarianStatus } from "@/types"
import type { Allergen, CatalogStatus, Ingredient, PageParams } from "@/types"
import { catalogNameDialogCopy, type CatalogNameDialogMode } from "@/lib/catalogCopy"
import { CatalogAliasDialog } from "@/components/ingredientCatalog/CatalogAliasDialog"
import { CatalogImportButton } from "@/components/ingredientCatalog/CatalogImportButton"
import { CatalogListShell } from "@/components/ingredientCatalog/CatalogListShell"
import { CatalogNameDialog } from "@/components/ingredientCatalog/CatalogNameDialog"
import { CatalogNameCell, CatalogRowActions, CatalogStatusFilter } from "@/components/ingredientCatalog/CatalogRowParts"
import { IngredientAllergenDialog } from "@/components/ingredientCatalog/IngredientAllergenDialog"
import { useApprovableCatalogList } from "@/hooks/useCatalogList"

// The catalog IS `/api/v1/ingredients` since BE migration V52 (2026-11-22) — the old
// `/api/v1/management/ingredient-catalog/**` (active toggle, "unlinked names" tab) no longer exists.

const NAME_MAX_LENGTH = 150

/**
 * Values of the single tag filter besides an allergen id. Allergens and vegetarian tags share one select because the
 * BE applies only one of these filters per request. `VegetarianStatus` values are used as they are.
 */
const TAG_FILTER_ALL = "all"
const TAG_FILTER_MISSING_ALLERGEN = "missing"

function asVegetarianStatus(value: string): VegetarianStatus | undefined {
  return VEGETARIAN_STATUSES.find((status) => status === value)
}

function tagFilterParams(filter: string) {
  if (filter === TAG_FILTER_ALL) return {}
  if (filter === TAG_FILTER_MISSING_ALLERGEN) return { missingAllergenInfo: true }
  const vegetarianStatus = asVegetarianStatus(filter)
  return vegetarianStatus ? { vegetarianStatus } : { allergenId: filter }
}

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

interface VegetarianSelectProps {
  ingredient: Ingredient
  /** Value being saved, shown right away instead of the stored one. */
  pending?: VegetarianStatus
  onChange: (next: VegetarianStatus) => void
}

/** The ingredient's vegetarian tag, editable in place: staff have hundreds of them to go through. */
function VegetarianSelect({ ingredient, pending, onChange }: VegetarianSelectProps) {
  const value = pending ?? ingredient.vegetarianStatus ?? VegetarianStatus.Unknown
  return (
    <Select value={value} disabled={pending !== undefined} onValueChange={(next) => onChange(next as VegetarianStatus)}>
      <SelectTrigger
        size="sm"
        aria-label={`Nhãn ăn chay của ${ingredient.name}`}
        className={cn("w-32 text-xs font-medium", STATUS_TONE_CLASS[VEGETARIAN_STATUS_TONE[value]])}
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {VEGETARIAN_STATUSES.map((status) => (
          <SelectItem key={status} value={status}>
            {VEGETARIAN_STATUS_LABEL[status]}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

export function IngredientsTab() {
  const [tagFilter, setTagFilter] = useState(TAG_FILTER_ALL)
  const [allergenOptions, setAllergenOptions] = useState<Allergen[]>([])

  useEffect(() => {
    // Only feeds the filter: if it fails, the filter still offers everything but the allergen names.
    allergenService
      .listActive()
      .then(setAllergenOptions)
      .catch(() => {})
  }, [])

  const fetchPage = useCallback(
    (search: string | undefined, params: PageParams & { status?: CatalogStatus }) =>
      ingredientService.list(search, { ...params, ...tagFilterParams(tagFilter) }),
    [tagFilter],
  )
  const list = useApprovableCatalogList(fetchPage, "Không thể tải danh mục nguyên liệu.")
  const [allergenTarget, setAllergenTarget] = useState<Ingredient | null>(null)

  const [pendingVegetarian, setPendingVegetarian] = useState<Record<string, VegetarianStatus>>({})
  /** Set for the reload after tagging in a filtered view, so the rows stay up instead of flashing the skeleton. */
  const [isQuietReload, setIsQuietReload] = useState(false)

  useEffect(() => {
    if (!list.isLoading) setIsQuietReload(false)
  }, [list.isLoading])

  function changeTagFilter(next: string) {
    setTagFilter(next)
    setIsQuietReload(false)
    list.setPage(0)
  }

  function handleAllergensSaved(saved: Ingredient) {
    // A filtered view may no longer include the row, so refetch; otherwise patch it in place.
    if (tagFilter !== TAG_FILTER_ALL) {
      list.reload()
      return
    }
    list.setItems((current) => current.map((item) => (item.id === saved.id ? { ...item, allergens: saved.allergens } : item)))
  }
  const [actionError, setActionError] = useState<string | null>(null)

  async function handleVegetarianChange(ingredient: Ingredient, next: VegetarianStatus) {
    setPendingVegetarian((current) => ({ ...current, [ingredient.id]: next }))
    setActionError(null)
    try {
      const saved = await ingredientService.update(ingredient.id, { name: ingredient.name, vegetarianStatus: next })
      list.setItems((current) =>
        current.map((item) => (item.id === saved.id ? { ...item, vegetarianStatus: saved.vegetarianStatus } : item)),
      )
      // The row no longer matches the filter: refetch so it leaves and the next one moves up.
      if (asVegetarianStatus(tagFilter)) {
        setIsQuietReload(true)
        list.reload()
      }
    } catch (err) {
      setActionError(getRecipeErrorMessage(err, `Không lưu được nhãn ăn chay của "${ingredient.name}". Vui lòng thử lại.`))
    } finally {
      setPendingVegetarian((current) => {
        const rest = { ...current }
        delete rest[ingredient.id]
        return rest
      })
    }
  }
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
      // Approving changes neither tag, and AI-created items start without them.
      const missing = [
        !approved.allergens?.length && "thông tin dị ứng",
        (approved.vegetarianStatus ?? VegetarianStatus.Unknown) === VegetarianStatus.Unknown && "nhãn ăn chay",
      ].filter(Boolean)
      if (missing.length) toast.warning(`“${approved.name}” chưa có ${missing.join(" và ")}. Nhớ bổ sung.`)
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
        <TableHead>Ăn chay</TableHead>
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
        list={isQuietReload ? { ...list, isLoading: false } : list}
        searchPlaceholder="Tìm theo tên nguyên liệu..."
        countLabel={`${list.totalElements} nguyên liệu`}
        addLabel="Thêm nguyên liệu"
        onAdd={() => setDialog({ open: true, mode: "create", ingredient: null })}
        actionError={actionError}
        onDismissError={() => setActionError(null)}
        emptyMessage={
          list.search
            ? `Không có nguyên liệu nào khớp "${list.search}".`
            : tagFilter === TAG_FILTER_MISSING_ALLERGEN
              ? "Mọi nguyên liệu đều đã có thông tin dị ứng."
              : tagFilter === VegetarianStatus.Unknown
                ? "Mọi nguyên liệu đều đã gắn nhãn ăn chay."
                : asVegetarianStatus(tagFilter)
                  ? "Không có nguyên liệu nào mang nhãn này."
                  : tagFilter !== TAG_FILTER_ALL
                    ? "Không có nguyên liệu nào chứa chất này."
                    : list.isPendingView
                  ? "Không có nguyên liệu nào đang chờ duyệt."
                  : "Danh mục đang trống."
        }
        skeletonColumns={["text", "text", "badge", "badge", "text", "actions"]}
        tableHeader={tableHeader}
        filters={
          <>
            <CatalogStatusFilter value={list.status} onChange={list.changeStatus} />
            <Select value={tagFilter} onValueChange={changeTagFilter}>
              <SelectTrigger aria-label="Lọc theo dị ứng hoặc ăn chay" className="w-full sm:w-52 sm:shrink-0">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={TAG_FILTER_ALL}>Dị ứng, ăn chay: tất cả</SelectItem>
                <SelectSeparator />
                <SelectGroup>
                  <SelectLabel>Ăn chay</SelectLabel>
                  {VEGETARIAN_STATUSES.map((status) => (
                    <SelectItem key={status} value={status}>
                      {status === VegetarianStatus.Unknown ? "Chưa gắn nhãn ăn chay" : VEGETARIAN_STATUS_LABEL[status]}
                    </SelectItem>
                  ))}
                </SelectGroup>
                <SelectSeparator />
                <SelectGroup>
                  <SelectLabel>Dị ứng</SelectLabel>
                  <SelectItem value={TAG_FILTER_MISSING_ALLERGEN}>Chưa có thông tin dị ứng</SelectItem>
                  {allergenOptions.map((allergen) => (
                    <SelectItem key={allergen.id} value={allergen.id}>
                      Chứa {allergen.name}
                    </SelectItem>
                  ))}
                </SelectGroup>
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
                <TableCell>
                  <VegetarianSelect
                    ingredient={item}
                    pending={pendingVegetarian[item.id]}
                    onChange={(next) => void handleVegetarianChange(item, next)}
                  />
                </TableCell>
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
