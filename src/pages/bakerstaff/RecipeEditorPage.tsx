import { useEffect, useMemo, useRef, useState, type ChangeEvent, type KeyboardEvent } from "react"
import { ArrowLeft, ArrowDown, ArrowUp, Camera, GripVertical, Sparkles, X } from "lucide-react"
import { useNavigate, useParams } from "react-router-dom"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { ROUTES } from "@/config/routes"
import { mediaService } from "@/services/mediaService"
import { recipeApiService } from "@/services/recipeApiService"
import { recipeCategoryService } from "@/services/recipeCategoryService"
import { ApiRecipeDifficulty, ApiRecipeStatus, type ApiRecipe, type RecipeCategory, type RecipeRequest } from "@/types"

// ─── INTERFACES ───
// `note` (ingredient), and `title`/`videoUrl`/`duration` (step) have no home
// on the backend's RecipeRequest DTO — they stay as local-only editor state
// and are not sent on save (see buildRecipeRequest below), same as `tags`.
interface Ingredient { id: string; name: string; quantity: number; unit: string; note: string }
interface RecipeStep { id: string; stepNumber: number; title: string; description: string; image: string | null; imageId: string | null; videoUrl: string | null; duration: number | null }
type RecipeDifficulty = "easy" | "medium" | "hard"
interface RecipeFormData {
  title: string
  description: string
  coverImage: string
  coverImageId: string | null
  categoryId: string
  difficulty: RecipeDifficulty
  prepTime: number
  cookTime: number
  servings: number
  ingredients: Ingredient[]
  steps: RecipeStep[]
  tags: string[]
  status: "draft" | "published"
}

const PLACEHOLDER_COVER = "https://placehold.co/800x450/f5e6d3/8b4513?text=Ảnh+Bìa"
const INGREDIENT_UNITS = ["g", "kg", "ml", "lít", "muỗng canh", "muỗng cà phê", "cái", "quả", "lá", "nhúm", "vừa đủ"]
const generateId = () => Math.random().toString(36).substring(2, 11)

const DIFFICULTY_OPTIONS: { value: RecipeDifficulty; label: string; dot: string }[] = [
  { value: "easy", label: "Dễ", dot: "bg-green-500" },
  { value: "medium", label: "Trung bình", dot: "bg-amber-500" },
  { value: "hard", label: "Khó", dot: "bg-red-500" },
]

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

const INITIAL_FORM: RecipeFormData = {
  title: "", description: "", coverImage: PLACEHOLDER_COVER, coverImageId: null, categoryId: "", difficulty: "easy",
  prepTime: 30, cookTime: 60, servings: 4, ingredients: [], steps: [], tags: [], status: "draft",
}

function mapApiRecipeToForm(recipe: ApiRecipe): RecipeFormData {
  return {
    title: recipe.title,
    description: recipe.description ?? "",
    coverImage: recipe.imageUrls?.[0] ?? PLACEHOLDER_COVER,
    coverImageId: recipe.imageIds?.[0] ?? null,
    categoryId: recipe.categoryId ?? "",
    difficulty: recipe.difficulty ? DIFFICULTY_FROM_API[recipe.difficulty] : "easy",
    prepTime: recipe.prepTimeMinutes ?? 0,
    cookTime: recipe.cookTimeMinutes ?? 0,
    servings: recipe.servings ?? 1,
    ingredients: recipe.ingredients.map((ingredient) => ({
      id: ingredient.id,
      name: ingredient.name,
      quantity: ingredient.quantity,
      unit: ingredient.unit,
      note: "",
    })),
    steps: recipe.steps
      .slice()
      .sort((a, b) => a.stepNumber - b.stepNumber)
      .map((step) => ({
        id: step.id,
        stepNumber: step.stepNumber,
        title: "",
        description: step.instruction,
        image: step.imageUrls?.[0] ?? null,
        imageId: step.imageIds?.[0] ?? null,
        videoUrl: null,
        duration: null,
      })),
    tags: [],
    status: recipe.recipeStatus === "PUBLISHED" ? "published" : "draft",
  }
}

