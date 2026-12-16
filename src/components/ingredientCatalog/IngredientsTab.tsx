import { useCallback, useEffect, useState } from "react"
import { toast } from "sonner"

import { ConfirmationDialog } from "@/components/common/ConfirmationDialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import {
  Select,
  SelectContent,
  SelectItem,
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
import { IngredientTagsDialog } from "@/components/ingredientCatalog/IngredientTagsDialog"
import { useApprovableCatalogList } from "@/hooks/useCatalogList"
import { useUrlState } from "@/hooks/useUrlState"

// The catalog IS `/api/v1/ingredients` since BE migration V52 (2026-11-22) — the old
// `/api/v1/management/ingredient-catalog/**` (active toggle, "unlinked names" tab) no longer exists.

const NAME_MAX_LENGTH = 150

/**
 * Values of the tag filter besides an allergen id; `VegetarianStatus` values are used as they are. The allergen and
 * vegetarian selects share this one value because the BE applies only one of these filters per request: picking in
 * one select resets the other.
 */
const TAG_FILTER_ALL = "all"
const TAG_FILTER_MISSING_ALLERGEN = "missing"
const VEGETARIAN_FILTER_VALUES = [TAG_FILTER_ALL, ...VEGETARIAN_STATUSES]

function asVegetarianStatus(value: string): VegetarianStatus | undefined {
  return VEGETARIAN_STATUSES.find((status) => status === value)
}

function tagFilterParams(filter: string) {
  if (filter === TAG_FILTER_ALL) return {}
  if (filter === TAG_FILTER_MISSING_ALLERGEN) return { missingAllergenInfo: true }
  const vegetarianStatus = asVegetarianStatus(filter)
  return vegetarianStatus ? { vegetarianStatus } : { allergenId: filter }
}

/** More than this collapses into "+N", so every row stays one line high. */
const MAX_VISIBLE_ALLERGENS = 2

function AllergenBadge({ allergen }: { allergen: Allergen }) {
  const note = allergen.active ? allergen.description : "Ngừng sử dụng"
  return (
    <Badge
      className={cn("max-w-36", allergen.active ? STATUS_TONE_CLASS.warning : STATUS_TONE_CLASS.neutral)}
      title={note ? `${allergen.name}: ${note}` : allergen.name}
    >
      <span className="truncate">{allergen.name}</span>
    </Badge>
  )
}

interface AllergenBadgesProps {
  ingredient: Ingredient
  /** The allergen being filtered on: listed first so it is never hidden behind "+N". */
  highlightId: string
}

/** Tagged allergens as badges; inactive ones muted. "Chưa có" when none, which may also mean "contains none". */
function AllergenBadges({ ingredient, highlightId }: AllergenBadgesProps) {
  const allergens = ingredient.allergens ?? []
  if (!allergens.length) return <span className="text-sm italic text-muted-foreground/70">Chưa có</span>
  const ordered = [...allergens.filter((a) => a.id === highlightId), ...allergens.filter((a) => a.id !== highlightId)]
  const hiddenCount = ordered.length - MAX_VISIBLE_ALLERGENS
  return (
    <div className="flex items-center gap-1">
      {ordered.slice(0, MAX_VISIBLE_ALLERGENS).map((allergen) => (
        <AllergenBadge key={allergen.id} allergen={allergen} />
      ))}
      {hiddenCount > 0 && (
        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              size="sm"
              className="h-6 rounded-full px-2 text-xs"
              aria-label={`Xem tất cả ${ordered.length} chất gây dị ứng của ${ingredient.name}`}
            >
              +{hiddenCount}
            </Button>
          </PopoverTrigger>
          <PopoverContent align="start" className="flex flex-col gap-2 p-3">
            <p className="text-sm font-medium">{ordered.length} chất gây dị ứng</p>
            <div className="flex flex-wrap gap-1">
              {ordered.map((allergen) => (
                <AllergenBadge key={allergen.id} allergen={allergen} />
              ))}
            </div>
          </PopoverContent>
        </Popover>
      )}
    </div>
  )
}

function VegetarianBadge({ status = VegetarianStatus.Unknown }: { status?: VegetarianStatus }) {
  return <Badge className={STATUS_TONE_CLASS[VEGETARIAN_STATUS_TONE[status]]}>{VEGETARIAN_STATUS_LABEL[status]}</Badge>
}

/**
 * Filter trigger showing the field name (muted) next to the current value, so the options need not repeat the name.
 * `shortValue` replaces the selected option's text when that is too long for the trigger.
 */
