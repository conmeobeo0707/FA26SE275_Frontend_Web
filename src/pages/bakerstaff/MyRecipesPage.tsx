import { useMemo, useState } from "react"
import { ChefHat, Eye, Heart, MessageCircle, MoreHorizontal, Star, Users } from "lucide-react"
import { useNavigate } from "react-router-dom"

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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ROUTES } from "@/config/routes"

// ─── INTERFACES ───
type RecipeDifficulty = "easy" | "medium" | "hard"
type RecipeStatus = "draft" | "published" | "hidden"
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
  viewCount: number
  likeCount: number
  commentCount: number
  averageRating: number
  totalSteps: number
  createdAt: string
  updatedAt: string
}

const PLACEHOLDER_IMG = "https://placehold.co/400x260/f5e6d3/8b4513?text=Recipe"
const DIFFICULTY_LABEL = { easy: "Dễ", medium: "Trung bình", hard: "Khó" } as const
const DIFFICULTY_CLASS = {
  easy: "bg-green-500/10 text-green-600 border-green-500/30",
  medium: "bg-amber-500/10 text-amber-600 border-amber-500/30",
  hard: "bg-red-500/10 text-red-600 border-red-500/30",
} as const

// ─── MOCK DATA ───
const MOCK_RECIPES: Recipe[] = [
  { id: "1", title: "Bánh Mì Baguette Giòn", description: "Bánh mì Pháp giòn với vỏ vàng óng, ruột xốp mềm.", coverImage: PLACEHOLDER_IMG, category: "Bánh mì", difficulty: "medium", prepTime: 60, cookTime: 30, servings: 4, status: "published", viewCount: 1245, likeCount: 89, commentCount: 23, averageRating: 4.5, totalSteps: 8, createdAt: "2026-09-01", updatedAt: "2026-09-15" },
  { id: "2", title: "Bánh Kem Dâu Tây", description: "Bánh kem xốp với kem tươi và dâu tây tươi.", coverImage: PLACEHOLDER_IMG, category: "Bánh kem", difficulty: "hard", prepTime: 90, cookTime: 45, servings: 8, status: "published", viewCount: 867, likeCount: 124, commentCount: 45, averageRating: 4.8, totalSteps: 12, createdAt: "2026-09-10", updatedAt: "2026-10-01" },
  { id: "3", title: "Cookies Socola Chip", description: "Cookies mềm tan chảy với mảnh socola đắng.", coverImage: PLACEHOLDER_IMG, category: "Bánh quy", difficulty: "easy", prepTime: 20, cookTime: 15, servings: 24, status: "draft", viewCount: 0, likeCount: 0, commentCount: 0, averageRating: 0, totalSteps: 5, createdAt: "2026-10-05", updatedAt: "2026-10-08" },
  { id: "4", title: "Croissant Bơ", description: "Croissant nhiều lớp bơ thơm ngon.", coverImage: PLACEHOLDER_IMG, category: "Bánh mì", difficulty: "hard", prepTime: 120, cookTime: 20, servings: 12, status: "hidden", viewCount: 320, likeCount: 45, commentCount: 8, averageRating: 4.2, totalSteps: 15, createdAt: "2026-08-20", updatedAt: "2026-09-30" },
]
// TODO: const { data: MOCK_RECIPES = [] } = useQuery({ queryKey: ['my-recipes', status], queryFn: () => api.get('/bakerstaff/recipes/my') })

const STATUS_TABS: { value: RecipeStatus | "all"; label: string }[] = [
  { value: "all", label: "Tất cả" },
  { value: "published", label: "Đã đăng" },
  { value: "draft", label: "Nháp" },
  { value: "hidden", label: "Ẩn" },
]
const STATUS_BADGE_CLASS: Record<RecipeStatus, string> = {
  published: "bg-green-500/10 text-green-600 border border-green-500/30",
  draft: "bg-gray-500/10 text-gray-600 border border-gray-500/30",
  hidden: "bg-amber-500/10 text-amber-600 border border-amber-500/30",
}
const STATUS_LABEL: Record<RecipeStatus, string> = { published: "Đã đăng", draft: "Nháp", hidden: "Ẩn" }

export default function MyRecipesPage() {
  const navigate = useNavigate()
  const [statusTab, setStatusTab] = useState<RecipeStatus | "all">("all")
  const [deleteTarget, setDeleteTarget] = useState<Recipe | null>(null)

  const published = MOCK_RECIPES.filter((r) => r.status === "published")
  const draft = MOCK_RECIPES.filter((r) => r.status === "draft")
  const avgRating = published.length
    ? published.reduce((sum, r) => sum + r.averageRating, 0) / published.length
    : 0

  const filteredRecipes = useMemo(
    () => (statusTab === "all" ? MOCK_RECIPES : MOCK_RECIPES.filter((r) => r.status === statusTab)),
    [statusTab]
  )

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Công thức của tôi</h1>
          <div className="mt-2 flex items-center gap-4 text-sm text-muted-foreground">
            <span>{MOCK_RECIPES.length} tổng</span>
            <span>{published.length} đã đăng</span>
            <span>{draft.length} nháp</span>
            {published.length > 0 && <span>⭐ {avgRating.toFixed(1)} trung bình</span>}
          </div>
        </div>
        <Button onClick={() => navigate(ROUTES.BAKERSTAFF.recipeCreate)}>Tạo công thức</Button>
      </div>

      <Tabs value={statusTab} onValueChange={(v) => setStatusTab(v as RecipeStatus | "all")}>
        <TabsList>
          {STATUS_TABS.map((tab) => (
            <TabsTrigger key={tab.value} value={tab.value}>{tab.label}</TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {filteredRecipes.length === 0 ? (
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
                  <span>⏱ {recipe.prepTime + recipe.cookTime} phút</span>
                  <span className="flex items-center gap-1"><Users className="size-3" /> {recipe.servings} người</span>
                  <span>{recipe.totalSteps} bước</span>
                </div>
                <div className="flex items-center gap-3 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1"><Eye className="size-3" /> {recipe.viewCount}</span>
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
                      <DropdownMenuItem>{recipe.status === "published" ? "Ẩn" : "Đăng"}</DropdownMenuItem>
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
            <AlertDialogAction onClick={() => setDeleteTarget(null)}>Xóa</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
