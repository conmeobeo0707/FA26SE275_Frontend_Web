import { rowRef } from "@/lib/recipeRequest"
import {
  ApiRecipeDifficulty,
  ApiRecipeStepType,
  CatalogStatus,
  type ApiRecipe,
  type ApiRecipeStatus,
  type IngredientEmbeddedRequest,
  type RecipeRequest,
  type ToolEmbeddedRequest,
} from "@/types"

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
export interface IngredientRow {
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
export interface ToolRow { localId: string; ref: string; toolId: string | null; name: string; quantity: number; note: string; unpublished?: boolean }
export type StepType = "preparation" | "cooking"
export interface RecipeStep {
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
export type RecipeDifficulty = "easy" | "medium" | "hard"
export interface RecipeFormData {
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

export const generateId = () => Math.random().toString(36).substring(2, 11)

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

export const INITIAL_FORM: RecipeFormData = {
  title: "", description: "", coverImage: "", coverImageId: null, extraImageIds: [], videoId: null, videoUrl: "", categoryId: "", difficulty: "easy",
  prepTime: 30, cookTime: 60, servings: 4, ingredients: [], tools: [], steps: [], originalStatus: null,
}

export function mapApiRecipeToForm(recipe: ApiRecipe): RecipeFormData {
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
export function computeTimesFromSteps(steps: RecipeStep[]): { prepTime: number; cookTime: number } {
  let prepTime = 0
  let cookTime = 0
  for (const step of steps) {
    if (step.stepType === "preparation") prepTime += step.durationMinutes
    else cookTime += step.durationMinutes
  }
  return { prepTime, cookTime }
}

/** How much of a recipe-level ingredient's quantity (row `ref`) is currently assigned across all steps. */
export function ingredientUsageAcrossSteps(ref: string, steps: RecipeStep[]): number {
  return steps.reduce(
    (sum, step) => sum + step.ingredients.filter((ing) => ing.ref === ref).reduce((s, ing) => s + ing.quantity, 0),
    0,
  )
}

/**
 * Once a recipe has steps, each recipe-level ingredient quantity is the sum of its step quantities — the BE
 * (`RecipeStepResourceHelper.validateEmbeddedRecipe`) requires them to match exactly, so deriving it removes
 * any chance of a mismatch. The BE adds exact decimals, so the float sum (0.1 + 0.2 = 0.30000000000000004) is
 * rounded back to the 3 decimals it keeps; `findFormError` refuses step quantities with more than that.
 * With no steps the BE has no such rule and the typed quantity is kept.
 */
export function withIngredientTotalsFromSteps(form: RecipeFormData): RecipeFormData {
  if (form.steps.length === 0) return form
  return {
    ...form,
    ingredients: form.ingredients.map((row) => ({ ...row, quantity: roundQuantity(ingredientUsageAcrossSteps(row.ref, form.steps)) })),
  }
}

/** Rounds to the 3 decimals the BE keeps for ingredient quantities, so float sums like 0.1 + 0.2 become 0.3. */
export function roundQuantity(value: number): number {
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
export function findFormError(form: RecipeFormData): string | null {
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
      if (roundQuantity(row.quantity) !== row.quantity) return `Nguyên liệu "${row.name}": số lượng chỉ nhận tối đa 3 số lẻ.`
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
    for (const row of step.ingredients) {
      if (roundQuantity(row.quantity) !== row.quantity) {
        return `Bước ${step.stepNumber}: số lượng "${row.name}" chỉ nhận tối đa 3 số lẻ.`
      }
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

export function buildRecipeRequest(form: RecipeFormData, status: ApiRecipeStatus): RecipeRequest {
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
