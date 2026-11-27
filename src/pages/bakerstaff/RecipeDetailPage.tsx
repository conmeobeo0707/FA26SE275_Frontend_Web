import { useEffect, useState } from "react"
import { ArrowLeft, Clock, Heart, PlayCircle, Star, Users, VideoOff } from "lucide-react"
import { useNavigate, useParams } from "react-router-dom"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { ROUTES } from "@/config/routes"
import { recipeApiService } from "@/services/recipeApiService"
import { recipeCategoryService } from "@/services/recipeCategoryService"
import { recipeCommentService } from "@/services/recipeCommentService"
import { recipeRatingService } from "@/services/recipeRatingService"
import { fetchAllPages } from "@/services/pageParams"
import { apiDifficultyToUi, RECIPE_PLACEHOLDER_IMAGE } from "@/lib/recipeAdapters"
import { formatDateTime } from "@/lib/format"
import { RATING_STAR_CLASS, STATUS_TONE_CLASS } from "@/lib/statusStyles"
import { ApiRecipeDifficulty, ApiRecipeStatus, type ApiRecipe, type ApiRecipeComment, type ApiRecipeRating } from "@/types"

// `recipe.averageRating`/`.ratingCount` (server-computed) are the source of truth for the headline
// numbers. recipeRatingService only exposes raw per-user scores, so every rating is still fetched
// (paginated in full) just to draw the 1-5 star distribution breakdown and the ratings list below it.

const DIFFICULTY_LABEL = { easy: "Dễ", medium: "Trung bình", hard: "Khó" } as const
type UiStatus = "draft" | "published" | "hidden" | "personal"
const STATUS_LABEL: Record<UiStatus, string> = { draft: "Nháp", published: "Đã đăng", hidden: "Ẩn", personal: "Cá nhân" }
const STATUS_BADGE_CLASS: Record<UiStatus, string> = {
  draft: STATUS_TONE_CLASS.neutral,
  published: STATUS_TONE_CLASS.success,
  hidden: STATUS_TONE_CLASS.warning,
  personal: STATUS_TONE_CLASS.info,
}
const API_TO_UI_STATUS: Record<ApiRecipeStatus, UiStatus> = { DRAFT: "draft", PUBLISHED: "published", HIDDEN: "hidden", PERSONAL: "personal" }

const PAGE_SIZE = 5

function Stars({ rating }: { rating: number }) {
  const rounded = Math.round(rating)
  return (
    <span className="inline-flex items-center gap-0.5">
      {Array.from({ length: 5 }).map((_, i) => (
        <Star key={i} className={`size-3.5 ${i < rounded ? RATING_STAR_CLASS : "text-muted-foreground"}`} />
      ))}
    </span>
  )
}

