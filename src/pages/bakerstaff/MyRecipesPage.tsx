import { useEffect, useMemo, useState } from "react"
import { RecipeImportDialog } from "./RecipeImportDialog"
import { ChefHat, Clock, FileSpreadsheet, Heart, MessageCircle, MoreHorizontal, Star, Users } from "lucide-react"
import { useNavigate } from "react-router-dom"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ROUTES } from "@/config/routes"
import { useAuth } from "@/hooks/useAuth"
import { recipeApiService } from "@/services/recipeApiService"
import { recipeCategoryService } from "@/services/recipeCategoryService"
import { recipeCommentService } from "@/services/recipeCommentService"
import { fetchAllPages } from "@/services/pageParams"
import { apiDifficultyToUi, RECIPE_PLACEHOLDER_IMAGE } from "@/lib/recipeAdapters"
import { RATING_STAR_CLASS, STATUS_TONE_CLASS } from "@/lib/statusStyles"
import { ApiRecipeDifficulty, ApiRecipeStatus } from "@/types"

// ─── INTERFACES ───
type RecipeDifficulty = "easy" | "medium" | "hard"
type RecipeStatus = "draft" | "published" | "hidden" | "personal"
interface Recipe {
  id: string
  title: string
  description: string
  coverImage: string
  category: string
  difficulty: RecipeDifficulty
  prepTime: number
  cookTime: number
  servings: number
  status: RecipeStatus
  // "likeCount" approximates bookmarks (the backend has no separate "like" feature).
  likeCount: number
  commentCount: number
  averageRating: number
  totalSteps: number
  createdAt: string
  updatedAt: string
}

const DIFFICULTY_LABEL = { easy: "Dễ", medium: "Trung bình", hard: "Khó" } as const
const DIFFICULTY_CLASS = {
  easy: "bg-success/10 text-success border-success/30",
  medium: "bg-warning/10 text-warning border-warning/30",
  hard: "bg-destructive/10 text-destructive border-destructive/30",
} as const

const STATUS_TABS: { value: RecipeStatus | "all"; label: string }[] = [
  { value: "all", label: "Tất cả" },
  { value: "published", label: "Đã đăng" },
  { value: "draft", label: "Nháp" },
  { value: "hidden", label: "Ẩn" },
  { value: "personal", label: "Cá nhân" },
]
const STATUS_BADGE_CLASS: Record<RecipeStatus, string> = {
  published: STATUS_TONE_CLASS.success,
  draft: STATUS_TONE_CLASS.neutral,
  hidden: STATUS_TONE_CLASS.warning,
  personal: STATUS_TONE_CLASS.info,
}
const STATUS_LABEL: Record<RecipeStatus, string> = { published: "Đã đăng", draft: "Nháp", hidden: "Ẩn", personal: "Cá nhân" }

// Typed on `ApiRecipeStatus` so a future BE status fails the build here instead of silently rendering blank.
const API_TO_UI_STATUS: Record<ApiRecipeStatus, RecipeStatus> = { DRAFT: "draft", PUBLISHED: "published", HIDDEN: "hidden", PERSONAL: "personal" }

