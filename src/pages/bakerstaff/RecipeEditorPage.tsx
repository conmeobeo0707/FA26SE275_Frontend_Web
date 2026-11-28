import { useEffect, useMemo, useRef, useState, type ChangeEvent, type KeyboardEvent } from "react"
import { ArrowLeft, ArrowDown, ArrowUp, Camera, GripVertical, Plus, X } from "lucide-react"
import { useNavigate, useParams } from "react-router-dom"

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
import { CatalogPicker, type CatalogOption } from "@/components/bakerstaff/CatalogPicker"
import { ROUTES } from "@/config/routes"
import { getDuplicateNameErrorMessage, getRecipeErrorMessage } from "@/lib/apiError"
import { ingredientService } from "@/services/ingredientService"
import { mediaService } from "@/services/mediaService"
import { recipeApiService } from "@/services/recipeApiService"
import { recipeCategoryService } from "@/services/recipeCategoryService"
import { toolService } from "@/services/toolService"
import {
  ApiRecipeDifficulty,
  ApiRecipeStatus,
  ApiRecipeStepType,
  type ApiRecipe,
  type RecipeCategory,
  type RecipeRequest,
} from "@/types"

// ─── INTERFACES ───
// [Luồng B] This editor only ever saves through the full `POST`/`PUT /api/v1/recipes`, so every
// ingredient/tool row (recipe-level AND step-level) carries the CATALOG id (`ingredientId`/`toolId`),
// never the recipe-row id (`ApiRecipe.ingredients[].id`) used by the standalone step endpoints (Luồng A).
// `title`/`videoUrl` on a step have no home on the backend's RecipeStepEmbeddedRequest DTO — they
// stay as local-only editor state, same as `tags`.
// `note` is a free-text per-line annotation sent through to the backend alongside quantity.
interface IngredientRow { localId: string; ingredientId: string | null; name: string; unit: string; quantity: number; note: string }
interface ToolRow { localId: string; toolId: string | null; name: string; quantity: number; note: string }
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
  ingredients: IngredientRow[]
  tools: ToolRow[]
}
type RecipeDifficulty = "easy" | "medium" | "hard"
interface RecipeFormData {
  title: string
  description: string
  coverImage: string
  coverImageId: string | null
  /** The recipe's AI-generated video, if any — carried through untouched; this editor has no UI
   * to attach/replace a video (see AIVideoGeneration.tsx), but must not silently drop it on save. */
  videoId: string | null
  categoryId: string
  difficulty: RecipeDifficulty
  prepTime: number
  cookTime: number
  servings: number
  ingredients: IngredientRow[]
  tools: ToolRow[]
  steps: RecipeStep[]
  tags: string[]
  status: "draft" | "published"
}

const PLACEHOLDER_COVER = "https://placehold.co/800x450/f5e6d3/8b4513?text=Ảnh+Bìa"
const generateId = () => Math.random().toString(36).substring(2, 11)

