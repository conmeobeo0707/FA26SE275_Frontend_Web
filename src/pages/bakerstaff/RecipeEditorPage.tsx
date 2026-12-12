import { useEffect, useMemo, useRef, useState, type ChangeEvent } from "react"
import { AlertTriangle, ArrowLeft, ArrowDown, ArrowUp, Camera, Check, Loader2, Plus, Video, X } from "lucide-react"
import { useNavigate, useParams } from "react-router-dom"
import { toast } from "sonner"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { RecipeCoverImage } from "@/components/common/RecipeCoverImage"
import { SortableHandle, SortableItem, SortableList } from "@/components/common/SortableList"
import { useBreadcrumbLabel } from "@/stores/breadcrumbStore"
import { ROUTES } from "@/config/routes"
import { getApiErrorStatus, getDuplicateNameErrorMessage, getRecipeErrorMessage } from "@/lib/apiError"
import { hasDuplicateMedia, rowRef } from "@/lib/recipeRequest"
import { cn } from "@/lib/utils"
import { ingredientService } from "@/services/ingredientService"
import { IMAGE_ACCEPT, mediaService, validateImageFile } from "@/services/mediaService"
import { recipeApiService } from "@/services/recipeApiService"
import { recipeCategoryService } from "@/services/recipeCategoryService"
import { toolService } from "@/services/toolService"
import { unitService } from "@/services/unitService"
import { fetchAllPages } from "@/services/pageParams"
import {
  ApiRecipeDifficulty,
  ApiRecipeStatus,
  ApiRecipeStepType,
  CatalogStatus,
  type ApiRecipe,
  type IngredientEmbeddedRequest,
  type MeasurementUnit,
  type RecipeCategory,
  type RecipeRequest,
  type ToolEmbeddedRequest,
} from "@/types"

// ─── INTERFACES ───
// [Luồng B] This editor only ever saves through the full `POST`/`PUT /api/v1/recipes`, so every
// ingredient/tool row (recipe-level AND step-level) carries the CATALOG id (`ingredientId`/`toolId`),
// never the recipe-row id (`ApiRecipe.ingredients[].id`) used by the standalone step endpoints (Luồng A).
// `title`/`videoUrl` on a step have no home on the backend's RecipeStepEmbeddedRequest DTO — they
// stay as local-only editor state.
// `note` is a free-text per-line annotation sent through to the backend alongside quantity.
// `ref` is an editor-local key per recipe-level row (never sent); step rows carry the SAME `ref` to say which
// recipe row they use, so step links survive re-picking a row from the catalog. The request itself links by
// `ingredientId`/`toolId`. `ingredientId`/`toolId` = null only for a row not picked yet. `unpublished` marks a
// row loaded with an `AI_GENERATED` catalog item — the BE rejects those on save (400 `NOT_PUBLISHED`), so the
// user must re-pick a published item. `unitId`/`unitName` come from `/api/v1/units` (recipe-level rows only;
// step rows copy them from their recipe row for display).
interface IngredientRow {
  localId: string
  ref: string
  ingredientId: string | null
  name: string
  unitId: string | null
  unitName: string
  quantity: number
  note: string
  unpublished?: boolean
}
interface ToolRow { localId: string; ref: string; toolId: string | null; name: string; quantity: number; note: string; unpublished?: boolean }
type StepType = "preparation" | "cooking"
interface RecipeStep {
  id: string
  stepNumber: number
  title: string
  description: string
  durationMinutes: number
  notes: string
  stepType: StepType
  image: string | null
  imageId: string | null
  /** step images beyond the first — no UI for them, but the full-replace PUT must not drop them */
  extraImageIds: string[]
  ingredients: IngredientRow[]
  tools: ToolRow[]
}
type RecipeDifficulty = "easy" | "medium" | "hard"
interface RecipeFormData {
  title: string
  description: string
  coverImage: string
  coverImageId: string | null
  /** recipe images beyond the cover — kept so a save doesn't delete them */
  extraImageIds: string[]
  /** The recipe's AI-generated video, if any — carried through untouched; this editor has no UI
   * to attach/replace a video (see AIVideoGenerationPage.tsx), but must not silently drop it on save. */
  videoId: string | null
  videoUrl: string
  categoryId: string
  difficulty: RecipeDifficulty
  prepTime: number
  cookTime: number
  servings: number
  ingredients: IngredientRow[]
  tools: ToolRow[]
  steps: RecipeStep[]
  /** status the recipe had when loaded (null for a new one) — shown as a badge, picks the publish button label */
  originalStatus: ApiRecipeStatus | null
}

const generateId = () => Math.random().toString(36).substring(2, 11)

/** BE `MediaController.uploadVideo` limits: MP4/MOV/WebM, ≤ 100 MB. */
const VIDEO_TYPES = ["video/mp4", "video/quicktime", "video/webm"]
const VIDEO_MAX_BYTES = 100 * 1024 * 1024

/** Covers an upload target while its file is in flight, so the user knows the click worked. */
function UploadOverlay({ percent, label }: { percent: number | null; label: string }) {
  if (percent === null) return null
  return (
    <div role="status" aria-live="polite" className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-background/80 px-4 text-sm font-medium backdrop-blur-[1px]">
      <Loader2 className="size-5 animate-spin text-primary" aria-hidden="true" />
      <span>{label} {percent > 0 && percent < 100 ? `${percent}%` : "..."}</span>
      <div className="h-1.5 w-2/3 max-w-48 overflow-hidden rounded-full bg-muted">
        <div className="h-full bg-primary transition-[width]" style={{ width: `${percent}%` }} />
      </div>
    </div>
  )
}

const DIFFICULTY_OPTIONS: { value: RecipeDifficulty; label: string; tone: string }[] = [
  { value: "easy", label: "Dễ", tone: "text-success border-success/30 has-[[data-state=checked]]:bg-success/15 has-[[data-state=checked]]:border-success" },
  { value: "medium", label: "Trung bình", tone: "text-warning border-warning/30 has-[[data-state=checked]]:bg-warning/15 has-[[data-state=checked]]:border-warning" },
  { value: "hard", label: "Khó", tone: "text-destructive border-destructive/30 has-[[data-state=checked]]:bg-destructive/15 has-[[data-state=checked]]:border-destructive" },
]

const STEP_TYPE_OPTIONS: { value: StepType; label: string }[] = [
  { value: "preparation", label: "Sơ chế" },
  { value: "cooking", label: "Nấu" },
]
const STEP_TYPE_TO_API: Record<StepType, ApiRecipeStepType> = {
  preparation: ApiRecipeStepType.Preparation,
  cooking: ApiRecipeStepType.Cooking,
}
const STEP_TYPE_FROM_API: Record<ApiRecipeStepType, StepType> = {
  PREPARATION: "preparation",
  COOKING: "cooking",
}

const DIFFICULTY_TO_API: Record<RecipeDifficulty, ApiRecipeDifficulty> = {
  easy: ApiRecipeDifficulty.Easy,
  medium: ApiRecipeDifficulty.Medium,
  hard: ApiRecipeDifficulty.Hard,
}
const DIFFICULTY_FROM_API: Record<ApiRecipeDifficulty, RecipeDifficulty> = {
  EASY: "easy",
  MEDIUM: "medium",
  HARD: "hard",
}

// The unit belongs to this recipe's line only (sent as `IngredientEmbeddedRequest.unitId`), picked from the
// PUBLISHED units of `/api/v1/units`; it is optional, so the select also offers "no unit".
const NO_UNIT = "__none__"

const TITLE_MAX_LENGTH = 255 // BE `recipes.title` is a default varchar(255) column

function SectionTitle({ title, count, description }: { title: string; count?: number; description?: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <h2 className="flex items-center gap-2 font-semibold">
        {title}
        {count !== undefined && count > 0 && <Badge variant="secondary" className="tabular-nums">{count}</Badge>}
      </h2>
      {description && <p className="text-xs font-normal text-muted-foreground">{description}</p>}
    </div>
  )
}

function UnpublishedHint({ name }: { name: string }) {
  return (
    <p className="ml-8 flex items-center gap-1 text-xs text-warning">
      <AlertTriangle className="size-3" /> "{name}" do AI tạo, chưa được duyệt trong danh mục — tìm và chọn lại một mục đã duyệt để có thể lưu công thức.
    </p>
  )
}

interface CatalogOption {
  id: string
  name: string
  /** extra info shown next to the name (e.g. an ingredient's unit) */
  hint?: string
}

interface CatalogPickerProps {
  /** current free-text query / selected name shown in the input */
  value: string
  placeholder: string
  /** debounced catalog search */
  onSearch: (query: string) => Promise<CatalogOption[]>
  onSelect: (option: CatalogOption) => void
  onCreate: (name: string) => Promise<CatalogOption>
  createLabel: (name: string) => string
}

/**
 * Search-and-pick-or-create field over a flat catalog (ingredient/tool), since both `/api/v1/ingredients`
 * and `/api/v1/tools` now only expose catalog entries — recipes reference them by id, not free text.
 *
 * A plain absolutely-positioned dropdown (not a Radix Popover) — many of these are mounted at once
 * (one per ingredient/tool row), and a Popover's `asChild` ref/event merging onto a controlled,
 * always-present `Input` proved unreliable here; a self-contained dropdown with a manual
 * click-outside listener is simpler and doesn't depend on that merge working.
 */
