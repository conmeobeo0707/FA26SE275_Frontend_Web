import { useEffect, useState } from "react"
import { ArrowLeft, Heart, Users } from "lucide-react"
import { useNavigate, useParams } from "react-router-dom"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { ROUTES } from "@/config/routes"
import { recipeApiService } from "@/services/recipeApiService"
import { recipeBookmarkService } from "@/services/recipeBookmarkService"
import { recipeCategoryService } from "@/services/recipeCategoryService"
import { recipeCommentService } from "@/services/recipeCommentService"
import { recipeRatingService } from "@/services/recipeRatingService"
import { apiDifficultyToUi, RECIPE_PLACEHOLDER_IMAGE } from "@/lib/recipeAdapters"
import { ApiRecipeStatus, type ApiRecipe, type ApiRecipeComment, type ApiRecipeRating } from "@/types"

// recipeRatingService only exposes raw per-user scores — sampling a page
// (rather than every score) keeps the average/breakdown approximate for
// recipes with very many ratings; see Recipes group adapters for the same
// approach elsewhere.
const RATING_SAMPLE_SIZE = 200

const DIFFICULTY_LABEL = { easy: "Dễ", medium: "Trung bình", hard: "Khó" } as const
type UiStatus = "draft" | "published" | "hidden"
const STATUS_LABEL: Record<UiStatus, string> = { draft: "Nháp", published: "Đã đăng", hidden: "Ẩn" }
const STATUS_BADGE_CLASS: Record<UiStatus, string> = {
  draft: "bg-gray-500/10 text-gray-600 border border-gray-500/30",
  published: "bg-green-500/10 text-green-600 border border-green-500/30",
  hidden: "bg-amber-500/10 text-amber-600 border border-amber-500/30",
}
const API_TO_UI_STATUS: Record<string, UiStatus> = { DRAFT: "draft", PUBLISHED: "published", HIDDEN: "hidden" }

const PAGE_SIZE = 5

function Stars({ rating }: { rating: number }) {
  return (
    <span className="text-amber-500">
      {"★".repeat(Math.round(rating))}
      {"☆".repeat(5 - Math.round(rating))}
    </span>
  )
}