const DIFFICULTY_OPTIONS: { value: RecipeDifficulty; label: string; dot: string }[] = [
  { value: "easy", label: "Dễ", dot: "bg-success" },
  { value: "medium", label: "Trung bình", dot: "bg-warning" },
  { value: "hard", label: "Khó", dot: "bg-destructive" },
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

// The unit belongs to this recipe's line only (BE `RecipeIngredient.unit`, sent as
// `IngredientEmbeddedRequest.unit`); the catalog `IngredientRequest` has no `unit`, so picking one
// here never touches the shared catalog.
const INGREDIENT_UNITS = ["g", "kg", "ml", "lít", "muỗng canh", "muỗng cà phê", "cái", "quả", "lá", "nhúm", "vừa đủ"]

function IngredientRowsEditor({
  rows,
  steps,
  onAdd,
  onUpdate,
  onRemove,
}: {
  rows: IngredientRow[]
  /** when non-empty, each row shows how much of it has been assigned to steps so far */
  steps?: RecipeStep[]
  onAdd: () => void
  onUpdate: (localId: string, changes: Partial<IngredientRow>) => void
  onRemove: (localId: string) => void
}) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <p className="text-xs text-muted-foreground">Chọn từ danh mục nguyên liệu chung — đơn vị chỉ áp dụng cho công thức này.</p>
        <Button type="button" variant="outline" size="sm" onClick={onAdd}>Thêm nguyên liệu</Button>
      </div>
      {rows.map((ingredient) => {
        const used = steps && ingredient.ingredientId ? ingredientUsageAcrossSteps(ingredient.ingredientId, steps) : null
        const balanced = used === null || used === ingredient.quantity
        return (
          <div key={ingredient.localId} className="flex flex-col gap-1">
            <div className="flex items-center gap-2">
              <GripVertical className="size-4 shrink-0 text-muted-foreground" />
              <div className="flex-1">
                <CatalogPicker
                  value={ingredient.name}
                  placeholder="Tìm nguyên liệu..."
                  onSearch={async (q): Promise<CatalogOption[]> => {
                    const page = await ingredientService.list(q, { size: 8 })
                    return page.content.map((item) => ({ id: item.id, name: item.name, hint: item.unit }))
                  }}
                  // Keep a unit already picked for this line; otherwise prefill from the catalog hint if the BE sends one.
                  onSelect={(option) => onUpdate(ingredient.localId, { ingredientId: option.id, name: option.name, unit: ingredient.unit || option.hint || "" })}
                  onCreate={async (name) => {
                    const created = await ingredientService.create({ name })
                    return { id: created.id, name: created.name, hint: created.unit || undefined }
                  }}
                  createLabel={(name) => `+ Tạo nguyên liệu mới "${name}"`}
                />
              </div>
              <Input
                type="number"
                className="w-20"
                value={ingredient.quantity}
                onChange={(e) => onUpdate(ingredient.localId, { quantity: Number(e.target.value) || 0 })}
              />
              <Select value={ingredient.unit || undefined} onValueChange={(v) => onUpdate(ingredient.localId, { unit: v })}>
                <SelectTrigger className="w-28"><SelectValue placeholder="Đơn vị" /></SelectTrigger>
                <SelectContent>
                  {INGREDIENT_UNITS.map((unit) => (
                    <SelectItem key={unit} value={unit}>{unit}</SelectItem>
                  ))}
                  {ingredient.unit && !INGREDIENT_UNITS.includes(ingredient.unit) && (
                    <SelectItem value={ingredient.unit}>{ingredient.unit}</SelectItem>
                  )}
                </SelectContent>
              </Select>
              <Button type="button" variant="ghost" size="icon-sm" onClick={() => onRemove(ingredient.localId)}>
                <X className="size-4" />
              </Button>
            </div>
            <Input
              className="ml-6"
              placeholder="Ghi chú (không bắt buộc)"
              value={ingredient.note}
              onChange={(e) => onUpdate(ingredient.localId, { note: e.target.value })}
            />
            {used !== null && (
              <p className={`ml-6 text-xs ${balanced ? "text-success" : "text-destructive"}`}>
                Đã phân bổ ở các bước: {used}/{ingredient.quantity} {ingredient.unit}
                {!balanced && " — phải phân bổ đúng bằng số lượng này ở các bước bên dưới"}
              </p>
            )}
          </div>
        )
      })}
    </div>
  )
}