export default function MyRecipesPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [recipes, setRecipes] = useState<Recipe[]>([])
  const [statusTab, setStatusTab] = useState<RecipeStatus | "all">("all")
  const [deleteTarget, setDeleteTarget] = useState<Recipe | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [importOpen, setImportOpen] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    if (!user) return
    let cancelled = false
    setIsLoading(true)

    Promise.all([
      fetchAllPages((params) => recipeApiService.search({ userId: user.id, ...params })),
      recipeCategoryService.list(undefined, { size: 100 }),
    ])
      .then(async ([allRecipes, categoryPage]) => {
        if (cancelled) return
        const categoryNames = new Map(categoryPage.content.map((c) => [c.id, c.name]))
        const mapped = await Promise.all(
          allRecipes.map(async (recipe) => {
            const commentPage = await recipeCommentService.listByRecipe(recipe.id)
            const result: Recipe = {
              id: recipe.id,
              title: recipe.title,
              description: recipe.description ?? "",
              coverImage: recipe.imageUrls?.[0] ?? RECIPE_PLACEHOLDER_IMAGE,
              category: categoryNames.get(recipe.categoryId ?? "") ?? "",
              difficulty: apiDifficultyToUi(recipe.difficulty),
              prepTime: recipe.prepTimeMinutes ?? 0,
              cookTime: recipe.cookTimeMinutes ?? 0,
              servings: recipe.servings ?? 0,
              status: API_TO_UI_STATUS[recipe.recipeStatus ?? "DRAFT"] ?? "draft",
              likeCount: recipe.bookmarkCount ?? 0,
              commentCount: commentPage.totalElements,
              averageRating: recipe.averageRating ?? 0,
              totalSteps: recipe.steps.length,
              createdAt: recipe.createdAt,
              updatedAt: recipe.createdAt,
            }
            return result
          }),
        )
        if (!cancelled) setRecipes(mapped)
      })
      .catch(() => {
        if (!cancelled) setError("Không thể tải danh sách công thức. Vui lòng thử lại.")
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [user, reloadKey])

  async function handleToggleStatus(recipe: Recipe) {
    setError(null)
    try {
      const full = await recipeApiService.get(recipe.id)
      const nextStatus = full.recipeStatus === "PUBLISHED" ? ApiRecipeStatus.Hidden : ApiRecipeStatus.Published
      await recipeApiService.update(recipe.id, {
        categoryId: full.categoryId,
        title: full.title,
        description: full.description,
        videoId: full.videoId,
        imageIds: full.imageIds,
        difficulty: full.difficulty ?? ApiRecipeDifficulty.Easy,
        prepTimeMinutes: full.prepTimeMinutes ?? 0,
        cookTimeMinutes: full.cookTimeMinutes ?? 0,
        servings: full.servings ?? 1,
        recipeStatus: nextStatus,
        // `full.tools`/`.ingredients` are link-shaped — `tool.toolId`/`ingredient.ingredientId` are the
        // catalog refs to round-trip; `tool.id`/`ingredient.id` are this link row's own id, not the catalog id.
        tools: full.tools.map((tool) => ({ toolId: tool.toolId, quantity: tool.quantity ?? 1, note: tool.note })),
        ingredients: full.ingredients.map((ingredient) => ({
          ingredientId: ingredient.ingredientId,
          quantity: ingredient.quantity ?? 0,
          note: ingredient.note,
        })),
        steps: full.steps.map((step) => ({
          stepNumber: step.stepNumber,
          instruction: step.instruction,
          durationMinutes: step.durationMinutes ?? 0,
          notes: step.notes,
          recipeStepType: step.recipeStepType,
          imageIds: step.imageIds,
          // Must round-trip these too — the backend requires every recipe-level ingredient's
          // quantity to sum exactly across steps (RecipeStepResourceHelper.validateEmbeddedRecipe);
          // omitting them makes every step look like it uses nothing, which fails that check.
          ingredients: step.ingredients.map((link) => ({ ingredientId: link.ingredientId, quantity: link.quantity, note: link.note })),
          tools: step.tools.map((link) => ({ toolId: link.toolId, quantity: link.quantity, note: link.note })),
        })),
      })
      setRecipes((current) =>
        current.map((item) =>
          item.id === recipe.id ? { ...item, status: nextStatus === ApiRecipeStatus.Published ? "published" : "hidden" } : item,
        ),
      )
    } catch {
      setError("Không thể cập nhật trạng thái công thức. Vui lòng thử lại.")
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return
    setError(null)
    try {
      await recipeApiService.remove(deleteTarget.id)
      setRecipes((current) => current.filter((item) => item.id !== deleteTarget.id))
    } catch {
      setError("Không thể xóa công thức. Vui lòng thử lại.")
    } finally {
      setDeleteTarget(null)
    }
  }

  const published = recipes.filter((r) => r.status === "published")
  const draft = recipes.filter((r) => r.status === "draft")
  const avgRating = published.length
    ? published.reduce((sum, r) => sum + r.averageRating, 0) / published.length
    : 0

  const filteredRecipes = useMemo(
    () => (statusTab === "all" ? recipes : recipes.filter((r) => r.status === statusTab)),
    [statusTab, recipes]
  )

  return (
    <div className="flex flex-col gap-6">
      {error && <p className="text-sm text-destructive">{error}</p>}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Công thức của tôi</h1>
          {isLoading ? (
            <Skeleton className="mt-2 h-4 w-64" />
          ) : (
            <div className="mt-2 flex items-center gap-4 text-sm text-muted-foreground">
              <span>{recipes.length} tổng</span>
              <span>{published.length} đã đăng</span>
              <span>{draft.length} nháp</span>
              {published.length > 0 && (
                <span className="flex items-center gap-1">
                  <Star className={`size-3.5 ${RATING_STAR_CLASS}`} /> {avgRating.toFixed(1)} trung bình
                </span>
              )}
            </div>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => setImportOpen(true)}>
            <FileSpreadsheet className="size-4" /> Import Excel
          </Button>
          <Button onClick={() => navigate(ROUTES.BAKERSTAFF.recipeCreate)}>Tạo công thức</Button>
        </div>
      </div>

      <RecipeImportDialog open={importOpen} onOpenChange={setImportOpen} onImported={() => setReloadKey((key) => key + 1)} />

      <Tabs value={statusTab} onValueChange={(v) => setStatusTab(v as RecipeStatus | "all")}>
        <TabsList>
          {STATUS_TABS.map((tab) => (
            <TabsTrigger key={tab.value} value={tab.value}>{tab.label}</TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Card key={i} className="overflow-hidden py-0">
              <Skeleton className="aspect-[16/9] w-full rounded-none" />
              <CardContent className="flex flex-col gap-2 p-4">
                <div className="flex items-center gap-2">
                  <Skeleton className="h-5 w-16 rounded-full" />
                  <Skeleton className="h-5 w-20 rounded-full" />
                </div>
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-3 w-full" />
                <Skeleton className="h-3 w-5/6" />
                <div className="flex items-center gap-3">
                  <Skeleton className="h-3 w-14" />
                  <Skeleton className="h-3 w-14" />
                  <Skeleton className="h-3 w-10" />
                </div>
              </CardContent>
              <div className="flex items-center justify-between border-t px-4 py-3">
                <Skeleton className="h-5 w-14 rounded-full" />
                <div className="flex items-center gap-1">
                  <Skeleton className="h-8 w-12" />
                  <Skeleton className="h-8 w-12" />
                </div>
              </div>
            </Card>
          ))}
        </div>
      ) : filteredRecipes.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-20 text-center">
          <ChefHat className="size-10 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">Bạn chưa có công thức nào</p>
          <Button onClick={() => navigate(ROUTES.BAKERSTAFF.recipeCreate)}>Tạo công thức đầu tiên</Button>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredRecipes.map((recipe) => (
            <Card key={recipe.id} className="overflow-hidden py-0">
              <img src={recipe.coverImage} alt={recipe.title} className="aspect-[16/9] w-full rounded-none object-cover" />
              <CardContent className="flex flex-col gap-2 p-4">
                <div className="flex items-center gap-2">
                  <Badge variant="outline">{recipe.category}</Badge>
                  <Badge variant="outline" className={DIFFICULTY_CLASS[recipe.difficulty]}>{DIFFICULTY_LABEL[recipe.difficulty]}</Badge>
                </div>
                <p className="line-clamp-1 font-semibold">{recipe.title}</p>
                <p className="line-clamp-2 text-sm text-muted-foreground">{recipe.description}</p>
                <div className="flex items-center gap-3 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1"><Clock className="size-3" /> {recipe.prepTime + recipe.cookTime} phút</span>
                  <span className="flex items-center gap-1"><Users className="size-3" /> {recipe.servings} người</span>
                  <span>{recipe.totalSteps} bước</span>
                </div>
                <div className="flex items-center gap-3 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1"><Heart className="size-3" /> {recipe.likeCount}</span>
                  <span className="flex items-center gap-1"><MessageCircle className="size-3" /> {recipe.commentCount}</span>
                  <span className="flex items-center gap-1"><Star className="size-3" /> {recipe.averageRating > 0 ? recipe.averageRating.toFixed(1) : "-"}</span>
                </div>
              </CardContent>
              <div className="flex items-center justify-between border-t px-4 py-3">
                <Badge className={STATUS_BADGE_CLASS[recipe.status]}>{STATUS_LABEL[recipe.status]}</Badge>
                <div className="flex items-center gap-1">
                  <Button variant="outline" size="sm" onClick={() => navigate(ROUTES.BAKERSTAFF.recipeDetail(recipe.id))}>Xem</Button>
                  <Button variant="outline" size="sm" onClick={() => navigate(ROUTES.BAKERSTAFF.recipeEdit(recipe.id))}>Sửa</Button>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="icon-sm"><MoreHorizontal className="size-4" /></Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => handleToggleStatus(recipe)}>
                        {recipe.status === "published" ? "Ẩn" : "Đăng"}
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem variant="destructive" onClick={() => setDeleteTarget(recipe)}>Xóa</DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xóa {deleteTarget?.title}?</AlertDialogTitle>
            <AlertDialogDescription>Không thể hoàn tác.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Hủy</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete}>Xóa</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