export default function RecipeDetailPage() {
  const navigate = useNavigate()
  const { id } = useParams<{ id: string }>()

  const [recipe, setRecipe] = useState<ApiRecipe | null>(null)
  const [categoryName, setCategoryName] = useState<string | null>(null)
  const [bookmarkCount, setBookmarkCount] = useState(0)
  const [topComments, setTopComments] = useState<ApiRecipeComment[]>([])
  const [repliesByParentId, setRepliesByParentId] = useState<Record<string, ApiRecipeComment>>({})
  const [ratings, setRatings] = useState<ApiRecipeRating[]>([])
  const [ratingTotal, setRatingTotal] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  const [toggleStatusOpen, setToggleStatusOpen] = useState(false)
  const [replyOpenFor, setReplyOpenFor] = useState<string | null>(null)
  const [replyText, setReplyText] = useState("")
  const [commentsShown, setCommentsShown] = useState(PAGE_SIZE)
  const [reviewsShown, setReviewsShown] = useState(PAGE_SIZE)

  useEffect(() => {
    if (!id) return
    let cancelled = false
    setIsLoading(true)

    recipeApiService
      .get(id)
      .then(async (found) => {
        if (cancelled) return
        setRecipe(found)

        const [commentPage, ratingPage, bookmarkPage, category] = await Promise.all([
          recipeCommentService.listByRecipe(id, undefined, { size: 200 }),
          recipeRatingService.listByRecipe(id, undefined, { size: RATING_SAMPLE_SIZE }),
          recipeBookmarkService.listByRecipe(id),
          found.categoryId ? recipeCategoryService.get(found.categoryId).catch(() => null) : null,
        ])
        if (cancelled) return

        const topLevel: ApiRecipeComment[] = []
        const replies: Record<string, ApiRecipeComment> = {}
        for (const comment of commentPage.content) {
          if (comment.parentId) replies[comment.parentId] = comment
          else topLevel.push(comment)
        }
        setTopComments(topLevel)
        setRepliesByParentId(replies)
        setRatings(ratingPage.content)
        setRatingTotal(ratingPage.totalElements)
        setBookmarkCount(bookmarkPage.totalElements)
        setCategoryName(category?.name ?? null)
      })
      .catch(() => {
        if (!cancelled) setError("Không thể tải công thức. Vui lòng thử lại.")
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [id])

  async function handleReply(comment: ApiRecipeComment) {
    if (!replyText.trim()) return
    try {
      const reply = await recipeCommentService.create({
        recipeId: comment.recipeId,
        content: replyText,
        parentId: comment.id,
      })
      setRepliesByParentId((current) => ({ ...current, [comment.id]: reply }))
      setReplyText("")
      setReplyOpenFor(null)
    } catch {
      setError("Không thể gửi phản hồi. Vui lòng thử lại.")
    }
  }

  async function handleConfirmToggleStatus() {
    if (!recipe) return
    setError(null)
    try {
      const nextStatus = recipe.recipeStatus === "PUBLISHED" ? ApiRecipeStatus.Hidden : ApiRecipeStatus.Published
      const updated = await recipeApiService.update(recipe.id, {
        categoryId: recipe.categoryId,
        title: recipe.title,
        description: recipe.description,
        videoId: recipe.videoId,
        imageIds: recipe.imageIds,
        difficulty: recipe.difficulty,
        prepTimeMinutes: recipe.prepTimeMinutes,
        cookTimeMinutes: recipe.cookTimeMinutes,
        servings: recipe.servings,
        recipeStatus: nextStatus,
        tools: recipe.tools.map((tool) => ({ name: tool.name })),
        ingredients: recipe.ingredients.map((ingredient) => ({
          name: ingredient.name,
          unit: ingredient.unit,
          quantity: ingredient.quantity,
        })),
        steps: recipe.steps.map((step) => ({
          stepNumber: step.stepNumber,
          instruction: step.instruction,
          imageIds: step.imageIds,
        })),
      })
      setRecipe(updated)
    } catch {
      setError("Không thể cập nhật trạng thái công thức. Vui lòng thử lại.")
    } finally {
      setToggleStatusOpen(false)
    }
  }

  if (isLoading) return null

  if (!recipe) {
    return (
      <div className="py-16 text-center">
        <p className="text-sm text-muted-foreground">{error ?? "Không tìm thấy công thức."}</p>
        <Button variant="link" onClick={() => navigate(ROUTES.BAKERSTAFF.recipes)}>
          Công thức của tôi
        </Button>
      </div>
    )
  }

  const status = API_TO_UI_STATUS[recipe.recipeStatus ?? "DRAFT"] ?? "draft"
  const nextStatus: UiStatus = status === "published" ? "hidden" : "published"
  const durationMinutes = (recipe.prepTimeMinutes ?? 0) + (recipe.cookTimeMinutes ?? 0)
  const averageRating = ratings.length > 0 ? ratings.reduce((sum, r) => sum + r.score, 0) / ratings.length : 0
  const ratingBreakdown = ([5, 4, 3, 2, 1] as const).map((star) => {
    const count = ratings.filter((r) => Math.round(r.score) === star).length
    return { star, count, percentage: ratings.length > 0 ? (count / ratings.length) * 100 : 0 }
  })
  const steps = recipe.steps.slice().sort((a, b) => a.stepNumber - b.stepNumber)

  return (
    <div className="flex flex-col gap-6">
      {error && <p className="text-sm text-destructive">{error}</p>}
      <div className="flex items-center justify-between">
        <Button variant="ghost" size="sm" onClick={() => navigate(ROUTES.BAKERSTAFF.recipes)}>
          <ArrowLeft className="size-4" /> Công thức của tôi
        </Button>
        <div className="flex items-center gap-2">
          <Badge className={STATUS_BADGE_CLASS[status]}>{STATUS_LABEL[status]}</Badge>
          <Button variant="outline" size="sm" onClick={() => navigate(ROUTES.BAKERSTAFF.recipeEdit(recipe.id))}>Sửa</Button>
          <Button variant="outline" size="sm" onClick={() => setToggleStatusOpen(true)}>
            {status === "published" ? "Ẩn" : "Đăng"}
          </Button>
        </div>
      </div>

      <div className="flex flex-col gap-4">
        <img src={recipe.imageUrls?.[0] ?? RECIPE_PLACEHOLDER_IMAGE} alt={recipe.title} className="max-h-80 w-full rounded-lg object-cover" />
        <div>
          <h1 className="text-2xl font-semibold">{recipe.title}</h1>
          <p className="mt-1 text-muted-foreground">{recipe.description}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {categoryName && <Badge variant="outline">{categoryName}</Badge>}
          <Badge variant="outline">{DIFFICULTY_LABEL[apiDifficultyToUi(recipe.difficulty)]}</Badge>
          {durationMinutes > 0 && <span className="text-sm text-muted-foreground">⏱ {durationMinutes} phút</span>}
          {recipe.servings !== undefined && (
            <span className="flex items-center gap-1 text-sm text-muted-foreground"><Users className="size-3" /> {recipe.servings} người</span>
          )}
        </div>
        <div className="flex items-center gap-4 text-sm text-muted-foreground">
          <span className="flex items-center gap-1"><Heart className="size-4" /> {bookmarkCount}</span>
          <span className="flex items-center gap-1"><Stars rating={averageRating} /> {averageRating.toFixed(1)} ({ratingTotal} đánh giá)</span>
        </div>
      </div>

      <Tabs defaultValue="guide">
        <TabsList>
          <TabsTrigger value="guide">Hướng dẫn</TabsTrigger>
          <TabsTrigger value="comments">Bình luận ({topComments.length})</TabsTrigger>
          <TabsTrigger value="reviews">Đánh giá ({ratingTotal})</TabsTrigger>
        </TabsList>

        <TabsContent value="guide" className="grid gap-4 pt-4 lg:grid-cols-[300px_1fr]">
          <Card>
            <CardContent className="flex flex-col gap-2 pt-6">
              <h2 className="font-semibold">Nguyên liệu</h2>
              <ul className="flex flex-col gap-1 text-sm">
                {recipe.ingredients.map((ing) => (
                  <li key={ing.id}>
                    • {ing.quantity} {ing.unit} {ing.name}
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          <div className="flex flex-col gap-4">
            {steps.map((step) => (
              <Card key={step.id}>
                <CardContent className="flex flex-col gap-3 pt-6">
                  <div className="flex items-center gap-3">
                    <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
                      {step.stepNumber}
                    </span>
                    <h3 className="font-semibold">Bước {step.stepNumber}</h3>
                  </div>
                  <p className="text-sm text-muted-foreground">{step.instruction}</p>
                  {step.imageUrls?.[0] && (
                    <img src={step.imageUrls[0]} alt={`Bước ${step.stepNumber}`} className="aspect-4/3 w-full max-w-md rounded object-cover" />
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="comments" className="flex flex-col gap-4 pt-4">
          {topComments.length === 0 && <p className="text-sm text-muted-foreground">Chưa có bình luận.</p>}
          {topComments.slice(0, commentsShown).map((comment) => {
            const reply = repliesByParentId[comment.id]
            return (
              <div key={comment.id}>
                <div className="flex items-start gap-3">
                  <Avatar size="sm">
                    <AvatarImage src={comment.user?.avatar_url} alt={comment.user?.full_name ?? "Người dùng"} />
                    <AvatarFallback>{(comment.user?.full_name ?? "U").charAt(0).toUpperCase()}</AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between">
                      <p className="font-bold">{comment.user?.full_name ?? `Người dùng ${comment.userId}`}</p>
                      <span className="text-xs text-muted-foreground">{new Date(comment.createdAt).toLocaleString("vi-VN")}</span>
                    </div>
                    <p className="text-sm">{comment.content}</p>
                    {!reply && (
                      <div className="mt-1 flex gap-3 text-xs text-muted-foreground">
                        <button onClick={() => setReplyOpenFor(replyOpenFor === comment.id ? null : comment.id)}>Trả lời</button>
                      </div>
                    )}

                    {replyOpenFor === comment.id && (
                      <div className="mt-2 flex flex-col gap-2">
                        <Textarea rows={2} value={replyText} onChange={(e) => setReplyText(e.target.value)} placeholder="Viết phản hồi..." />
                        <Button size="sm" className="w-fit" onClick={() => handleReply(comment)}>Gửi</Button>
                      </div>
                    )}

                    {reply && (
                      <div className="mt-3 ml-10">
                        <div className="flex items-center justify-between">
                          <p className="font-bold">Bạn</p>
                          <span className="text-xs text-muted-foreground">{new Date(reply.createdAt).toLocaleString("vi-VN")}</span>
                        </div>
                        <p className="text-sm">{reply.content}</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
          {topComments.length > commentsShown && (
            <Button variant="outline" className="w-fit" onClick={() => setCommentsShown((n) => n + PAGE_SIZE)}>Tải thêm</Button>
          )}
        </TabsContent>

        <TabsContent value="reviews" className="flex flex-col gap-4 pt-4">
          <Card>
            <CardContent className="flex items-center gap-6 pt-6">
              <div className="text-center">
                <p className="text-4xl font-bold">{averageRating.toFixed(1)}</p>
                <Stars rating={averageRating} />
                <p className="text-sm text-muted-foreground">({ratingTotal} đánh giá)</p>
              </div>
              <div className="flex-1 space-y-1">
                {ratingBreakdown.map((row) => (
                  <div key={row.star} className="flex items-center gap-2 text-sm">
                    <span className="w-8">⭐{row.star}</span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                      <div className="h-full bg-amber-500" style={{ width: `${row.percentage}%` }} />
                    </div>
                    <span className="w-8 text-right text-muted-foreground">{row.count}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Ratings are score-only on the backend — there is no review text
              or reviewer display name attached to them. */}
          {ratings.slice(0, reviewsShown).map((rating) => (
            <div key={rating.id} className="flex items-center justify-between text-sm">
              <p className="font-medium">Người dùng {rating.customerId}</p>
              <Stars rating={rating.score} />
            </div>
          ))}
          {ratings.length > reviewsShown && (
            <Button variant="outline" className="w-fit" onClick={() => setReviewsShown((n) => n + PAGE_SIZE)}>Tải thêm</Button>
          )}
        </TabsContent>
      </Tabs>

      <AlertDialog open={toggleStatusOpen} onOpenChange={setToggleStatusOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{nextStatus === "hidden" ? "Ẩn công thức này?" : "Đăng công thức này?"}</AlertDialogTitle>
            <AlertDialogDescription>
              {nextStatus === "hidden" ? "Người dùng khác sẽ không còn thấy công thức này." : "Công thức sẽ hiển thị công khai trở lại."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Hủy</AlertDialogCancel>
            <AlertDialogAction onClick={handleConfirmToggleStatus}>Xác nhận</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