function FilterSelectTrigger({ label, shortValue }: { label: string; shortValue?: string }) {
  return (
    <SelectTrigger aria-label={`Lọc theo ${label.toLowerCase()}`} className="w-full px-2.5 sm:w-46 sm:shrink-0">
      <span className="flex min-w-0 items-center gap-1.5">
        <span className="shrink-0 text-muted-foreground">{label}</span>
        <span className="truncate font-medium">
          <SelectValue>{shortValue}</SelectValue>
        </span>
      </span>
    </SelectTrigger>
  )
}

export function IngredientsTab() {
  // In the URL as `?allergen=<id>|missing` or `?vegetarian=<status>`; `allergen` wins if a hand-made link has both.
  const [allergenParam, setAllergenParam] = useUrlState<string>("allergen", TAG_FILTER_ALL)
  const [vegetarianParam, setVegetarianParam] = useUrlState<string>("vegetarian", TAG_FILTER_ALL, VEGETARIAN_FILTER_VALUES)
  const tagFilter = allergenParam !== TAG_FILTER_ALL ? allergenParam : vegetarianParam
  const vegetarianFilter = asVegetarianStatus(tagFilter)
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
  const [tagsTarget, setTagsTarget] = useState<Ingredient | null>(null)
  /** Set for the reload after tagging in a filtered view, so the rows stay up instead of flashing the skeleton. */
  const [isQuietReload, setIsQuietReload] = useState(false)

  useEffect(() => {
    if (!list.isLoading) setIsQuietReload(false)
  }, [list.isLoading])

  /** An allergen restored from the URL before the options load, or deactivated since: keeps the select from going blank. */
  const isUnlistedAllergen =
    tagFilter !== TAG_FILTER_ALL &&
    tagFilter !== TAG_FILTER_MISSING_ALLERGEN &&
    !vegetarianFilter &&
    !allergenOptions.some((allergen) => allergen.id === tagFilter)

  function changeTagFilter(next: string) {
    const isVegetarian = asVegetarianStatus(next) !== undefined
    setAllergenParam(isVegetarian ? TAG_FILTER_ALL : next)
    setVegetarianParam(isVegetarian ? next : TAG_FILTER_ALL)
    setIsQuietReload(false)
    list.setPage(0)
  }

  function handleTagsSaved(saved: Ingredient) {
    list.setItems((current) =>
      current.map((item) =>
        item.id === saved.id ? { ...item, allergens: saved.allergens, vegetarianStatus: saved.vegetarianStatus } : item,
      ),
    )
    // The row may no longer match the filter: refetch so it leaves and the next one moves up.
    if (tagFilter !== TAG_FILTER_ALL) {
      setIsQuietReload(true)
      list.reload()
    }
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
            <Select value={vegetarianFilter ? TAG_FILTER_ALL : tagFilter} onValueChange={changeTagFilter}>
              <FilterSelectTrigger label="Dị ứng" />
              <SelectContent>
                <SelectItem value={TAG_FILTER_ALL}>Tất cả</SelectItem>
                <SelectItem value={TAG_FILTER_MISSING_ALLERGEN}>Chưa có</SelectItem>
                {(allergenOptions.length > 0 || isUnlistedAllergen) && <SelectSeparator />}
                {isUnlistedAllergen && <SelectItem value={tagFilter}>Chất đã chọn</SelectItem>}
                {allergenOptions.map((allergen) => (
                  <SelectItem key={allergen.id} value={allergen.id}>
                    {allergen.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={vegetarianFilter ?? TAG_FILTER_ALL} onValueChange={changeTagFilter}>
              <FilterSelectTrigger
                label="Ăn chay"
                shortValue={vegetarianFilter === VegetarianStatus.Unknown ? VEGETARIAN_STATUS_LABEL.UNKNOWN : undefined}
              />
              <SelectContent>
                <SelectItem value={TAG_FILTER_ALL}>Tất cả</SelectItem>
                {VEGETARIAN_STATUSES.map((status) => (
                  <SelectItem key={status} value={status}>
                    {status === VegetarianStatus.Unknown ? "Chưa gắn nhãn" : VEGETARIAN_STATUS_LABEL[status]}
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
                <TableCell><AllergenBadges ingredient={item} highlightId={tagFilter} /></TableCell>
                <TableCell><VegetarianBadge status={item.vegetarianStatus} /></TableCell>
                <TableCell className="text-right tabular-nums text-muted-foreground">{item.usageCount ?? 0}</TableCell>
                <TableCell className="pr-4">
                  <CatalogRowActions
                    item={item}
                    onApprove={() => setDialog({ open: true, mode: "approve", ingredient: item })}
                    onEditTags={() => setTagsTarget(item)}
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

      <IngredientTagsDialog ingredient={tagsTarget} onClose={() => setTagsTarget(null)} onSaved={handleTagsSaved} />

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