function CatalogPicker({ value, placeholder, onSearch, onSelect, onCreate, createLabel }: CatalogPickerProps) {
  const [query, setQuery] = useState(value)
  const [open, setOpen] = useState(false)
  const [options, setOptions] = useState<CatalogOption[]>([])
  const [isSearching, setIsSearching] = useState(false)
  const [isCreating, setIsCreating] = useState(false)
  const [createError, setCreateError] = useState<string | null>(null)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => setQuery(value), [value])

  useEffect(() => {
    if (!open) return
    function handleOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener("mousedown", handleOutside)
    return () => document.removeEventListener("mousedown", handleOutside)
  }, [open])

  function handleChange(next: string) {
    setQuery(next)
    setOpen(true)
    setCreateError(null)
    if (debounceRef.current) clearTimeout(debounceRef.current)
    if (!next.trim()) {
      setOptions([])
      return
    }
    debounceRef.current = setTimeout(async () => {
      setIsSearching(true)
      try {
        setOptions(await onSearch(next.trim()))
      } finally {
        setIsSearching(false)
      }
    }, 300)
  }

  function handleSelect(option: CatalogOption) {
    setQuery(option.name)
    setOpen(false)
    onSelect(option)
  }

  async function handleCreate() {
    const name = query.trim()
    if (!name) return
    setIsCreating(true)
    setCreateError(null)
    try {
      const created = await onCreate(name)
      handleSelect(created)
    } catch (err) {
      setCreateError(getDuplicateNameErrorMessage(err) ?? "Không thể tạo mới (có thể đã tồn tại).")
    } finally {
      setIsCreating(false)
    }
  }

  const exactMatch = options.some((option) => option.name.toLowerCase() === query.trim().toLowerCase())

  return (
    <div ref={containerRef} className="relative">
      <Input
        aria-label={placeholder}
        placeholder={placeholder}
        value={query}
        onChange={(e) => handleChange(e.target.value)}
      />
      {createError && <p className="mt-1 text-xs text-destructive">{createError}</p>}
      {open && query.trim() && (
        <div
          className={cn(
            "absolute top-full left-0 z-50 mt-1 w-64 max-w-[80vw] rounded-md border bg-popover p-1 text-popover-foreground shadow-md",
          )}
        >
          {isSearching && (
            <div className="flex items-center gap-2 p-2 text-sm text-muted-foreground">
              <Loader2 className="size-3 animate-spin" /> Đang tìm...
            </div>
          )}
          {!isSearching && options.length === 0 && (
            <p className="p-2 text-sm text-muted-foreground">Không tìm thấy.</p>
          )}
          {!isSearching &&
            options.map((option) => (
              <button
                key={option.id}
                type="button"
                className="flex w-full items-center justify-between rounded-sm px-2 py-1.5 text-left text-sm hover:bg-accent"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => handleSelect(option)}
              >
                <span>{option.name}</span>
                <span className="flex items-center gap-1 text-xs text-muted-foreground">
                  {option.hint}
                  {option.name.toLowerCase() === query.trim().toLowerCase() && <Check className="size-3" />}
                </span>
              </button>
            ))}
          {query.trim() && !exactMatch && (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="w-full justify-start"
              disabled={isCreating}
              onMouseDown={(e) => e.preventDefault()}
              onClick={handleCreate}
            >
              {isCreating ? <Loader2 className="size-3 animate-spin" /> : null}
              {createLabel(query.trim())}
            </Button>
          )}
        </div>
      )}
    </div>
  )
}

function IngredientRowsEditor({
  rows,
  units,
  steps,
  onAdd,
  onUpdate,
  onRemove,
  onReorder,
}: {
  rows: IngredientRow[]
  /** PUBLISHED units from `/api/v1/units` */
  units: MeasurementUnit[]
  /** when non-empty, each row's quantity is the sum of its step quantities (read-only, see
   * `withIngredientTotalsFromSteps`); with no steps it is typed by hand */
  steps?: RecipeStep[]
  onAdd: () => void
  onUpdate: (localId: string, changes: Partial<IngredientRow>) => void
  onRemove: (localId: string) => void
  onReorder: (next: IngredientRow[]) => void
}) {
  const stepList = steps ?? []
  const hasSteps = stepList.length > 0
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <p className="text-xs text-muted-foreground">
          Chọn từ danh mục nguyên liệu chung — đơn vị chỉ áp dụng cho công thức này.
          {hasSteps && " Số lượng tự tính bằng tổng số lượng ở các bước."}
        </p>
        <Button type="button" variant="outline" size="sm" onClick={onAdd}>Thêm nguyên liệu</Button>
      </div>
      <SortableList items={rows} getId={(row) => row.localId} onReorder={onReorder}>
      {rows.map((ingredient) => {
        const total = hasSteps ? ingredientUsageAcrossSteps(ingredient.ref, stepList) : null
        return (
          <SortableItem key={ingredient.localId} id={ingredient.localId} className="flex flex-col gap-1">
            {(handleProps) => (
            <>
            <div className="flex items-center gap-2">
              <SortableHandle handleProps={handleProps} label="Kéo để sắp xếp nguyên liệu" className="size-6" />
              <div className="flex-1">
                <CatalogPicker
                  value={ingredient.name}
                  placeholder="Tìm nguyên liệu..."
                  onSearch={async (q): Promise<CatalogOption[]> => {
                    const page = await ingredientService.list(q, { size: 8 })
                    return page.content.map((item) => ({ id: item.id, name: item.name }))
                  }}
                  // The list only returns PUBLISHED items, so re-picking clears the "not approved" flag.
                  onSelect={(option) => onUpdate(ingredient.localId, { ingredientId: option.id, name: option.name, unpublished: false })}
                  onCreate={async (name) => {
                    const created = await ingredientService.create({ name })
                    toast.warning(`“${created.name}” chưa có thông tin dị ứng. Gắn chất ở Danh mục nguyên liệu nếu có.`)
                    return { id: created.id, name: created.name }
                  }}
                  createLabel={(name) => `+ Tạo nguyên liệu mới "${name}"`}
                />
              </div>
              <Input
                aria-label="Số lượng nguyên liệu"
                type="number"
                min={0}
                className="w-20"
                disabled={hasSteps}
                title={hasSteps ? "Tự tính từ các bước" : undefined}
                value={total !== null ? roundQuantity(total) : ingredient.quantity}
                onChange={(e) => onUpdate(ingredient.localId, { quantity: Number(e.target.value) || 0 })}
              />
              <Select
                value={ingredient.unitId ?? NO_UNIT}
                onValueChange={(v) =>
                  onUpdate(
                    ingredient.localId,
                    v === NO_UNIT
                      ? { unitId: null, unitName: "" }
                      : { unitId: v, unitName: units.find((unit) => unit.id === v)?.name ?? "" },
                  )
                }
              >
                <SelectTrigger aria-label="Đơn vị nguyên liệu" className="w-28"><SelectValue placeholder="Đơn vị" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={NO_UNIT}>Không có đơn vị</SelectItem>
                  {units.map((unit) => (
                    <SelectItem key={unit.id} value={unit.id}>{unit.name}</SelectItem>
                  ))}
                  {/* A loaded unit that isn't in the published list (e.g. not approved yet) still shows its name. */}
                  {ingredient.unitId && !units.some((unit) => unit.id === ingredient.unitId) && (
                    <SelectItem value={ingredient.unitId}>{ingredient.unitName || "(đơn vị cũ)"}</SelectItem>
                  )}
                </SelectContent>
              </Select>
              <Button type="button" variant="ghost" size="icon-sm" aria-label="Xóa nguyên liệu" title="Xóa nguyên liệu" onClick={() => onRemove(ingredient.localId)}>
                <X className="size-4" />
              </Button>
            </div>
            <Input
              aria-label="Ghi chú nguyên liệu"
              className="ml-8 w-[calc(100%-2rem)]"
              placeholder="Ghi chú (không bắt buộc)"
              value={ingredient.note}
              onChange={(e) => onUpdate(ingredient.localId, { note: e.target.value })}
            />
            {ingredient.unpublished && <UnpublishedHint name={ingredient.name} />}
            {total === 0 && ingredient.name && (
              <p className="ml-8 text-xs text-destructive">Chưa dùng ở bước nào — chọn nguyên liệu này ở ít nhất một bước bên dưới hoặc xoá dòng.</p>
            )}
            </>
            )}
          </SortableItem>
        )
      })}
      </SortableList>
    </div>
  )
}