function ToolRowsEditor({
  rows,
  steps,
  onAdd,
  onUpdate,
  onRemove,
}: {
  rows: ToolRow[]
  /** when non-empty, flags a row if any step uses more of it than the recipe-level quantity */
  steps?: RecipeStep[]
  onAdd: () => void
  onUpdate: (localId: string, changes: Partial<ToolRow>) => void
  onRemove: (localId: string) => void
}) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex justify-end">
        <Button type="button" variant="outline" size="sm" onClick={onAdd}>Thêm dụng cụ</Button>
      </div>
      {rows.map((tool) => {
        const overusedStep =
          steps && tool.toolId ? steps.find((step) => (step.tools.find((row) => row.toolId === tool.toolId)?.quantity ?? 0) > tool.quantity) : undefined
        return (
          <div key={tool.localId} className="flex flex-col gap-1">
            <div className="flex items-center gap-2">
              <GripVertical className="size-4 shrink-0 text-muted-foreground" />
              <div className="flex-1">
                <CatalogPicker
                  value={tool.name}
                  placeholder="Tìm dụng cụ..."
                  onSearch={async (q): Promise<CatalogOption[]> => {
                    const page = await toolService.list(q, { size: 8 })
                    return page.content.map((item) => ({ id: item.id, name: item.name }))
                  }}
                  onSelect={(option) => onUpdate(tool.localId, { toolId: option.id, name: option.name })}
                  onCreate={async (name) => {
                    const created = await toolService.create({ name })
                    return { id: created.id, name: created.name }
                  }}
                  createLabel={(name) => `+ Tạo dụng cụ mới "${name}"`}
                />
              </div>
              <Input
                type="number"
                className="w-20"
                value={tool.quantity}
                onChange={(e) => onUpdate(tool.localId, { quantity: Number(e.target.value) || 0 })}
              />
              <Button type="button" variant="ghost" size="icon-sm" onClick={() => onRemove(tool.localId)}>
                <X className="size-4" />
              </Button>
            </div>
            <Input
              className="ml-6"
              placeholder="Ghi chú (không bắt buộc)"
              value={tool.note}
              onChange={(e) => onUpdate(tool.localId, { note: e.target.value })}
            />
            {overusedStep && (
              <p className="ml-6 text-xs text-destructive">
                Bước {overusedStep.stepNumber} đang dùng nhiều hơn số lượng {tool.quantity} này — giảm số lượng ở bước đó hoặc tăng số lượng ở đây.
              </p>
            )}
          </div>
        )
      })}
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
  const available = options.filter((option) => option.ingredientId && option.name)
  if (available.length === 0) {
    return <p className="text-xs text-muted-foreground">Thêm nguyên liệu ở mục "Nguyên liệu (cả công thức)" phía trên trước.</p>
  }
  return (
    <div className="flex flex-col gap-1.5">
      {available.map((option) => {
        const match = selected.find((row) => row.ingredientId === option.ingredientId)
        return (
          <div key={option.localId} className="flex items-center gap-2">
            <Checkbox checked={!!match} onCheckedChange={(checked) => onToggle(option, checked === true)} />
            <span className="flex-1 text-sm">{option.name}</span>
            {match && (
              <>
                <Input
                  type="number"
                  className="h-7 w-16"
                  value={match.quantity}
                  onChange={(e) => onQuantityChange(match.localId, Number(e.target.value) || 0)}
                />
                <span className="w-10 text-xs text-muted-foreground">{option.unit}</span>
                <Input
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
  const available = options.filter((option) => option.toolId && option.name)
  if (available.length === 0) {
    return <p className="text-xs text-muted-foreground">Thêm dụng cụ ở mục "Dụng cụ (cả công thức)" phía trên trước.</p>
  }
  return (
    <div className="flex flex-col gap-1.5">
      {available.map((option) => {
        const match = selected.find((row) => row.toolId === option.toolId)
        return (
          <div key={option.localId} className="flex items-center gap-2">
            <Checkbox checked={!!match} onCheckedChange={(checked) => onToggle(option, checked === true)} />
            <span className="flex-1 text-sm">{option.name}</span>
            {match && (
              <>
                <Input
                  type="number"
                  className="h-7 w-16"
                  value={match.quantity}
                  onChange={(e) => onQuantityChange(match.localId, Number(e.target.value) || 0)}
                />
                <Input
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
  title: "", description: "", coverImage: PLACEHOLDER_COVER, coverImageId: null, videoId: null, categoryId: "", difficulty: "easy",
  prepTime: 30, cookTime: 60, servings: 4, ingredients: [], tools: [], steps: [], tags: [], status: "draft",
}

function mapApiRecipeToForm(recipe: ApiRecipe): RecipeFormData {
  return {
    title: recipe.title,
    description: recipe.description ?? "",
    coverImage: recipe.imageUrls?.[0] ?? PLACEHOLDER_COVER,
    coverImageId: recipe.imageIds?.[0] ?? null,
    videoId: recipe.videoId ?? null,
    categoryId: recipe.categoryId ?? "",
    difficulty: recipe.difficulty ? DIFFICULTY_FROM_API[recipe.difficulty] : "easy",
    prepTime: recipe.prepTimeMinutes ?? 0,
    cookTime: recipe.cookTimeMinutes ?? 0,
    servings: recipe.servings ?? 1,
    // `ApiRecipe.ingredients[]` is `RecipeIngredientItem`: `id` is the recipe-row id (Luồng A only) —
    // the editor needs the catalog `ingredientId` (Luồng B), and the display name is `ingredientName`.
    ingredients: recipe.ingredients.map((ingredient) => ({
      localId: generateId(),
      ingredientId: ingredient.ingredientId,
      name: ingredient.ingredientName || ingredient.rawName || "",
      unit: ingredient.unit ?? "",
      quantity: ingredient.quantity ?? 0,
      note: ingredient.note ?? "",
    })),
    tools: recipe.tools.map((tool) => ({
      localId: generateId(),
      toolId: tool.toolId,
      name: tool.toolName || tool.rawName || "",
      quantity: tool.quantity ?? 1,
      note: tool.note ?? "",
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
        // Step rows: `link.id` is the step-link id and `link.recipeIngredientId`/`recipeToolId` the
        // recipe-row id — neither is used here; Luồng B re-sends the catalog `ingredientId`/`toolId`.
        ingredients: step.ingredients.map((link) => ({
          localId: generateId(),
          ingredientId: link.ingredientId,
          name: link.ingredientName || link.rawName || "",
          unit: link.unit ?? "",
          quantity: link.quantity,
          note: link.note ?? "",
        })),
        tools: step.tools.map((link) => ({
          localId: generateId(),
          toolId: link.toolId,
          name: link.toolName || link.rawName || "",
          quantity: link.quantity,
          note: link.note ?? "",
        })),
      })),
    tags: [],
    status: recipe.recipeStatus === "PUBLISHED" ? "published" : "draft",
  }
}

function toToolEmbedded(tools: ToolRow[]) {
  return tools
    .filter((tool) => tool.toolId)
    .map((tool) => ({ toolId: tool.toolId as string, quantity: tool.quantity, note: tool.note || undefined }))
}
/** [Luồng B] catalog-id refs for `RecipeRequest`. `withUnit` is for recipe-level rows only: the BE
 * (`RecipeServiceImpl.requireUnit`) rejects a recipe ingredient without `unit`, and ignores it on step rows. */
function toIngredientEmbedded(ingredients: IngredientRow[], withUnit = false) {
  return ingredients
    .filter((ingredient) => ingredient.ingredientId)
    .map((ingredient) => ({
      ingredientId: ingredient.ingredientId as string,
      quantity: ingredient.quantity,
      unit: withUnit ? ingredient.unit || undefined : undefined,
      note: ingredient.note || undefined,
    }))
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

/** How much of a recipe-level ingredient's quantity is currently assigned across all steps. */
function ingredientUsageAcrossSteps(ingredientId: string, steps: RecipeStep[]): number {
  return steps.reduce(
    (sum, step) => sum + step.ingredients.filter((ing) => ing.ingredientId === ingredientId).reduce((s, ing) => s + ing.quantity, 0),
    0,
  )
}

/**
 * The backend requires (`RecipeStepResourceHelper.validateEmbeddedRecipe`), whenever a recipe has
 * at least one step: for every recipe-level ingredient, the quantities assigned to it across all
 * steps must sum to EXACTLY the recipe's quantity for that ingredient; and no single step's tool
 * quantity may exceed the recipe's quantity for that tool. The BE rejects violations with a 400
 * (`STEP_QUANTITY_MISMATCH` / `STEP_QUANTITY_EXCEEDS_RECIPE`), and it does so for drafts too — so this
 * is checked client-side first to give a clearer message before submitting.
 */
function findAllocationError(form: RecipeFormData): string | null {
  // BE `RecipeServiceImpl.requireUnit` rejects any recipe-level ingredient without a unit.
  const missingUnit = form.ingredients.find((ingredient) => ingredient.ingredientId && !ingredient.unit.trim())
  if (missingUnit) {
    return `Nguyên liệu "${missingUnit.name}" chưa chọn đơn vị.`
  }

  if (form.steps.length === 0) return null

  for (const ingredient of form.ingredients) {
    if (!ingredient.ingredientId) continue
    const used = ingredientUsageAcrossSteps(ingredient.ingredientId, form.steps)
    if (used !== ingredient.quantity) {
      return `Nguyên liệu "${ingredient.name}" đã phân bổ ${used}${ingredient.unit} ở các bước, cần đúng ${ingredient.quantity}${ingredient.unit} (bằng số lượng ở mục "Nguyên liệu (cả công thức)").`
    }
  }

  for (const tool of form.tools) {
    if (!tool.toolId) continue
    for (const step of form.steps) {
      const used = step.tools.find((row) => row.toolId === tool.toolId)
      if (used && used.quantity > tool.quantity) {
        return `Dụng cụ "${tool.name}" ở Bước ${step.stepNumber} dùng ${used.quantity}, vượt quá số lượng ${tool.quantity} ở mục "Dụng cụ (cả công thức)".`
      }
    }
  }

  return null
}

function buildRecipeRequest(form: RecipeFormData, status: "draft" | "published"): RecipeRequest {
  return {
    categoryId: form.categoryId || undefined,
    title: form.title,
    description: form.description || undefined,
    imageIds: form.coverImageId ? [form.coverImageId] : undefined,
    videoId: form.videoId ?? undefined,
    difficulty: DIFFICULTY_TO_API[form.difficulty],
    // Optional on the BE now (prep/cook ≥ 0, servings ≥ 1) — the inputs stay, but a blank/invalid
    // servings is omitted rather than sent as 0 (which would fail `@Min(1)`).
    prepTimeMinutes: form.prepTime,
    cookTimeMinutes: form.cookTime,
    servings: form.servings >= 1 ? form.servings : undefined,
    recipeStatus: status === "published" ? ApiRecipeStatus.Published : ApiRecipeStatus.Draft,
    tools: toToolEmbedded(form.tools),
    ingredients: toIngredientEmbedded(form.ingredients, true),
    steps: form.steps.map((step) => ({
      stepNumber: step.stepNumber,
      instruction: step.description,
      durationMinutes: step.durationMinutes,
      notes: step.notes || undefined,
      recipeStepType: STEP_TYPE_TO_API[step.stepType],
      imageIds: step.imageId ? [step.imageId] : undefined,
      ingredients: toIngredientEmbedded(step.ingredients),
      tools: toToolEmbedded(step.tools),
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
  const [isDirty, setIsDirty] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [tagInput, setTagInput] = useState("")
  const [newCategoryName, setNewCategoryName] = useState("")
  const [categoryDialogOpen, setCategoryDialogOpen] = useState(false)
  const [isCreatingCategory, setIsCreatingCategory] = useState(false)
  const [categoryError, setCategoryError] = useState<string | null>(null)
  const coverInputRef = useRef<HTMLInputElement>(null)
  const stepInputRef = useRef<HTMLInputElement>(null)
  const [activeStepUploadId, setActiveStepUploadId] = useState<string | null>(null)

  useEffect(() => {
    recipeCategoryService.list(undefined, { size: 100 }).then((page) => setCategories(page.content))
  }, [])

  useEffect(() => {
    setIsDirty(false)
    setSaveError(null)
    if (!id) {
      setForm(INITIAL_FORM)
      return
    }
    setIsLoadingRecipe(true)
    recipeApiService
      .get(id)
      .then((recipe) => setForm(mapApiRecipeToForm(recipe)))
      .finally(() => setIsLoadingRecipe(false))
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
    patch({ ingredients: [...form.ingredients, { localId: generateId(), ingredientId: null, name: "", unit: "", quantity: 1, note: "" }] })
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
        ingredients: step.ingredients.filter((ing) => !removed || ing.ingredientId !== removed.ingredientId),
      })),
    })
  }

  function addTool() {
    patch({ tools: [...form.tools, { localId: generateId(), toolId: null, name: "", quantity: 1, note: "" }] })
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
        tools: step.tools.filter((tool) => !removed || tool.toolId !== removed.toolId),
      })),
    })
  }

  function addStep() {
    patch({
      steps: [
        ...form.steps,
        { id: generateId(), stepNumber: form.steps.length + 1, title: "", description: "", durationMinutes: 5, notes: "", stepType: "preparation", image: null, imageId: null, ingredients: [], tools: [] },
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
          { localId: generateId(), ingredientId: option.ingredientId, name: option.name, unit: option.unit, quantity: option.quantity || 1, note: "" },
        ],
      })
    } else {
      updateStep(stepId, { ingredients: step.ingredients.filter((ing) => ing.ingredientId !== option.ingredientId) })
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
        tools: [...step.tools, { localId: generateId(), toolId: option.toolId, name: option.name, quantity: option.quantity || 1, note: "" }],
      })
    } else {
      updateStep(stepId, { tools: step.tools.filter((tool) => tool.toolId !== option.toolId) })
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
    patch({ steps: remaining })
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

  function addTag(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== "Enter") return
    event.preventDefault()
    const value = tagInput.trim()
    if (!value || form.tags.length >= 10 || form.tags.includes(value)) return
    patch({ tags: [...form.tags, value] })
    setTagInput("")
  }
  function removeTag(tag: string) {
    patch({ tags: form.tags.filter((t) => t !== tag) })
  }

  async function handleCoverImageChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ""
    if (!file) return
    const media = await mediaService.uploadImage(file)
    patch({ coverImage: media.url, coverImageId: media.id })
  }

  async function handleStepImageChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ""
    const stepId = activeStepUploadId
    setActiveStepUploadId(null)
    if (!file || !stepId) return
    const media = await mediaService.uploadImage(file)
    updateStep(stepId, { image: media.url, imageId: media.id })
  }

  function triggerStepImageUpload(stepId: string) {
    setActiveStepUploadId(stepId)
    stepInputRef.current?.click()
  }

  async function handleSave(status: "draft" | "published") {
    setSaveError(null)
    const allocationError = findAllocationError(form)
    if (allocationError) {
      setSaveError(allocationError)
      return
    }
    setIsSaving(true)
    try {
      // Once there are steps, prepTime/cookTime are derived from their durationMinutes (see
      // computeTimesFromSteps) rather than whatever was last typed into the now-disabled inputs.
      const effectiveForm = form.steps.length > 0 ? { ...form, ...computeTimesFromSteps(form.steps) } : form
      const payload = buildRecipeRequest(effectiveForm, status)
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

  const derivedTimes = useMemo(() => computeTimesFromSteps(form.steps), [form.steps])
  const hasSteps = form.steps.length > 0
  const displayPrepTime = hasSteps ? derivedTimes.prepTime : form.prepTime
  const displayCookTime = hasSteps ? derivedTimes.cookTime : form.cookTime
  const totalTime = displayPrepTime + displayCookTime

  return (
    <div className="flex flex-col gap-6 pb-20">
      <div className="sticky top-0 z-10 -mx-4 flex items-center gap-3 border-b bg-background/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6">
        <Button variant="ghost" size="sm" onClick={() => navigate(ROUTES.BAKERSTAFF.recipes)}>
          <ArrowLeft className="size-4" /> Quay lại
        </Button>
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <Input
            value={form.title}
            onChange={(e) => patch({ title: e.target.value })}
            placeholder="Tên công thức..."
            className="h-auto border-none px-0 text-lg font-semibold shadow-none focus-visible:ring-0"
          />
          {isDirty && <span className="size-2 shrink-0 rounded-full bg-warning" title="Chưa lưu" />}
        </div>
        <Button variant="outline" disabled={isSaving} onClick={() => handleSave("draft")}>Lưu nháp</Button>
        <Button disabled={isSaving} onClick={() => handleSave("published")}>Đăng công thức</Button>
      </div>

      {saveError && <p className="text-sm text-destructive">{saveError}</p>}

      {isLoadingRecipe ? (
        <div className="flex flex-col gap-6">
          <Skeleton className="h-4 w-48" />
          <Card>
            <CardHeader className="font-semibold">Thông tin cơ bản</CardHeader>
            <CardContent className="grid gap-4 xl:grid-cols-[300px_1fr]">
              <Skeleton className="aspect-video w-full rounded-lg" />
              <div className="grid gap-4">
                <div className="grid gap-2">
                  <Skeleton className="h-4 w-16" />
                  <Skeleton className="h-20 w-full" />
                </div>
                <div className="grid gap-2">
                  <Skeleton className="h-4 w-20" />
                  <Skeleton className="h-9 w-full" />
                </div>
                <div className="grid gap-2">
                  <Skeleton className="h-4 w-16" />
                  <div className="flex gap-4">
                    <Skeleton className="h-5 w-16" />
                    <Skeleton className="h-5 w-20" />
                    <Skeleton className="h-5 w-16" />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <Skeleton className="h-9 w-full" />
                  <Skeleton className="h-9 w-full" />
                  <Skeleton className="h-9 w-full" />
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="font-semibold">Nguyên liệu (cả công thức)</CardHeader>
            <CardContent className="flex flex-col gap-2">
              <Skeleton className="h-9 w-full" />
              <Skeleton className="h-9 w-full" />
              <Skeleton className="h-9 w-2/3" />
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="font-semibold">Dụng cụ (cả công thức)</CardHeader>
            <CardContent className="flex flex-col gap-2">
              <Skeleton className="h-9 w-full" />
              <Skeleton className="h-9 w-2/3" />
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="font-semibold">Các bước</CardHeader>
            <CardContent className="flex flex-col gap-4">
              {Array.from({ length: 2 }).map((_, i) => (
                <Card key={i}>
                  <CardContent className="flex flex-col gap-3 pt-6">
                    <Skeleton className="h-5 w-20" />
                    <Skeleton className="h-16 w-full" />
                    <div className="grid gap-3 sm:grid-cols-2">
                      <Skeleton className="h-9 w-full" />
                      <Skeleton className="h-9 w-full" />
                    </div>
                  </CardContent>
                </Card>
              ))}
            </CardContent>
          </Card>
        </div>
      ) : (
        <>
      <div className="text-sm text-muted-foreground">Tổng thời gian ước tính: {totalTime} phút</div>

      <Card>
        <CardHeader className="font-semibold">Thông tin cơ bản</CardHeader>
        <CardContent className="grid gap-4 xl:grid-cols-[300px_1fr]">
          <div className="group relative aspect-video overflow-hidden rounded-lg border">
            <img src={form.coverImage} alt="Ảnh bìa" className="size-full object-cover" />
            <div className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 transition-opacity group-hover:opacity-100">
              <Button type="button" size="sm" variant="secondary" onClick={() => coverInputRef.current?.click()}>
                <Camera className="size-4" /> Thay ảnh bìa
              </Button>
            </div>
            <input ref={coverInputRef} type="file" accept="image/*" className="hidden" onChange={handleCoverImageChange} />
          </div>
          <div className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="r-desc">Mô tả</Label>
              <Textarea id="r-desc" rows={3} value={form.description} onChange={(e) => patch({ description: e.target.value })} />
            </div>
            <div className="grid gap-2">
              <Label>Danh mục*</Label>
              <div className="flex gap-2">
                <Select value={form.categoryId} onValueChange={(v) => patch({ categoryId: v })}>
                  <SelectTrigger className="w-full"><SelectValue placeholder="Chọn danh mục" /></SelectTrigger>
                  <SelectContent>
                    {categories.map((cat) => (
                      <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Dialog open={categoryDialogOpen} onOpenChange={setCategoryDialogOpen}>
                  <DialogTrigger asChild>
                    <Button type="button" variant="outline" size="icon">
                      <Plus className="size-4" />
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Tạo danh mục mới</DialogTitle>
                    </DialogHeader>
                    {categoryError && <p className="text-sm text-destructive">{categoryError}</p>}
                    <Input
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
              <Label>Độ khó</Label>
              <RadioGroup
                className="flex gap-4"
                value={form.difficulty}
                onValueChange={(v) => patch({ difficulty: v as RecipeDifficulty })}
              >
                {DIFFICULTY_OPTIONS.map((opt) => (
                  <label key={opt.value} className="flex items-center gap-2 text-sm">
                    <RadioGroupItem value={opt.value} />
                    <span className={`size-2 rounded-full ${opt.dot}`} />
                    {opt.label}
                  </label>
                ))}
              </RadioGroup>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="grid gap-2">
                <Label htmlFor="r-prep">Chuẩn bị (phút){hasSteps && " — tự động từ bước sơ chế"}</Label>
                <Input
                  id="r-prep"
                  type="number"
                  disabled={hasSteps}
                  value={displayPrepTime}
                  onChange={(e) => patch({ prepTime: Number(e.target.value) || 0 })}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="r-cook">Nấu (phút){hasSteps && " — tự động từ bước nấu"}</Label>
                <Input
                  id="r-cook"
                  type="number"
                  disabled={hasSteps}
                  value={displayCookTime}
                  onChange={(e) => patch({ cookTime: Number(e.target.value) || 0 })}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="r-servings">Khẩu phần (người)</Label>
                <Input id="r-servings" type="number" value={form.servings} onChange={(e) => patch({ servings: Number(e.target.value) || 0 })} />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="font-semibold">Nguyên liệu (cả công thức)</CardHeader>
        <CardContent>
          <IngredientRowsEditor rows={form.ingredients} steps={form.steps} onAdd={addIngredient} onUpdate={updateIngredient} onRemove={removeIngredient} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="font-semibold">Dụng cụ (cả công thức)</CardHeader>
        <CardContent>
          <ToolRowsEditor rows={form.tools} steps={form.steps} onAdd={addTool} onUpdate={updateTool} onRemove={removeTool} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between font-semibold">
          Các bước
          <Button type="button" variant="outline" size="sm" onClick={addStep}>Thêm bước</Button>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {form.steps.map((step, index) => (
            <Card key={step.id}>
              <CardHeader className="flex flex-row items-center justify-between">
                <Badge variant="secondary">Bước {step.stepNumber}</Badge>
                <div className="flex items-center gap-1">
                  <Button type="button" variant="ghost" size="icon-sm" disabled={index === 0} onClick={() => moveStep(step.id, -1)}>
                    <ArrowUp className="size-4" />
                  </Button>
                  <Button type="button" variant="ghost" size="icon-sm" disabled={index === form.steps.length - 1} onClick={() => moveStep(step.id, 1)}>
                    <ArrowDown className="size-4" />
                  </Button>
                  <Button type="button" variant="ghost" size="icon-sm" onClick={() => removeStep(step.id)}>
                    <X className="size-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="flex flex-col gap-3">
                <Textarea
                  rows={3}
                  placeholder="Hướng dẫn bước này..."
                  value={step.description}
                  onChange={(e) => updateStep(step.id, { description: e.target.value })}
                />
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="grid gap-2">
                    <Label>Loại bước</Label>
                    <RadioGroup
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
                    <Label>Thời gian (phút)</Label>
                    <Input
                      type="number"
                      min={0}
                      value={step.durationMinutes}
                      onChange={(e) => updateStep(step.id, { durationMinutes: Number(e.target.value) || 0 })}
                    />
                  </div>
                </div>
                <div className="grid gap-2">
                  <Label>Ghi chú (tuỳ chọn)</Label>
                  <Textarea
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
                    <div className="absolute inset-0 flex items-center justify-center gap-2 bg-black/50 opacity-0 transition-opacity group-hover:opacity-100">
                      <Button type="button" size="sm" variant="secondary" onClick={() => triggerStepImageUpload(step.id)}>Thay</Button>
                      <Button type="button" size="sm" variant="secondary" onClick={() => updateStep(step.id, { image: null, imageId: null })}>Xóa</Button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => triggerStepImageUpload(step.id)}
                    className="flex aspect-4/3 w-full max-w-xs items-center justify-center rounded-lg border border-dashed text-sm text-muted-foreground"
                  >
                    <Camera className="mr-2 size-4" /> Thêm ảnh
                  </button>
                )}
              </CardContent>
            </Card>
          ))}
          <input ref={stepInputRef} type="file" accept="image/*" className="hidden" onChange={handleStepImageChange} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="font-semibold">Tags</CardHeader>
        <CardContent className="flex flex-col gap-3">
          <div className="flex flex-wrap gap-2">
            {form.tags.map((tag) => (
              <Badge key={tag} variant="secondary" className="gap-1">
                {tag}
                <button type="button" onClick={() => removeTag(tag)}>
                  <X className="size-3" />
                </button>
              </Badge>
            ))}
          </div>
          <Input
            placeholder="Nhập tag và nhấn Enter..."
            value={tagInput}
            onChange={(e) => setTagInput(e.target.value)}
            onKeyDown={addTag}
            disabled={form.tags.length >= 10}
          />
          <p className="text-xs text-muted-foreground">Tags chưa được lưu — backend chưa hỗ trợ.</p>
        </CardContent>
      </Card>
        </>
      )}
    </div>
  )
}