function buildRecipeRequest(form: RecipeFormData, status: "draft" | "published"): RecipeRequest {
  return {
    categoryId: form.categoryId || undefined,
    title: form.title,
    description: form.description || undefined,
    imageIds: form.coverImageId ? [form.coverImageId] : undefined,
    difficulty: DIFFICULTY_TO_API[form.difficulty],
    prepTimeMinutes: form.prepTime,
    cookTimeMinutes: form.cookTime,
    servings: form.servings,
    recipeStatus: status === "published" ? ApiRecipeStatus.Published : ApiRecipeStatus.Draft,
    tools: [],
    ingredients: form.ingredients.map((ingredient) => ({
      name: ingredient.name,
      unit: ingredient.unit,
      quantity: ingredient.quantity,
    })),
    steps: form.steps.map((step) => ({
      stepNumber: step.stepNumber,
      instruction: step.description,
      imageIds: step.imageId ? [step.imageId] : undefined,
    })),
  }
}

export default function RecipeEditorPage() {
  const navigate = useNavigate()
  const { id } = useParams<{ id: string }>()
  const isEdit = !!id

  const [form, setForm] = useState<RecipeFormData>(INITIAL_FORM)
  const [categories, setCategories] = useState<RecipeCategory[]>([])
  const [isDirty, setIsDirty] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [tagInput, setTagInput] = useState("")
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
    recipeApiService.get(id).then((recipe) => setForm(mapApiRecipeToForm(recipe)))
  }, [id])

  function patch(partial: Partial<RecipeFormData>) {
    setForm((f) => ({ ...f, ...partial }))
    setIsDirty(true)
  }

  function addIngredient() {
    patch({ ingredients: [...form.ingredients, { id: generateId(), name: "", quantity: 0, unit: "g", note: "" }] })
  }
  function updateIngredient(id: string, changes: Partial<Ingredient>) {
    patch({ ingredients: form.ingredients.map((ing) => (ing.id === id ? { ...ing, ...changes } : ing)) })
  }
  function removeIngredient(id: string) {
    patch({ ingredients: form.ingredients.filter((ing) => ing.id !== id) })
  }

  function addStep() {
    patch({ steps: [...form.steps, { id: generateId(), stepNumber: form.steps.length + 1, title: "", description: "", image: null, imageId: null, videoUrl: null, duration: null }] })
  }
  function updateStep(id: string, changes: Partial<RecipeStep>) {
    patch({ steps: form.steps.map((step) => (step.id === id ? { ...step, ...changes } : step)) })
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
    setIsSaving(true)
    setSaveError(null)
    try {
      const payload = buildRecipeRequest(form, status)
      const saved = isEdit && id ? await recipeApiService.update(id, payload) : await recipeApiService.create(payload)
      setIsDirty(false)
      navigate(ROUTES.BAKERSTAFF.recipeDetail(saved.id))
    } catch {
      setSaveError("Failed to save recipe. Please try again.")
    } finally {
      setIsSaving(false)
    }
  }

  const totalTime = useMemo(() => form.prepTime + form.cookTime, [form.prepTime, form.cookTime])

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
          {isDirty && <span className="size-2 shrink-0 rounded-full bg-orange-500" title="Chưa lưu" />}
        </div>
        <Button variant="outline" disabled={isSaving} onClick={() => handleSave("draft")}>Lưu nháp</Button>
        <Button disabled={isSaving} onClick={() => handleSave("published")}>Đăng công thức</Button>
      </div>

      {saveError && <p className="text-sm text-destructive">{saveError}</p>}
      <div className="text-sm text-muted-foreground">Tổng thời gian ước tính: {totalTime} phút</div>

      <Card>
        <CardHeader className="font-semibold">Thông tin cơ bản</CardHeader>
        <CardContent className="grid gap-4 xl:grid-cols-[300px_1fr]">
          <div className="group relative aspect-video overflow-hidden rounded-lg border">
            <img src={form.coverImage} alt="Cover" className="size-full object-cover" />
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
              <Select value={form.categoryId} onValueChange={(v) => patch({ categoryId: v })}>
                <SelectTrigger className="w-full"><SelectValue placeholder="Chọn danh mục" /></SelectTrigger>
                <SelectContent>
                  {categories.map((cat) => (
                    <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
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
                <Label htmlFor="r-prep">Chuẩn bị (phút)</Label>
                <Input id="r-prep" type="number" value={form.prepTime} onChange={(e) => patch({ prepTime: Number(e.target.value) || 0 })} />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="r-cook">Nấu (phút)</Label>
                <Input id="r-cook" type="number" value={form.cookTime} onChange={(e) => patch({ cookTime: Number(e.target.value) || 0 })} />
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
        <CardHeader className="flex flex-row items-center justify-between font-semibold">
          Nguyên liệu
          <Button type="button" variant="outline" size="sm" onClick={addIngredient}>Thêm nguyên liệu</Button>
        </CardHeader>
        <CardContent className="flex flex-col gap-2">
          {form.ingredients.map((ingredient) => (
            <div key={ingredient.id} className="flex items-center gap-2">
              <GripVertical className="size-4 shrink-0 text-muted-foreground" />
              <Input
                className="flex-1"
                placeholder="Tên nguyên liệu"
                value={ingredient.name}
                onChange={(e) => updateIngredient(ingredient.id, { name: e.target.value })}
              />
              <Input
                type="number"
                className="w-20"
                value={ingredient.quantity}
                onChange={(e) => updateIngredient(ingredient.id, { quantity: Number(e.target.value) || 0 })}
              />
              <Select value={ingredient.unit} onValueChange={(v) => updateIngredient(ingredient.id, { unit: v })}>
                <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {INGREDIENT_UNITS.map((unit) => (
                    <SelectItem key={unit} value={unit}>{unit}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Input
                className="w-40"
                placeholder="Ghi chú"
                value={ingredient.note}
                onChange={(e) => updateIngredient(ingredient.id, { note: e.target.value })}
              />
              <Button type="button" variant="ghost" size="icon-sm" onClick={() => removeIngredient(ingredient.id)}>
                <X className="size-4" />
              </Button>
            </div>
          ))}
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
                <Input
                  placeholder="Tên bước..."
                  value={step.title}
                  onChange={(e) => updateStep(step.id, { title: e.target.value })}
                />
                <Textarea
                  rows={3}
                  value={step.description}
                  onChange={(e) => updateStep(step.id, { description: e.target.value })}
                />
                <div className="grid gap-3 sm:grid-cols-2">
                  {step.image ? (
                    <div className="group relative aspect-4/3 overflow-hidden rounded-lg border">
                      <img src={step.image} alt={step.title} className="size-full object-cover" />
                      <div className="absolute inset-0 flex items-center justify-center gap-2 bg-black/50 opacity-0 transition-opacity group-hover:opacity-100">
                        <Button type="button" size="sm" variant="secondary" onClick={() => triggerStepImageUpload(step.id)}>Thay</Button>
                        <Button type="button" size="sm" variant="secondary" onClick={() => updateStep(step.id, { image: null, imageId: null })}>Xóa</Button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => triggerStepImageUpload(step.id)}
                      className="flex aspect-4/3 items-center justify-center rounded-lg border border-dashed text-sm text-muted-foreground"
                    >
                      <Camera className="mr-2 size-4" /> Thêm ảnh
                    </button>
                  )}
                  <div className="flex flex-col gap-3">
                    <Input
                      placeholder="Link YouTube..."
                      value={step.videoUrl ?? ""}
                      onChange={(e) => updateStep(step.id, { videoUrl: e.target.value || null })}
                    />
                    <div className="flex items-center gap-2">
                      <Input
                        type="number"
                        className="w-24"
                        value={step.duration ?? ""}
                        onChange={(e) => updateStep(step.id, { duration: e.target.value ? Number(e.target.value) : null })}
                      />
                      <span className="text-sm text-muted-foreground">phút</span>
                    </div>
                  </div>
                </div>
                <div className="flex justify-end">
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <span className="inline-block">
                          <Button type="button" variant="outline" size="sm" disabled className="pointer-events-none">
                            <Sparkles className="size-4" /> Tạo video AI
                          </Button>
                        </span>
                      </TooltipTrigger>
                      <TooltipContent>Tính năng AI tạo video đang phát triển. Sắp có!</TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </div>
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
          <p className="text-xs text-muted-foreground">Tags aren&apos;t saved yet — not supported by the backend.</p>
        </CardContent>
      </Card>
    </div>
  )
}