function ToolRowsEditor({
  rows,
  steps,
  onAdd,
  onUpdate,
  onRemove,
  onReorder,
}: {
  rows: ToolRow[]
  /** when non-empty, flags a row if any step uses more of it than the recipe-level quantity */
  steps?: RecipeStep[]
  onAdd: () => void
  onUpdate: (localId: string, changes: Partial<ToolRow>) => void
  onRemove: (localId: string) => void
  onReorder: (next: ToolRow[]) => void
}) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex justify-end">
        <Button type="button" variant="outline" size="sm" onClick={onAdd}>Thêm dụng cụ</Button>
      </div>
      <SortableList items={rows} getId={(row) => row.localId} onReorder={onReorder}>
      {rows.map((tool) => {
        const overusedStep =
          steps && tool.name ? steps.find((step) => (step.tools.find((row) => row.ref === tool.ref)?.quantity ?? 0) > tool.quantity) : undefined
        return (
          <SortableItem key={tool.localId} id={tool.localId} className="flex flex-col gap-1">
            {(handleProps) => (
            <>
            <div className="flex items-center gap-2">
              <SortableHandle handleProps={handleProps} label="Kéo để sắp xếp dụng cụ" className="size-6" />
              <div className="flex-1">
                <CatalogPicker
                  value={tool.name}
                  placeholder="Tìm dụng cụ..."
                  onSearch={async (q): Promise<CatalogOption[]> => {
                    const page = await toolService.list(q, { size: 8 })
                    return page.content.map((item) => ({ id: item.id, name: item.name }))
                  }}
                  onSelect={(option) => onUpdate(tool.localId, { toolId: option.id, name: option.name, unpublished: false })}
                  onCreate={async (name) => {
                    const created = await toolService.create({ name })
                    return { id: created.id, name: created.name }
                  }}
                  createLabel={(name) => `+ Tạo dụng cụ mới "${name}"`}
                />
              </div>
              <Input
                aria-label="Số lượng dụng cụ"
                type="number"
                min={0}
                className="w-20"
                value={tool.quantity}
                onChange={(e) => onUpdate(tool.localId, { quantity: Number(e.target.value) || 0 })}
              />
              <Button type="button" variant="ghost" size="icon-sm" aria-label="Xóa dụng cụ" title="Xóa dụng cụ" onClick={() => onRemove(tool.localId)}>
                <X className="size-4" />
              </Button>
            </div>
            <Input
              aria-label="Ghi chú dụng cụ"
              className="ml-8 w-[calc(100%-2rem)]"
              placeholder="Ghi chú (không bắt buộc)"
              value={tool.note}
              onChange={(e) => onUpdate(tool.localId, { note: e.target.value })}
            />
            {tool.unpublished && <UnpublishedHint name={tool.name} />}
            {overusedStep && (
              <p className="ml-8 text-xs text-destructive">
                Bước {overusedStep.stepNumber} đang dùng nhiều hơn số lượng {tool.quantity} này — giảm số lượng ở bước đó hoặc tăng số lượng ở đây.
              </p>
            )}
            </>
            )}
          </SortableItem>
        )
      })}
      </SortableList>
    </div>
  )
}

// Step-level ingredients/tools are a subset of what's already on the recipe — pick by checkbox
// from that list instead of searching the catalog again.
function StepIngredientChecklist({
  options,
  selected,
  onToggle,
  onQuantityChange,
  onNoteChange,
}: {
  options: IngredientRow[]
  selected: IngredientRow[]
  onToggle: (option: IngredientRow, checked: boolean) => void
  onQuantityChange: (localId: string, quantity: number) => void
  onNoteChange: (localId: string, note: string) => void
}) {
  const available = options.filter((option) => option.name)
  if (available.length === 0) {
    return <p className="text-xs text-muted-foreground">Thêm nguyên liệu ở mục "Nguyên liệu (cả công thức)" phía trên trước.</p>
  }
  return (
    <div className="flex flex-col gap-1.5">
      {available.map((option) => {
        const match = selected.find((row) => row.ref === option.ref)
        return (
          <div key={option.localId} className="flex items-center gap-2">
            <Checkbox aria-label={`Dùng ${option.name} ở bước này`} checked={!!match} onCheckedChange={(checked) => onToggle(option, checked === true)} />
            <span className="flex-1 text-sm">{option.name}</span>
            {match && (
              <>
                <Input aria-label={`Số lượng ${option.name}`}
                  type="number"
                  min={0}
                  className="h-7 w-16"
                  value={match.quantity}
                  onChange={(e) => onQuantityChange(match.localId, Number(e.target.value) || 0)}
                />
                <span className="w-10 text-xs text-muted-foreground">{option.unitName}</span>
                <Input aria-label={`Ghi chú ${option.name}`}
                  className="h-7 w-32"
                  placeholder="Ghi chú"
                  value={match.note}
                  onChange={(e) => onNoteChange(match.localId, e.target.value)}
                />
              </>
            )}
          </div>
        )
      })}
    </div>
  )
}

function StepToolChecklist({
  options,
  selected,
  onToggle,
  onQuantityChange,
  onNoteChange,
}: {
  options: ToolRow[]
  selected: ToolRow[]
  onToggle: (option: ToolRow, checked: boolean) => void
  onQuantityChange: (localId: string, quantity: number) => void
  onNoteChange: (localId: string, note: string) => void
}) {
  const available = options.filter((option) => option.name)
  if (available.length === 0) {
    return <p className="text-xs text-muted-foreground">Thêm dụng cụ ở mục "Dụng cụ (cả công thức)" phía trên trước.</p>
  }
  return (
    <div className="flex flex-col gap-1.5">
      {available.map((option) => {
        const match = selected.find((row) => row.ref === option.ref)
        return (
          <div key={option.localId} className="flex items-center gap-2">
            <Checkbox aria-label={`Dùng ${option.name} ở bước này`} checked={!!match} onCheckedChange={(checked) => onToggle(option, checked === true)} />
            <span className="flex-1 text-sm">{option.name}</span>
            {match && (
              <>
                <Input aria-label={`Số lượng ${option.name}`}
                  type="number"
                  min={0}
                  className="h-7 w-16"
                  value={match.quantity}
                  onChange={(e) => onQuantityChange(match.localId, Number(e.target.value) || 0)}
                />
                <Input aria-label={`Ghi chú ${option.name}`}
                  className="h-7 w-32"
                  placeholder="Ghi chú"
                  value={match.note}
                  onChange={(e) => onNoteChange(match.localId, e.target.value)}
                />
              </>
            )}
          </div>
        )
      })}
    </div>
  )
}

const INITIAL_FORM: RecipeFormData = {
  title: "", description: "", coverImage: "", coverImageId: null, extraImageIds: [], videoId: null, videoUrl: "", categoryId: "", difficulty: "easy",
  prepTime: 30, cookTime: 60, servings: 4, ingredients: [], tools: [], steps: [], originalStatus: null,
}

function mapApiRecipeToForm(recipe: ApiRecipe): RecipeFormData {
  return {
    title: recipe.title,
    description: recipe.description ?? "",
    coverImage: recipe.imageUrls?.[0] ?? "",
    coverImageId: recipe.imageIds?.[0] ?? null,
    extraImageIds: recipe.imageIds?.slice(1) ?? [],
    videoId: recipe.videoId ?? null,
    videoUrl: recipe.videoUrl ?? "",
    categoryId: recipe.categoryId ?? "",
    difficulty: recipe.difficulty ? DIFFICULTY_FROM_API[recipe.difficulty] : "easy",
    prepTime: recipe.prepTimeMinutes ?? 0,
    cookTime: recipe.cookTimeMinutes ?? 0,
    servings: recipe.servings ?? 1,
    // `ApiRecipe.ingredients[]` is `RecipeIngredientItem`: `id` is the recipe-row id (Luồng A only) —
    // the editor needs the catalog `ingredientId` (Luồng B), and the display name is `ingredientName`.
    ingredients: recipe.ingredients.map((ingredient) => ({
      localId: generateId(),
      ref: rowRef("i", ingredient.id),
      ingredientId: ingredient.ingredientId ?? null,
      name: ingredient.ingredientName ?? "",
      unitId: ingredient.unitId ?? null,
      unitName: ingredient.unitName ?? "",
      quantity: ingredient.quantity ?? 0,
      note: ingredient.note ?? "",
      unpublished: ingredient.ingredientStatus === CatalogStatus.AiGenerated,
    })),
    tools: recipe.tools.map((tool) => ({
      localId: generateId(),
      ref: rowRef("t", tool.id),
      toolId: tool.toolId ?? null,
      name: tool.toolName ?? "",
      quantity: tool.quantity ?? 1,
      note: tool.note ?? "",
      unpublished: tool.toolStatus === CatalogStatus.AiGenerated,
    })),
    steps: recipe.steps
      .slice()
      .sort((a, b) => a.stepNumber - b.stepNumber)
      .map((step) => ({
        id: step.id,
        stepNumber: step.stepNumber,
        title: "",
        description: step.instruction,
        durationMinutes: step.durationMinutes ?? 0,
        notes: step.notes ?? "",
        stepType: step.recipeStepType ? STEP_TYPE_FROM_API[step.recipeStepType] : "preparation",
        image: step.imageUrls?.[0] ?? null,
        imageId: step.imageIds?.[0] ?? null,
        extraImageIds: step.imageIds?.slice(1) ?? [],
        // Step rows: `link.id` is the step-link id and `link.recipeIngredientId`/`recipeToolId` the
        // recipe-row id — neither is used here; Luồng B re-sends the catalog `ingredientId`/`toolId`.
        ingredients: step.ingredients.map((link) => ({
          localId: generateId(),
          ref: rowRef("i", link.recipeIngredientId),
          ingredientId: link.ingredientId ?? null,
          name: link.ingredientName ?? "",
          unitId: link.unitId ?? null,
          unitName: link.unitName ?? "",
          quantity: link.quantity,
          note: link.note ?? "",
        })),
        tools: step.tools.map((link) => ({
          localId: generateId(),
          ref: rowRef("t", link.recipeToolId),
          toolId: link.toolId ?? null,
          name: link.toolName ?? "",
          quantity: link.quantity,
          note: link.note ?? "",
        })),
      })),
    originalStatus: recipe.recipeStatus ?? null,
  }
}

/**
 * [Luồng B] recipe-level rows, by catalog id. `unitId` is optional (omitted = no unit). Rows without a
 * catalog id never get here — `findFormError` blocks
 * the save until they are picked from the catalog or removed.
 */