export default function RecipeDetailPage() {
  const navigate = useNavigate()
  const { id } = useParams<{ id: string }>()

  const [recipe, setRecipe] = useState<ApiRecipe | null>(null)
  const [categoryName, setCategoryName] = useState<string | null>(null)
  const [topComments, setTopComments] = useState<ApiRecipeComment[]>([])
  const [repliesByParentId, setRepliesByParentId] = useState<Record<string, ApiRecipeComment[]>>({})
  const [ratings, setRatings] = useState<ApiRecipeRating[]>([])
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

        const [allComments, allRatings, category] = await Promise.all([
          fetchAllPages((params) => recipeCommentService.listByRecipe(id, undefined, params)),
          fetchAllPages((params) => recipeRatingService.listByRecipe(id, undefined, params)),
          found.categoryId ? recipeCategoryService.get(found.categoryId).catch(() => null) : null,
        ])
        if (cancelled) return

        const topLevel: ApiRecipeComment[] = []
        const replies: Record<string, ApiRecipeComment[]> = {}
        for (const comment of allComments) {
          if (comment.parentId) (replies[comment.parentId] ??= []).push(comment)
          else topLevel.push(comment)
        }
        for (const parentId in replies) {
          replies[parentId].sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())
        }
        setTopComments(topLevel)
        setRepliesByParentId(replies)
        setRatings(allRatings)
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
      setRepliesByParentId((current) => ({ ...current, [comment.id]: [...(current[comment.id] ?? []), reply] }))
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
        difficulty: recipe.difficulty ?? ApiRecipeDifficulty.Easy,
        prepTimeMinutes: recipe.prepTimeMinutes ?? 0,
        cookTimeMinutes: recipe.cookTimeMinutes ?? 0,
        servings: recipe.servings ?? 1,
        recipeStatus: nextStatus,
        // `recipe.tools`/`.ingredients` are link-shaped — `tool.toolId`/`ingredient.ingredientId` are the
        // catalog refs to round-trip; `tool.id`/`ingredient.id` are this link row's own id, not the catalog id.
        tools: recipe.tools.map((tool) => ({ toolId: tool.toolId, quantity: tool.quantity ?? 1, note: tool.note })),
        ingredients: recipe.ingredients.map((ingredient) => ({
          ingredientId: ingredient.ingredientId,
          quantity: ingredient.quantity ?? 0,
          note: ingredient.note,
        })),
        steps: recipe.steps.map((step) => ({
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
      setRecipe(updated)
    } catch {
      setError("Không thể cập nhật trạng thái công thức. Vui lòng thử lại.")
    } finally {
      setToggleStatusOpen(false)
    }
  }

  if (isLoading) {
    return (
      <div className="flex flex-col gap-6">
        <div className="flex items-center justify-between">
          <Skeleton className="h-8 w-32" />
          <div className="flex items-center gap-2">
            <Skeleton className="h-5 w-16 rounded-full" />
            <Skeleton className="h-8 w-14" />
            <Skeleton className="h-8 w-14" />
          </div>
        </div>

        <Skeleton className="h-64 w-full rounded-xl lg:h-80" />

        <Card>
          <CardContent className="flex flex-col gap-3 pt-6">
            <div>
              <Skeleton className="h-7 w-2/3" />
              <Skeleton className="mt-2 h-4 w-full max-w-2xl" />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Skeleton className="h-5 w-20 rounded-full" />
              <Skeleton className="h-5 w-16 rounded-full" />
              <Skeleton className="h-4 w-16" />
              <Skeleton className="h-4 w-16" />
            </div>
            <div className="flex items-center gap-4 border-t pt-3">
              <Skeleton className="h-4 w-10" />
              <Skeleton className="h-4 w-28" />
            </div>
          </CardContent>
        </Card>

        <div className="flex gap-2 border-b pb-px">
          <Skeleton className="h-8 w-20" />
          <Skeleton className="h-8 w-28" />
          <Skeleton className="h-8 w-24" />
        </div>

        <Skeleton className="h-64 w-full rounded-xl sm:h-96" />

        <div className="grid gap-4 lg:grid-cols-[300px_1fr]">
          <div className="flex flex-col gap-4">
            <Card>
              <CardContent className="flex flex-col gap-2 pt-6">
                <Skeleton className="h-5 w-24" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-5/6" />
                <Skeleton className="h-4 w-2/3" />
              </CardContent>
            </Card>
            <Card>
              <CardContent className="flex flex-col gap-2 pt-6">
                <Skeleton className="h-5 w-20" />
                <Skeleton className="h-4 w-3/4" />
              </CardContent>
            </Card>
          </div>
          <div className="flex flex-col gap-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <Card key={i}>
                <CardContent className="flex flex-col gap-3 pt-6">
                  <div className="flex items-center gap-3">
                    <Skeleton className="size-7 shrink-0 rounded-full" />
                    <Skeleton className="h-4 w-20" />
                  </div>
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-4/5" />
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </div>
    )
  }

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
  const bookmarkCount = recipe.bookmarkCount ?? 0
  const ratingTotal = recipe.ratingCount ?? ratings.length
  const averageRating = recipe.averageRating ?? (ratings.length > 0 ? ratings.reduce((sum, r) => sum + r.score, 0) / ratings.length : 0)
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

      <img
        src={recipe.imageUrls?.[0] ?? RECIPE_PLACEHOLDER_IMAGE}
        alt={recipe.title}
        className="h-64 w-full rounded-xl object-cover lg:h-80"
      />

      <Card>
        <CardContent className="flex flex-col gap-3 pt-6">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">{recipe.title}</h1>
            <p className="mt-1 text-muted-foreground">{recipe.description}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {categoryName && <Badge variant="outline">{categoryName}</Badge>}
            <Badge variant="outline">{DIFFICULTY_LABEL[apiDifficultyToUi(recipe.difficulty)]}</Badge>
            {durationMinutes > 0 && (
              <span className="flex items-center gap-1 text-sm text-muted-foreground"><Clock className="size-3.5" /> {durationMinutes} phút</span>
            )}
            {recipe.servings != null && (
              <span className="flex items-center gap-1 text-sm text-muted-foreground"><Users className="size-3" /> {recipe.servings} người</span>
            )}
          </div>
          <div className="flex items-center gap-4 border-t pt-3 text-sm text-muted-foreground">
            <span className="flex items-center gap-1"><Heart className="size-4" /> {bookmarkCount}</span>
            <span className="flex items-center gap-1"><Stars rating={averageRating} /> {averageRating.toFixed(1)} ({ratingTotal} đánh giá)</span>
            {recipe.videoUrl && (
              <span className="flex items-center gap-1"><PlayCircle className="size-4" /> Có video hướng dẫn</span>
            )}
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="guide">
        <TabsList>
          <TabsTrigger value="guide">Hướng dẫn</TabsTrigger>
          <TabsTrigger value="comments">Bình luận ({topComments.length})</TabsTrigger>
          <TabsTrigger value="reviews">Đánh giá ({ratingTotal})</TabsTrigger>
        </TabsList>

        <TabsContent value="guide" className="flex flex-col gap-4 pt-4">
          <div className="h-64 overflow-hidden rounded-xl bg-black sm:h-96">
            {recipe.videoUrl ? (
              <video src={recipe.videoUrl} controls className="size-full object-cover" />
            ) : (
              <div className="flex size-full flex-col items-center justify-center gap-2 bg-muted text-muted-foreground">
                <VideoOff className="size-8" />
                <p className="text-sm">Chưa có video</p>
              </div>
            )}
          </div>

          <div className="grid gap-4 lg:grid-cols-[300px_1fr]">
            <div className="flex flex-col gap-4">
            <Card>
              <CardContent className="flex flex-col gap-2 pt-6">
                <h2 className="font-semibold">Nguyên liệu</h2>
                <ul className="flex flex-col gap-1 text-sm">
                  {recipe.ingredients.map((ing) => (
                    <li key={ing.id}>
                      • {ing.quantity} {ing.unit} {ing.ingredientName || ing.rawName}
                      {ing.note && <span className="text-muted-foreground italic"> — {ing.note}</span>}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="flex flex-col gap-2 pt-6">
                <h2 className="font-semibold">Dụng cụ</h2>
                {recipe.tools.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Không có dụng cụ nào.</p>
                ) : (
                  <ul className="flex flex-col gap-1 text-sm">
                    {recipe.tools.map((tool) => (
                      <li key={tool.id}>
                        • {tool.toolName || tool.rawName}
                        {tool.quantity !== undefined && tool.quantity !== 1 ? ` (x${tool.quantity})` : ""}
                        {tool.note && <span className="text-muted-foreground italic"> — {tool.note}</span>}
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          </div>

          <div className="flex flex-col gap-4">
            {steps.map((step) => (
              <Card key={step.id}>
                <CardContent className="flex flex-col gap-3 pt-6">
                  <div className="flex items-center gap-3">
                    <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
                      {step.stepNumber}
                    </span>
                    <h3 className="font-semibold">Bước {step.stepNumber}</h3>
                    {(step.durationMinutes ?? 0) > 0 && (
                      <span className="flex items-center gap-1 text-xs text-muted-foreground"><Clock className="size-3" /> {step.durationMinutes} phút</span>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground">{step.instruction}</p>
                  {step.notes && <p className="text-sm italic text-muted-foreground">Ghi chú: {step.notes}</p>}
                  {step.imageUrls?.[0] && (
                    <img src={step.imageUrls[0]} alt={`Bước ${step.stepNumber}`} className="aspect-4/3 w-full max-w-md rounded object-cover" />
                  )}
                  {(step.ingredients.length > 0 || step.tools.length > 0) && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {step.ingredients.map((link) => (
                        <Badge key={link.id} variant="outline" title={link.note}>
                          {link.quantity} {link.unit} {link.ingredientName || link.rawName}
                          {link.note ? ` — ${link.note}` : ""}
                        </Badge>
                      ))}
                      {step.tools.map((link) => (
                        <Badge key={link.id} variant="outline" title={link.note}>
                          {link.toolName || link.rawName}
                          {link.quantity !== 1 ? ` (x${link.quantity})` : ""}
                          {link.note ? ` — ${link.note}` : ""}
                        </Badge>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
          </div>
        </TabsContent>

        <TabsContent value="comments" className="flex flex-col gap-4 pt-4">
          {topComments.length === 0 && <p className="text-sm text-muted-foreground">Chưa có bình luận.</p>}
          {topComments.slice(0, commentsShown).map((comment) => {
            const replies = repliesByParentId[comment.id] ?? []
            return (
              <div key={comment.id}>
                <div className="flex items-start gap-3">
                  <Avatar size="sm">
                    <AvatarImage src={comment.user?.avatarUrl} alt={comment.user?.fullName ?? "Người dùng"} />
                    <AvatarFallback>{(comment.user?.fullName ?? "U").charAt(0).toUpperCase()}</AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between">
                      <p className="font-bold">{comment.user?.fullName ?? `Người dùng ${comment.userId}`}</p>
                      <span className="text-xs text-muted-foreground">{formatDateTime(comment.createdAt)}</span>
                    </div>
                    <p className="text-sm">{comment.content}</p>
                    <div className="mt-1 flex gap-3 text-xs text-muted-foreground">
                      <button onClick={() => setReplyOpenFor(replyOpenFor === comment.id ? null : comment.id)}>Trả lời</button>
                    </div>

                    {replyOpenFor === comment.id && (
                      <div className="mt-2 flex flex-col gap-2">
                        <Textarea rows={2} value={replyText} onChange={(e) => setReplyText(e.target.value)} placeholder="Viết phản hồi..." />
                        <Button size="sm" className="w-fit" onClick={() => handleReply(comment)}>Gửi</Button>
                      </div>
                    )}

                    {replies.map((reply) => (
                      <div key={reply.id} className="mt-3 ml-10">
                        <div className="flex items-center justify-between">
                          <p className="font-bold">{reply.user?.fullName ?? "Bạn"}</p>
                          <span className="text-xs text-muted-foreground">{formatDateTime(reply.createdAt)}</span>
                        </div>
                        <p className="text-sm">{reply.content}</p>
                      </div>
                    ))}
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
                    <span className="flex w-10 items-center gap-0.5"><Star className={`size-3 ${RATING_STAR_CLASS}`} />{row.star}</span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                      <div className="h-full bg-warning" style={{ width: `${row.percentage}%` }} />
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