function toRecipeIngredients(rows: IngredientRow[]): IngredientEmbeddedRequest[] {
  return rows.flatMap((row) =>
    row.ingredientId
      ? [{ ingredientId: row.ingredientId, quantity: row.quantity, unitId: row.unitId ?? undefined, note: row.note || undefined }]
      : [],
  )
}
function toRecipeTools(rows: ToolRow[]): ToolEmbeddedRequest[] {
  return rows.flatMap((row) => (row.toolId ? [{ toolId: row.toolId, quantity: row.quantity, note: row.note || undefined }] : []))
}
/** Step rows point back at their recipe row by catalog id. Resolved through the recipe row (matched on the
 * editor-local `ref`, not the step row's own copy) so re-picking a catalog item on the recipe row carries over. */
function toStepIngredients(stepRows: IngredientRow[], recipeRows: IngredientRow[]): IngredientEmbeddedRequest[] {
  return stepRows.flatMap((row): IngredientEmbeddedRequest[] => {
    const parent = recipeRows.find((r) => r.ref === row.ref)
    return parent?.ingredientId ? [{ ingredientId: parent.ingredientId, quantity: row.quantity, note: row.note || undefined }] : []
  })
}
function toStepTools(stepRows: ToolRow[], recipeRows: ToolRow[]): ToolEmbeddedRequest[] {
  return stepRows.flatMap((row): ToolEmbeddedRequest[] => {
    const parent = recipeRows.find((r) => r.ref === row.ref)
    return parent?.toolId ? [{ toolId: parent.toolId, quantity: row.quantity, note: row.note || undefined }] : []
  })
}

/**
 * The backend (`RecipeStepDurationHelper.validateEmbeddedSteps`) requires, whenever a recipe has at
 * least one step, that `prepTimeMinutes` equal the summed `durationMinutes` of all PREPARATION
 * steps, and `cookTimeMinutes` equal the summed `durationMinutes` of all COOKING steps — so once
 * there are steps, those totals are derived from them rather than freely typed.
 */
function computeTimesFromSteps(steps: RecipeStep[]): { prepTime: number; cookTime: number } {
  let prepTime = 0
  let cookTime = 0
  for (const step of steps) {
    if (step.stepType === "preparation") prepTime += step.durationMinutes
    else cookTime += step.durationMinutes
  }
  return { prepTime, cookTime }
}

/** How much of a recipe-level ingredient's quantity (row `ref`) is currently assigned across all steps. */
function ingredientUsageAcrossSteps(ref: string, steps: RecipeStep[]): number {
  return steps.reduce(
    (sum, step) => sum + step.ingredients.filter((ing) => ing.ref === ref).reduce((s, ing) => s + ing.quantity, 0),
    0,
  )
}

/**
 * Once a recipe has steps, each recipe-level ingredient quantity is the sum of its step quantities — the BE
 * (`RecipeStepResourceHelper.validateEmbeddedRecipe`) requires them to match exactly, so deriving it removes
 * any chance of a mismatch. Summed in step order, unrounded, so the value sent equals the BE's own sum.
 * With no steps the BE has no such rule and the typed quantity is kept.
 */
function withIngredientTotalsFromSteps(form: RecipeFormData): RecipeFormData {
  if (form.steps.length === 0) return form
  return {
    ...form,
    ingredients: form.ingredients.map((row) => ({ ...row, quantity: ingredientUsageAcrossSteps(row.ref, form.steps) })),
  }
}

/** Display-only rounding so float sums like 0.1 + 0.2 show as 0.3. */
function roundQuantity(value: number): number {
  return Math.round(value * 1000) / 1000
}

/**
 * Client-side mirror of the BE rules for `POST`/`PUT /recipes`, checked before submitting so the baker
 * gets a specific Vietnamese message instead of a generic 400 — or, for step numbering / duplicate media,
 * a 500 (the BE throws a plain RuntimeException for those in `RecipeMediaHelper`).
 * Quantity rules (`RecipeStepResourceHelper.validateEmbeddedRecipe`, applied to drafts too): each recipe
 * ingredient's step quantities must sum to EXACTLY its recipe quantity (guaranteed here by deriving the latter,
 * expects a form already passed through `withIngredientTotalsFromSteps`); no step may use more of a tool
 * than the recipe lists.
 */
function findFormError(form: RecipeFormData): string | null {
  if (!form.title.trim()) return "Vui lòng nhập tên công thức."
  if (form.servings < 1) return "Khẩu phần phải từ 1 người trở lên."
  if (form.prepTime < 0 || form.cookTime < 0) return "Thời gian chuẩn bị/nấu không được âm."

  const blankIngredient = form.ingredients.some((row) => !row.name.trim())
  const blankTool = form.tools.some((row) => !row.name.trim())
  if (blankIngredient || blankTool) {
    return `Có dòng ${blankIngredient ? "nguyên liệu" : "dụng cụ"} chưa chọn từ danh mục — hãy chọn hoặc xóa dòng đó.`
  }

  // With steps, recipe-level ingredient quantities are derived from them — checked further down.
  if (form.steps.length === 0) {
    for (const row of form.ingredients) {
      if (!(row.quantity > 0)) return `Nguyên liệu "${row.name}" phải có số lượng lớn hơn 0.`
    }
  }
  for (const row of form.tools) {
    if (!(row.quantity > 0)) return `Dụng cụ "${row.name}" phải có số lượng lớn hơn 0.`
  }

  const dupIngredient = form.ingredients.find(
    (row, i) => row.ingredientId && form.ingredients.findIndex((r) => r.ingredientId === row.ingredientId) !== i,
  )
  if (dupIngredient) return `Nguyên liệu "${dupIngredient.name}" bị lặp — gộp thành một dòng.`
  const dupTool = form.tools.find((row, i) => row.toolId && form.tools.findIndex((r) => r.toolId === row.toolId) !== i)
  if (dupTool) return `Dụng cụ "${dupTool.name}" bị lặp — gộp thành một dòng.`

  // Every row must come from the catalog — the BE requires `ingredientId`/`toolId` on create/update.
  const unmatched = [...form.ingredients.filter((row) => !row.ingredientId), ...form.tools.filter((row) => !row.toolId)].map(
    (row) => `"${row.name || "(chưa chọn)"}"`,
  )
  if (unmatched.length > 0) {
    return `Chưa chọn từ danh mục: ${unmatched.join(", ")}. Hãy tìm và chọn từ danh mục (hoặc xoá dòng) trước khi lưu.`
  }

  // Only PUBLISHED catalog items can be saved (BE 400 `NOT_PUBLISHED`).
  const unpublished = [...form.ingredients, ...form.tools].filter((row) => row.unpublished).map((row) => `"${row.name}"`)
  if (unpublished.length > 0) {
    return `Chưa được duyệt trong danh mục: ${unpublished.join(", ")}. Hãy chọn lại một mục đã duyệt (hoặc xoá dòng) trước khi lưu.`
  }

  for (const step of form.steps) {
    if (!step.description.trim()) return `Bước ${step.stepNumber} chưa có hướng dẫn.`
    if (step.durationMinutes < 0) return `Thời gian của Bước ${step.stepNumber} không được âm.`
    for (const row of [...step.ingredients, ...step.tools]) {
      if (!(row.quantity > 0)) return `Bước ${step.stepNumber}: số lượng "${row.name}" phải lớn hơn 0.`
    }
  }

  if (form.steps.length === 0) return null

  // Recipe-level quantities are the step sums (`withIngredientTotalsFromSteps`), so they always match; an
  // ingredient no step uses would be sent as 0, which the BE rejects.
  for (const ingredient of form.ingredients) {
    if (!(ingredientUsageAcrossSteps(ingredient.ref, form.steps) > 0)) {
      return `Nguyên liệu "${ingredient.name}" chưa được dùng ở bước nào — chọn nó ở ít nhất một bước hoặc xoá dòng.`
    }
  }

  for (const tool of form.tools) {
    for (const step of form.steps) {
      const used = step.tools.find((row) => row.ref === tool.ref)
      if (used && used.quantity > tool.quantity) {
        return `Dụng cụ "${tool.name}" ở Bước ${step.stepNumber} dùng ${used.quantity}, vượt quá số lượng ${tool.quantity} ở mục "Dụng cụ (cả công thức)".`
      }
    }
  }

  return null
}

function buildRecipeRequest(form: RecipeFormData, status: ApiRecipeStatus): RecipeRequest {
  return {
    categoryId: form.categoryId || undefined,
    title: form.title.trim(),
    description: form.description || undefined,
    // Full replace: send every image (cover first), not just the one the editor shows.
    imageIds: form.coverImageId ? [form.coverImageId, ...form.extraImageIds] : form.extraImageIds,
    videoId: form.videoId ?? undefined,
    difficulty: DIFFICULTY_TO_API[form.difficulty],
    prepTimeMinutes: form.prepTime,
    cookTimeMinutes: form.cookTime,
    servings: form.servings >= 1 ? form.servings : undefined,
    recipeStatus: status,
    tools: toRecipeTools(form.tools),
    ingredients: toRecipeIngredients(form.ingredients),
    // stepNumber re-sequenced 1..n as a last guard — the BE answers a gap/duplicate with a 500.
    steps: form.steps.map((step, index) => ({
      stepNumber: index + 1,
      instruction: step.description.trim(),
      durationMinutes: step.durationMinutes,
      notes: step.notes || undefined,
      recipeStepType: STEP_TYPE_TO_API[step.stepType],
      imageIds: step.imageId ? [step.imageId, ...step.extraImageIds] : step.extraImageIds,
      ingredients: toStepIngredients(step.ingredients, form.ingredients),
      tools: toStepTools(step.tools, form.tools),
    })),
  }
}

export default function RecipeEditorPage() {
  const navigate = useNavigate()
  const { id } = useParams<{ id: string }>()
  const isEdit = !!id

  const [form, setForm] = useState<RecipeFormData>(INITIAL_FORM)
  const [isLoadingRecipe, setIsLoadingRecipe] = useState(isEdit)
  const [categories, setCategories] = useState<RecipeCategory[]>([])
  const [units, setUnits] = useState<MeasurementUnit[]>([])
  const [isDirty, setIsDirty] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  /** failed initial load (404 also covers someone else's PERSONAL recipe — the BE hides it on purpose) */
  const [loadError, setLoadError] = useState<{ status?: number; message: string } | null>(null)
  const [uploadingCount, setUploadingCount] = useState(0)
  // Upload progress (0-100) per target: "cover" | "video" | `step:<id>`; absent = idle.
  const [uploadProgress, setUploadProgress] = useState<Record<string, number>>({})
  const setProgress = (key: string, value: number | null) =>
    setUploadProgress((prev) => {
      const next = { ...prev }
      if (value === null) delete next[key]
      else next[key] = value
      return next
    })
  /** show the inline "title required" error once the field was left blank or a save was attempted */
  const [titleTouched, setTitleTouched] = useState(false)
  /** title as loaded from the BE — names the "…/recipes/:id" breadcrumb (not live-updated while typing) */
  const [loadedTitle, setLoadedTitle] = useState("")
  const [newCategoryName, setNewCategoryName] = useState("")
  const [categoryDialogOpen, setCategoryDialogOpen] = useState(false)
  const [isCreatingCategory, setIsCreatingCategory] = useState(false)
  const [categoryError, setCategoryError] = useState<string | null>(null)
  const coverInputRef = useRef<HTMLInputElement>(null)
  const videoInputRef = useRef<HTMLInputElement>(null)
  const stepInputRef = useRef<HTMLInputElement>(null)
  const [activeStepUploadId, setActiveStepUploadId] = useState<string | null>(null)

  useEffect(() => {
    recipeCategoryService
      .list(undefined, { size: 100 })
      .then((page) => setCategories(page.content))
      .catch(() => setCategories([]))
    // PUBLISHED units only (the BE default) — the only ones a recipe may use.
    fetchAllPages((params) => unitService.list(undefined, { ...params, sort: "name,asc" }))
      .then(setUnits)
      .catch(() => setUnits([]))
  }, [])

  useEffect(() => {
    setIsDirty(false)
    setSaveError(null)
    setLoadError(null)
    if (!id) {
      setForm(INITIAL_FORM)
      setIsLoadingRecipe(false)
      return
    }
    let cancelled = false
    setIsLoadingRecipe(true)
    recipeApiService
      .get(id)
      .then((recipe) => {
        if (cancelled) return
        setForm(mapApiRecipeToForm(recipe))
        setLoadedTitle(recipe.title)
      })
      .catch((err) => {
        if (!cancelled) setLoadError({ status: getApiErrorStatus(err), message: getRecipeErrorMessage(err, "Không thể tải công thức.") })
      })
      .finally(() => {
        if (!cancelled) setIsLoadingRecipe(false)
      })
    return () => {
      cancelled = true
    }
  }, [id])

  function patch(partial: Partial<RecipeFormData>) {
    setForm((f) => ({ ...f, ...partial }))
    setIsDirty(true)
  }

  async function handleCreateCategory() {
    const name = newCategoryName.trim()
    if (!name) return
    setIsCreatingCategory(true)
    setCategoryError(null)
    try {
      const created = await recipeCategoryService.create({ name })
      setCategories((current) => [...current, created])
      patch({ categoryId: created.id })
      setNewCategoryName("")
      setCategoryDialogOpen(false)
    } catch (err) {
      setCategoryError(getDuplicateNameErrorMessage(err) ?? "Không thể tạo danh mục (có thể đã tồn tại).")
    } finally {
      setIsCreatingCategory(false)
    }
  }

  function addIngredient() {
    patch({ ingredients: [...form.ingredients, { localId: generateId(), ref: `i-${generateId()}`, ingredientId: null, name: "", unitId: null, unitName: "", quantity: 1, note: "" }] })
  }
  function updateIngredient(localId: string, changes: Partial<IngredientRow>) {
    patch({ ingredients: form.ingredients.map((ing) => (ing.localId === localId ? { ...ing, ...changes } : ing)) })
  }
  function removeIngredient(localId: string) {
    const removed = form.ingredients.find((ing) => ing.localId === localId)
    patch({
      ingredients: form.ingredients.filter((ing) => ing.localId !== localId),
      // Drop it from any step that referenced it too, so a step never ends up using an
      // ingredient the recipe itself no longer lists.
      steps: form.steps.map((step) => ({
        ...step,
        ingredients: step.ingredients.filter((ing) => !removed || ing.ref !== removed.ref),
      })),
    })
  }

  function addTool() {
    patch({ tools: [...form.tools, { localId: generateId(), ref: `t-${generateId()}`, toolId: null, name: "", quantity: 1, note: "" }] })
  }
  function updateTool(localId: string, changes: Partial<ToolRow>) {
    patch({ tools: form.tools.map((tool) => (tool.localId === localId ? { ...tool, ...changes } : tool)) })
  }
  function removeTool(localId: string) {
    const removed = form.tools.find((tool) => tool.localId === localId)
    patch({
      tools: form.tools.filter((tool) => tool.localId !== localId),
      steps: form.steps.map((step) => ({
        ...step,
        tools: step.tools.filter((tool) => !removed || tool.ref !== removed.ref),
      })),
    })
  }

  function addStep() {
    patch({
      steps: [
        ...form.steps,
        { id: generateId(), stepNumber: form.steps.length + 1, title: "", description: "", durationMinutes: 5, notes: "", stepType: "preparation", image: null, imageId: null, extraImageIds: [], ingredients: [], tools: [] },
      ],
    })
  }
  function updateStep(id: string, changes: Partial<RecipeStep>) {
    patch({ steps: form.steps.map((step) => (step.id === id ? { ...step, ...changes } : step)) })
  }

  function toggleStepIngredient(stepId: string, option: IngredientRow, checked: boolean) {
    const step = form.steps.find((s) => s.id === stepId)
    if (!step) return
    if (checked) {
      updateStep(stepId, {
        ingredients: [
          ...step.ingredients,
          { localId: generateId(), ref: option.ref, ingredientId: option.ingredientId, name: option.name, unitId: option.unitId, unitName: option.unitName, quantity: 1, note: "" },
        ],
      })
    } else {
      updateStep(stepId, { ingredients: step.ingredients.filter((ing) => ing.ref !== option.ref) })
    }
  }
  function updateStepIngredientQuantity(stepId: string, localId: string, quantity: number) {
    const step = form.steps.find((s) => s.id === stepId)
    if (!step) return
    updateStep(stepId, { ingredients: step.ingredients.map((ing) => (ing.localId === localId ? { ...ing, quantity } : ing)) })
  }
  function updateStepIngredientNote(stepId: string, localId: string, note: string) {
    const step = form.steps.find((s) => s.id === stepId)
    if (!step) return
    updateStep(stepId, { ingredients: step.ingredients.map((ing) => (ing.localId === localId ? { ...ing, note } : ing)) })
  }

  function toggleStepTool(stepId: string, option: ToolRow, checked: boolean) {
    const step = form.steps.find((s) => s.id === stepId)
    if (!step) return
    if (checked) {
      updateStep(stepId, {
        tools: [...step.tools, { localId: generateId(), ref: option.ref, toolId: option.toolId, name: option.name, quantity: option.quantity || 1, note: "" }],
      })
    } else {
      updateStep(stepId, { tools: step.tools.filter((tool) => tool.ref !== option.ref) })
    }
  }
  function updateStepToolQuantity(stepId: string, localId: string, quantity: number) {
    const step = form.steps.find((s) => s.id === stepId)
    if (!step) return
    updateStep(stepId, { tools: step.tools.map((tool) => (tool.localId === localId ? { ...tool, quantity } : tool)) })
  }
  function updateStepToolNote(stepId: string, localId: string, note: string) {
    const step = form.steps.find((s) => s.id === stepId)
    if (!step) return
    updateStep(stepId, { tools: step.tools.map((tool) => (tool.localId === localId ? { ...tool, note } : tool)) })
  }
  function removeStep(id: string) {
    const remaining = form.steps.filter((step) => step.id !== id).map((step, index) => ({ ...step, stepNumber: index + 1 }))
    if (remaining.length === 0) {
      // Removing the last step re-enables manual ingredient quantities and prep/cook times — start them from
      // the totals the steps added up to, not the stale values typed before steps existed.
      const totals = withIngredientTotalsFromSteps(form).ingredients
      patch({
        steps: remaining,
        ...computeTimesFromSteps(form.steps),
        ingredients: totals.map((row) => ({ ...row, quantity: roundQuantity(row.quantity) })),
      })
      return
    }
    patch({ steps: remaining })
  }
  function reorderSteps(next: RecipeStep[]) {
    patch({ steps: next.map((step, i) => ({ ...step, stepNumber: i + 1 })) })
  }
  function moveStep(id: string, direction: -1 | 1) {
    const index = form.steps.findIndex((step) => step.id === id)
    const targetIndex = index + direction
    if (targetIndex < 0 || targetIndex >= form.steps.length) return
    const next = [...form.steps]
    const [item] = next.splice(index, 1)
    next.splice(targetIndex, 0, item)
    const resequenced = next.map((step, i) => ({ ...step, stepNumber: i + 1 }))
    patch({ steps: resequenced })
  }


  async function handleCoverImageChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ""
    if (!file) return
    setSaveError(validateImageFile(file))
    if (validateImageFile(file)) return
    setUploadingCount((n) => n + 1)
    setProgress("cover", 0)
    try {
      const media = await mediaService.uploadImage(file, (pct) => setProgress("cover", pct))
      patch({ coverImage: media.url, coverImageId: media.id })
    } catch (err) {
      setSaveError(getRecipeErrorMessage(err, "Không thể tải ảnh bìa lên. Vui lòng thử lại."))
    } finally {
      setProgress("cover", null)
      setUploadingCount((n) => n - 1)
    }
  }

  async function handleVideoChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ""
    if (!file) return
    const error = !VIDEO_TYPES.includes(file.type)
      ? "Video chỉ nhận định dạng MP4, MOV hoặc WebM."
      : file.size > VIDEO_MAX_BYTES
        ? `Video quá lớn (${(file.size / 1024 / 1024).toFixed(0)} MB) — tối đa 100 MB.`
        : null
    setSaveError(error)
    if (error) return
    setUploadingCount((n) => n + 1)
    setProgress("video", 0)
    try {
      const media = await mediaService.uploadVideo(file, (pct) => setProgress("video", pct))
      patch({ videoId: media.id, videoUrl: media.url })
    } catch (err) {
      setSaveError(getRecipeErrorMessage(err, "Không thể tải video lên. Vui lòng thử lại."))
    } finally {
      setProgress("video", null)
      setUploadingCount((n) => n - 1)
    }
  }

  async function handleStepImageChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ""
    const stepId = activeStepUploadId
    setActiveStepUploadId(null)
    if (!file || !stepId) return
    setSaveError(validateImageFile(file))
    if (validateImageFile(file)) return
    setUploadingCount((n) => n + 1)
    setProgress(`step:${stepId}`, 0)
    try {
      const media = await mediaService.uploadImage(file, (pct) => setProgress(`step:${stepId}`, pct))
      // functional update — the form may have changed while the upload was in flight
      setForm((f) => ({ ...f, steps: f.steps.map((step) => (step.id === stepId ? { ...step, image: media.url, imageId: media.id } : step)) }))
      setIsDirty(true)
    } catch (err) {
      setSaveError(getRecipeErrorMessage(err, "Không thể tải ảnh bước lên. Vui lòng thử lại."))
    } finally {
      setProgress(`step:${stepId}`, null)
      setUploadingCount((n) => n - 1)
    }
  }

  function triggerStepImageUpload(stepId: string) {
    setActiveStepUploadId(stepId)
    stepInputRef.current?.click()
  }

  // Breadcrumb: "Công thức của tôi › <tên công thức> › Chỉnh sửa" instead of "› Chi tiết › Edit".
  useBreadcrumbLabel(id ? ROUTES.BAKERSTAFF.recipeDetail(id) : undefined, loadedTitle)

  async function handleSave(intent: "draft" | "published") {
    if (isSaving) return
    setSaveError(null)
    const status = intent === "published" ? ApiRecipeStatus.Published : ApiRecipeStatus.Draft
    // Once there are steps, prepTime/cookTime are derived from their durationMinutes (see
    // computeTimesFromSteps) and recipe-level ingredient quantities from the step quantities (see
    // withIngredientTotalsFromSteps), rather than whatever was last typed into the now-disabled inputs.
    const effectiveForm = form.steps.length > 0 ? withIngredientTotalsFromSteps({ ...form, ...computeTimesFromSteps(form.steps) }) : form
    const formError = findFormError(effectiveForm)
    if (!form.title.trim()) {
      setTitleTouched(true)
      document.getElementById("r-title")?.focus()
    }
    if (formError) {
      setSaveError(formError)
      return
    }
    const payload = buildRecipeRequest(effectiveForm, status)
    if (hasDuplicateMedia(payload)) {
      setSaveError("Một ảnh đang được dùng ở nhiều chỗ (ảnh bìa / ảnh bước). Mỗi ảnh chỉ được dùng một lần — hãy tải lại ảnh khác.")
      return
    }
    setIsSaving(true)
    try {
      const saved = isEdit && id ? await recipeApiService.update(id, payload) : await recipeApiService.create(payload)
      setIsDirty(false)
      navigate(ROUTES.BAKERSTAFF.recipeDetail(saved.id))
    } catch (err) {
      // BE validation errors come back as a 400 with a `code` (+ ids/quantities in `data`) and an English
      // `message` meant for logs — map the code to Vietnamese, naming the row from the form where possible.
      const itemName = (itemId: string) =>
        form.ingredients.find((row) => row.ingredientId === itemId)?.name || form.tools.find((row) => row.toolId === itemId)?.name
      setSaveError(getRecipeErrorMessage(err, "Không thể lưu công thức. Vui lòng thử lại.", { itemName }))
    } finally {
      setIsSaving(false)
    }
  }

  function handleBack() {
    if (isDirty && !window.confirm("Bạn có thay đổi chưa lưu. Rời trang và bỏ các thay đổi này?")) return
    navigate(ROUTES.BAKERSTAFF.recipes)
  }

  const derivedTimes = useMemo(() => computeTimesFromSteps(form.steps), [form.steps])
  const hasSteps = form.steps.length > 0
  const displayPrepTime = hasSteps ? derivedTimes.prepTime : form.prepTime
  const displayCookTime = hasSteps ? derivedTimes.cookTime : form.cookTime
  const totalTime = displayPrepTime + displayCookTime
  const titleInvalid = titleTouched && !form.title.trim()

  return (
    <div className="flex flex-col gap-6 pb-20">
      <div className="sticky -top-4 z-30 -mx-4 -mt-4 flex flex-wrap items-center gap-3 border-b bg-background/95 px-4 py-3 backdrop-blur sm:-top-6 sm:-mx-6 sm:-mt-6 sm:px-6">
        <Button variant="ghost" size="icon-sm" onClick={handleBack} title="Quay lại" aria-label="Quay lại">
          <ArrowLeft className="size-4" />
        </Button>
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex items-center gap-2">
            <h1 className="text-lg font-semibold">{isEdit ? "Sửa công thức" : "Tạo công thức mới"}</h1>
            {form.originalStatus && (
              <Badge variant="outline" className="shrink-0">
                {{ DRAFT: "Nháp", PUBLISHED: "Đã đăng", HIDDEN: "Ẩn", PERSONAL: "Cá nhân" }[form.originalStatus]}
              </Badge>
            )}
          </div>
          <div className="truncate text-xs text-muted-foreground">
            {isLoadingRecipe ? (
              <Skeleton className="mt-1 h-3 w-40" />
            ) : uploadingCount > 0 ? (
              <span className="inline-flex items-center gap-1"><Loader2 className="size-3 animate-spin" /> Đang tải ảnh...</span>
            ) : isDirty ? (
              <span className="inline-flex items-center gap-1"><span className="size-1.5 rounded-full bg-warning" /> Có thay đổi chưa lưu</span>
            ) : (
              form.title.trim() || "Chưa đặt tên"
            )}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" disabled={isSaving || uploadingCount > 0 || isLoadingRecipe || !!loadError} onClick={() => handleSave("draft")}>
            Lưu nháp
          </Button>
          <Button disabled={isSaving || uploadingCount > 0 || isLoadingRecipe || !!loadError} onClick={() => handleSave("published")}>
            {isSaving && <Loader2 className="size-4 animate-spin" />}
            {form.originalStatus === ApiRecipeStatus.Published ? "Lưu & đăng" : "Đăng công thức"}
          </Button>
        </div>
      </div>

      {saveError && (
        <div className="flex items-start justify-between gap-2 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          <span>{saveError}</span>
          <button type="button" onClick={() => setSaveError(null)} aria-label="Đóng">
            <X className="size-4" />
          </button>
        </div>
      )}

      {loadError ? (
        <div className="flex flex-col items-center gap-2 py-16 text-center">
          <p className="font-semibold">
            {loadError.status === 404 ? "Không tìm thấy công thức" : loadError.status === 403 ? "Bạn không có quyền sửa công thức này" : "Không thể tải công thức"}
          </p>
          <p className="text-sm text-muted-foreground">
            {loadError.status === 404 ? "Công thức không tồn tại, đã bị xóa, hoặc là công thức cá nhân của người khác." : loadError.message}
          </p>
          <Button variant="outline" className="mt-2" onClick={() => navigate(ROUTES.BAKERSTAFF.recipes)}>
            <ArrowLeft className="size-4" /> Công thức của tôi
          </Button>
        </div>
      ) : isLoadingRecipe ? (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]" aria-busy="true" aria-label="Đang tải công thức">
          <div className="flex min-w-0 flex-col gap-6">
            {/* title + description */}
            <Card>
              <CardContent className="flex flex-col gap-4 pt-6">
                <div className="grid gap-2">
                  <Skeleton className="h-4 w-28" />
                  <Skeleton className="h-12 w-full" />
                  <div className="flex justify-between">
                    <Skeleton className="h-3 w-56" />
                    <Skeleton className="h-3 w-12" />
                  </div>
                </div>
                <div className="grid gap-2">
                  <Skeleton className="h-4 w-12" />
                  <Skeleton className="h-24 w-full" />
                </div>
              </CardContent>
            </Card>

            {/* ingredients / tools */}
            {[3, 2].map((rows, i) => (
              <Card key={i}>
                <CardHeader className="flex flex-col gap-1.5">
                  <Skeleton className="h-5 w-28" />
                  <Skeleton className="h-3 w-80 max-w-full" />
                </CardHeader>
                <CardContent className="flex flex-col gap-3">
                  <div className="flex justify-between">
                    <Skeleton className="h-3 w-64 max-w-[60%]" />
                    <Skeleton className="h-8 w-28" />
                  </div>
                  {Array.from({ length: rows }).map((_, r) => (
                    <div key={r} className="flex flex-col gap-1">
                      <div className="flex items-center gap-2">
                        <Skeleton className="size-6 shrink-0" />
                        <Skeleton className="h-9 flex-1" />
                        <Skeleton className="h-9 w-20" />
                        {i === 0 && <Skeleton className="h-9 w-28" />}
                        <Skeleton className="size-8" />
                      </div>
                      <Skeleton className="ml-8 h-9" />
                    </div>
                  ))}
                </CardContent>
              </Card>
            ))}

            {/* steps */}
            <Card>
              <CardHeader className="flex flex-row items-start justify-between gap-2">
                <div className="flex flex-col gap-1.5">
                  <Skeleton className="h-5 w-40" />
                  <Skeleton className="h-3 w-72 max-w-full" />
                </div>
                <Skeleton className="h-8 w-24" />
              </CardHeader>
              <CardContent className="flex flex-col gap-4">
                {Array.from({ length: 2 }).map((_, i) => (
                  <Card key={i}>
                    <CardHeader className="flex flex-row items-center justify-between">
                      <Skeleton className="h-5 w-16 rounded-full" />
                      <div className="flex gap-1">
                        <Skeleton className="size-8" />
                        <Skeleton className="size-8" />
                        <Skeleton className="size-8" />
                      </div>
                    </CardHeader>
                    <CardContent className="flex flex-col gap-3">
                      <Skeleton className="h-20 w-full" />
                      <div className="grid gap-3 sm:grid-cols-2">
                        <Skeleton className="h-9 w-full" />
                        <Skeleton className="h-9 w-full" />
                      </div>
                      <Skeleton className="h-16 w-full" />
                      <Skeleton className="aspect-4/3 w-full max-w-xs" />
                    </CardContent>
                  </Card>
                ))}
              </CardContent>
            </Card>
          </div>

          <aside className="flex flex-col gap-6">
            <Card className="gap-0 overflow-hidden py-0">
              <Skeleton className="aspect-video w-full rounded-none" />
              <div className="px-4 py-3"><Skeleton className="h-3 w-40" /></div>
            </Card>
            <Card>
              <CardHeader><Skeleton className="h-5 w-24" /></CardHeader>
              <CardContent className="flex flex-col gap-4">
                <div className="grid gap-2">
                  <Skeleton className="h-4 w-20" />
                  <Skeleton className="h-9 w-full" />
                </div>
                <div className="grid gap-2">
                  <Skeleton className="h-4 w-14" />
                  <div className="grid grid-cols-3 gap-2">
                    <Skeleton className="h-9" />
                    <Skeleton className="h-9" />
                    <Skeleton className="h-9" />
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader><Skeleton className="h-5 w-40" /></CardHeader>
              <CardContent className="flex flex-col gap-4">
                <div className="grid grid-cols-2 gap-3">
                  <Skeleton className="h-14" />
                  <Skeleton className="h-14" />
                </div>
                <Skeleton className="h-14" />
                <Skeleton className="h-16 rounded-lg" />
              </CardContent>
            </Card>
          </aside>
        </div>
      ) : (
        <>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="flex min-w-0 flex-col gap-6">
          <Card>
            <CardContent className="flex flex-col gap-4 pt-6">
              <div className="grid gap-2">
                <Label htmlFor="r-title" className="text-sm">
                  Tên công thức <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="r-title"
                  autoFocus={!isEdit}
                  value={form.title}
                  maxLength={TITLE_MAX_LENGTH}
                  onChange={(e) => {
                    patch({ title: e.target.value })
                    if (e.target.value.trim()) setTitleTouched(false)
                  }}
                  onBlur={() => setTitleTouched(true)}
                  placeholder="VD: Bánh bông lan trứng muối"
                  aria-invalid={titleInvalid}
                  className="h-12 text-lg font-semibold md:text-xl"
                />
                <div className="flex items-center justify-between text-xs">
                  {titleInvalid ? (
                    <span className="text-destructive">Vui lòng nhập tên công thức.</span>
                  ) : (
                    <span className="text-muted-foreground">Tên ngắn gọn, dễ tìm — sẽ hiển thị trên thẻ công thức.</span>
                  )}
                  <span className="text-muted-foreground tabular-nums">{form.title.length}/{TITLE_MAX_LENGTH}</span>
                </div>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="r-desc">Mô tả</Label>
                <Textarea
                  id="r-desc"
                  rows={4}
                  placeholder="Giới thiệu ngắn về món: hương vị, nguồn gốc, mẹo nhỏ..."
                  value={form.description}
                  onChange={(e) => patch({ description: e.target.value })}
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <SectionTitle title="Nguyên liệu" count={form.ingredients.length} description="Toàn bộ nguyên liệu của công thức. Các bước bên dưới chọn lại từ danh sách này." />
            </CardHeader>
            <CardContent>
              <IngredientRowsEditor rows={form.ingredients} units={units} steps={form.steps} onAdd={addIngredient} onUpdate={updateIngredient} onRemove={removeIngredient} onReorder={(ingredients) => patch({ ingredients })} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <SectionTitle title="Dụng cụ" count={form.tools.length} description="Dụng cụ cần chuẩn bị cho cả công thức." />
            </CardHeader>
            <CardContent>
              <ToolRowsEditor rows={form.tools} steps={form.steps} onAdd={addTool} onUpdate={updateTool} onRemove={removeTool} onReorder={(tools) => patch({ tools })} />
            </CardContent>
          </Card>

      <Card>
        <CardHeader className="flex flex-row items-start justify-between gap-2">
          <SectionTitle title="Các bước thực hiện" count={form.steps.length} description="Kéo biểu tượng ⋮⋮ hoặc dùng nút ↑/↓ để sắp xếp. Mỗi bước chọn nguyên liệu, dụng cụ từ danh sách phía trên." />
          <Button type="button" variant="outline" size="sm" onClick={addStep}><Plus className="size-4" /> Thêm bước</Button>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {form.steps.length === 0 && (
            <button
              type="button"
              onClick={addStep}
              className="flex flex-col items-center gap-1 rounded-lg border border-dashed py-8 text-sm text-muted-foreground hover:bg-muted/40"
            >
              <Plus className="size-5" /> Chưa có bước nào — bấm để thêm bước đầu tiên
            </button>
          )}
          <SortableList items={form.steps} getId={(step) => step.id} onReorder={reorderSteps}>
          {form.steps.map((step, index) => (
            <SortableItem key={step.id} id={step.id}>
            {(handleProps) => (
            <Card>
              <CardHeader className="flex flex-row items-center justify-between">
                <div className="flex items-center gap-2">
                  <SortableHandle handleProps={handleProps} label="Kéo để sắp xếp bước" />
                  <Badge variant="secondary">Bước {step.stepNumber}</Badge>
                </div>
                <div className="flex items-center gap-1">
                  <Button type="button" variant="ghost" size="icon-sm" aria-label="Đưa bước lên" title="Đưa bước lên" disabled={index === 0} onClick={() => moveStep(step.id, -1)}>
                    <ArrowUp className="size-4" />
                  </Button>
                  <Button type="button" variant="ghost" size="icon-sm" aria-label="Đưa bước xuống" title="Đưa bước xuống" disabled={index === form.steps.length - 1} onClick={() => moveStep(step.id, 1)}>
                    <ArrowDown className="size-4" />
                  </Button>
                  <Button type="button" variant="ghost" size="icon-sm" aria-label="Xóa bước" title="Xóa bước" onClick={() => removeStep(step.id)}>
                    <X className="size-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="flex flex-col gap-3">
                <Label htmlFor={`step-description-${step.id}`}>Hướng dẫn</Label>
                <Textarea
                  id={`step-description-${step.id}`}
                  className="-mt-1"
                  rows={3}
                  placeholder="Hướng dẫn bước này..."
                  value={step.description}
                  onChange={(e) => updateStep(step.id, { description: e.target.value })}
                />
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="grid gap-2">
                    <Label id={`step-type-${step.id}`}>Loại bước</Label>
                    <RadioGroup
                      aria-labelledby={`step-type-${step.id}`}
                      className="flex gap-4"
                      value={step.stepType}
                      onValueChange={(v) => updateStep(step.id, { stepType: v as StepType })}
                    >
                      {STEP_TYPE_OPTIONS.map((opt) => (
                        <label key={opt.value} className="flex items-center gap-2 text-sm">
                          <RadioGroupItem value={opt.value} />
                          {opt.label}
                        </label>
                      ))}
                    </RadioGroup>
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor={`step-duration-${step.id}`}>Thời gian (phút)</Label>
                    <Input
                      id={`step-duration-${step.id}`}
                      type="number"
                      min={0}
                      value={step.durationMinutes}
                      onChange={(e) => updateStep(step.id, { durationMinutes: Number(e.target.value) || 0 })}
                    />
                  </div>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor={`step-note-${step.id}`}>Ghi chú (tuỳ chọn)</Label>
                  <Textarea
                    id={`step-note-${step.id}`}
                    rows={2}
                    value={step.notes}
                    onChange={(e) => updateStep(step.id, { notes: e.target.value })}
                  />
                </div>
                <div className="grid gap-3 rounded-lg border p-3">
                  <Label className="text-xs text-muted-foreground">Nguyên liệu dùng ở bước này (tuỳ chọn)</Label>
                  <StepIngredientChecklist
                    options={form.ingredients}
                    selected={step.ingredients}
                    onToggle={(option, checked) => toggleStepIngredient(step.id, option, checked)}
                    onQuantityChange={(localId, quantity) => updateStepIngredientQuantity(step.id, localId, quantity)}
                    onNoteChange={(localId, note) => updateStepIngredientNote(step.id, localId, note)}
                  />
                </div>
                <div className="grid gap-3 rounded-lg border p-3">
                  <Label className="text-xs text-muted-foreground">Dụng cụ dùng ở bước này (tuỳ chọn)</Label>
                  <StepToolChecklist
                    options={form.tools}
                    selected={step.tools}
                    onToggle={(option, checked) => toggleStepTool(step.id, option, checked)}
                    onQuantityChange={(localId, quantity) => updateStepToolQuantity(step.id, localId, quantity)}
                    onNoteChange={(localId, note) => updateStepToolNote(step.id, localId, note)}
                  />
                </div>
                {step.image ? (
                  <div className="group relative aspect-4/3 w-full max-w-xs overflow-hidden rounded-lg border">
                    <img src={step.image} alt={`Bước ${step.stepNumber}`} className="size-full object-cover" />
                    <UploadOverlay percent={uploadProgress[`step:${step.id}`] ?? null} label="Đang tải ảnh" />
                    <div className="absolute inset-0 flex items-center justify-center gap-2 bg-black/50 opacity-0 transition-opacity group-hover:opacity-100">
                      <Button type="button" size="sm" variant="secondary" onClick={() => triggerStepImageUpload(step.id)}>Thay</Button>
                      <Button type="button" size="sm" variant="secondary" onClick={() => updateStep(step.id, { image: null, imageId: null })}>Xóa</Button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => triggerStepImageUpload(step.id)}
                    disabled={uploadProgress[`step:${step.id}`] !== undefined}
                    className="relative flex aspect-4/3 w-full max-w-xs items-center justify-center overflow-hidden rounded-lg border border-dashed text-sm text-muted-foreground"
                  >
                    <UploadOverlay percent={uploadProgress[`step:${step.id}`] ?? null} label="Đang tải ảnh" />
                    <Camera className="mr-2 size-4" /> Thêm ảnh
                  </button>
                )}
              </CardContent>
            </Card>
            )}
            </SortableItem>
          ))}
          </SortableList>
          <input ref={stepInputRef} type="file" accept={IMAGE_ACCEPT} className="hidden" onChange={handleStepImageChange} />
        </CardContent>
      </Card>
        </div>

        <aside className="flex flex-col gap-6 lg:sticky lg:top-20">
          <Card className="overflow-hidden py-0">
            <div className="group relative aspect-video overflow-hidden bg-muted">
              <RecipeCoverImage src={form.coverImage} alt="Ảnh bìa" label="Chưa có ảnh bìa" className="size-full" />
              <div className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 transition-opacity group-hover:opacity-100 focus-within:opacity-100">
                <Button type="button" size="sm" variant="secondary" onClick={() => coverInputRef.current?.click()}>
                  <Camera className="size-4" /> {form.coverImageId ? "Thay ảnh bìa" : "Tải ảnh bìa"}
                </Button>
              </div>
              <UploadOverlay percent={uploadProgress.cover ?? null} label="Đang tải ảnh bìa" />
              <input ref={coverInputRef} type="file" accept={IMAGE_ACCEPT} className="hidden" onChange={handleCoverImageChange} />
            </div>
            <div className="flex items-center justify-between gap-2 px-4 pb-3">
              <p className="text-xs text-muted-foreground">Ảnh bìa — tỉ lệ 16:9 hiển thị đẹp nhất.</p>
              {form.coverImageId && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="shrink-0"
                  disabled={uploadProgress.cover !== undefined}
                  onClick={() => patch({ coverImage: "", coverImageId: null })}
                >
                  Gỡ
                </Button>
              )}
            </div>
          </Card>

          <Card className="overflow-hidden py-0">
            <div className="relative aspect-video overflow-hidden bg-muted">
              {form.videoUrl ? (
                <video src={form.videoUrl} controls preload="metadata" className="size-full bg-black object-contain" />
              ) : form.videoId ? (
                <div className="flex size-full items-center justify-center px-4 text-center text-sm text-muted-foreground">
                  Công thức đã gắn video. Lưu để xem lại.
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => videoInputRef.current?.click()}
                  className="flex size-full flex-col items-center justify-center gap-1 text-sm text-muted-foreground hover:bg-muted/60"
                >
                  <Video className="size-5" aria-hidden="true" /> Tải video lên
                </button>
              )}
              <UploadOverlay percent={uploadProgress.video ?? null} label="Đang tải video" />
              <input ref={videoInputRef} type="file" accept={VIDEO_TYPES.join(",")} className="hidden" onChange={handleVideoChange} />
            </div>
            <div className="flex items-center justify-between gap-2 px-4 pb-3">
              <p className="text-xs text-muted-foreground">Video — MP4, MOV hoặc WebM, tối đa 100 MB.</p>
              {form.videoId && (
                <div className="flex shrink-0 gap-1">
                  <Button type="button" size="sm" variant="outline" onClick={() => videoInputRef.current?.click()}>Thay</Button>
                  <Button type="button" size="sm" variant="outline" onClick={() => patch({ videoId: null, videoUrl: "" })}>Gỡ</Button>
                </div>
              )}
            </div>
          </Card>

          <Card>
            <CardHeader className="font-semibold">Phân loại</CardHeader>
            <CardContent className="flex flex-col gap-4">
              <div className="grid gap-2">
                <Label htmlFor="recipe-category">Danh mục</Label>
                <div className="flex gap-2">
                  <Select value={form.categoryId} onValueChange={(v) => patch({ categoryId: v })}>
                    <SelectTrigger id="recipe-category" className="w-full"><SelectValue placeholder="Chọn danh mục" /></SelectTrigger>
                    <SelectContent>
                      {categories.map((cat) => (
                        <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Dialog open={categoryDialogOpen} onOpenChange={setCategoryDialogOpen}>
                    <DialogTrigger asChild>
                      <Button type="button" variant="outline" size="icon" title="Tạo danh mục mới" aria-label="Tạo danh mục mới">
                        <Plus className="size-4" />
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Tạo danh mục mới</DialogTitle>
                      </DialogHeader>
                      {categoryError && <p className="text-sm text-destructive">{categoryError}</p>}
                      <Input
                        aria-label="Tên danh mục mới"
                        placeholder="Tên danh mục..."
                        value={newCategoryName}
                        onChange={(e) => setNewCategoryName(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && handleCreateCategory()}
                      />
                      <DialogFooter>
                        <Button type="button" disabled={isCreatingCategory} onClick={handleCreateCategory}>
                          Tạo danh mục
                        </Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>
                </div>
              </div>
              <div className="grid gap-2">
                <Label id="recipe-difficulty">Độ khó</Label>
                <RadioGroup
                  aria-labelledby="recipe-difficulty"
                  className="grid grid-cols-[repeat(3,minmax(0,1fr))] gap-2"
                  value={form.difficulty}
                  onValueChange={(v) => patch({ difficulty: v as RecipeDifficulty })}
                >
                  {DIFFICULTY_OPTIONS.map((opt) => (
                    <label
                      key={opt.value}
                      className={`flex min-w-0 cursor-pointer items-center justify-center rounded-md border px-2 py-2 text-sm whitespace-nowrap has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring/50 ${opt.tone}`}>
                      <RadioGroupItem value={opt.value} className="sr-only" />
                      {opt.label}
                    </label>
                  ))}
                </RadioGroup>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="font-semibold">Thời gian & khẩu phần</CardHeader>
            <CardContent className="flex flex-col gap-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="grid gap-2">
                  <Label htmlFor="r-prep">Chuẩn bị (phút)</Label>
                  <Input
                    id="r-prep"
                    type="number"
                    min={0}
                    disabled={hasSteps}
                    value={displayPrepTime}
                    onChange={(e) => patch({ prepTime: Number(e.target.value) || 0 })}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="r-cook">Nấu (phút)</Label>
                  <Input
                    id="r-cook"
                    type="number"
                    min={0}
                    disabled={hasSteps}
                    value={displayCookTime}
                    onChange={(e) => patch({ cookTime: Number(e.target.value) || 0 })}
                  />
                </div>
              </div>
              {hasSteps && (
                <p className="text-xs text-muted-foreground">Tự tính từ thời gian của các bước Sơ chế / Nấu.</p>
              )}
              <div className="grid gap-2">
                <Label htmlFor="r-servings">Khẩu phần (người)</Label>
                <Input id="r-servings" type="number" min={1} value={form.servings} onChange={(e) => patch({ servings: Number(e.target.value) || 0 })} />
              </div>
              <div className="grid grid-cols-3 gap-2 rounded-lg bg-muted/50 p-3 text-center">
                <div>
                  <p className="text-lg font-semibold tabular-nums">{totalTime}</p>
                  <p className="text-xs text-muted-foreground">phút</p>
                </div>
                <div>
                  <p className="text-lg font-semibold tabular-nums">{form.ingredients.length}</p>
                  <p className="text-xs text-muted-foreground">nguyên liệu</p>
                </div>
                <div>
                  <p className="text-lg font-semibold tabular-nums">{form.steps.length}</p>
                  <p className="text-xs text-muted-foreground">bước</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </aside>
      </div>
        </>
      )}
    </div>
  )
}
