import { useEffect, useState } from "react"
import { ArrowLeft, Clock, Download, Eye, Heart, PlayCircle, Star, Trash2, Users, VideoOff } from "lucide-react"
import { useNavigate, useParams } from "react-router-dom"

import { DataPagination } from "@/components/common/DataPagination"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { ConfirmationDialog } from "@/components/common/ConfirmationDialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { ROUTES } from "@/config/routes"
import { useAuth } from "@/hooks/useAuth"
import { downloadBlob } from "@/lib/download"
import { recipeApiService } from "@/services/recipeApiService"
import { recipeCategoryService } from "@/services/recipeCategoryService"
import { recipeCommentService } from "@/services/recipeCommentService"
import { recipeRatingService } from "@/services/recipeRatingService"
import { fetchAllPages } from "@/services/pageParams"
import { RecipeCoverImage } from "@/components/common/RecipeCoverImage"
import { useBreadcrumbLabel } from "@/stores/breadcrumbStore"
import { apiDifficultyToUi } from "@/lib/recipeAdapters"
import { formatInstant } from "@/lib/format"
import { getApiErrorCode, getApiErrorStatus, getRecipeErrorMessage, readBlobError } from "@/lib/apiError"
import { LIST_PAGE_SIZE } from "@/lib/pagination"
import { RATING_STAR_CLASS, STATUS_TONE_CLASS } from "@/lib/statusStyles"
import { ApiRecipeStatus, COMMENT_MAX_LENGTH, type ApiRecipe, type ApiRecipeComment, type ApiRecipeRating } from "@/types"

// `recipe.averageRating`/`.ratingCount` (server-computed) are the source of truth for the headline
// numbers. BE-FALLBACK(#6): the ratings list is paged by the server; the BE has no 1-5 star distribution endpoint,
// so every rating is still fetched just to draw that breakdown.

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
  const { user } = useAuth()
  const [isExporting, setIsExporting] = useState(false)

  const [recipe, setRecipe] = useState<ApiRecipe | null>(null)
  const [categoryName, setCategoryName] = useState<string | null>(null)
  const [topComments, setTopComments] = useState<ApiRecipeComment[]>([])
  const [repliesByParentId, setRepliesByParentId] = useState<Record<string, ApiRecipeComment[]>>({})
  const [ratings, setRatings] = useState<ApiRecipeRating[]>([])
  const [error, setError] = useState<string | null>(null)
  /** HTTP status of a failed recipe load — 404 also covers someone else's PERSONAL recipe (BE hides it on purpose). */
  const [loadStatus, setLoadStatus] = useState<number | undefined>(undefined)
  const [isLoading, setIsLoading] = useState(true)
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false)

  const [toggleStatusOpen, setToggleStatusOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [replyOpenFor, setReplyOpenFor] = useState<string | null>(null)
  const [replyText, setReplyText] = useState("")
  const [commentPage, setCommentPage] = useState(0)
  const [commentTotals, setCommentTotals] = useState({ elements: 0, pages: 0 })
  const [reviewPage, setReviewPage] = useState(0)
  const [pagedRatings, setPagedRatings] = useState<ApiRecipeRating[]>([])
  const [reviewPages, setReviewPages] = useState(0)
  useBreadcrumbLabel(id ? ROUTES.BAKERSTAFF.recipeDetail(id) : undefined, recipe?.title)

  useEffect(() => {
    if (!id) return
    let cancelled = false
    setIsLoading(true)
    setError(null)
    setLoadStatus(undefined)

    recipeApiService
      .get(id)
      .then(async (found) => {
        if (cancelled) return
        setRecipe(found)

        const [allRatings, category] = await Promise.all([
          fetchAllPages((params) => recipeRatingService.listByRecipe(id, undefined, params)),
          found.categoryId ? recipeCategoryService.get(found.categoryId).catch(() => null) : null,
        ])
        if (cancelled) return

        setRatings(allRatings)
        setCategoryName(category?.name ?? null)
      })
      .catch((err) => {
        if (cancelled) return
        setLoadStatus(getApiErrorStatus(err))
        setError(getRecipeErrorMessage(err, "Không thể tải công thức. Vui lòng thử lại."))
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [id])

  useEffect(() => {
    setCommentPage(0)
    setReviewPage(0)
  }, [id])

  useEffect(() => {
    if (!id) return
    let cancelled = false
    recipeCommentService
      .listByRecipe(id, undefined, { page: commentPage, size: LIST_PAGE_SIZE })
      .then(async (result) => {
        const replies = await recipeCommentService.listRepliesByRoots(result.content)
        if (cancelled) return
        setTopComments(result.content)
        setRepliesByParentId(replies)
        setCommentTotals({ elements: result.totalElements, pages: result.totalPages })
      })
      .catch((err) => {
        if (!cancelled) setError(getRecipeErrorMessage(err, "Không thể tải bình luận. Vui lòng thử lại."))
      })
    return () => {
      cancelled = true
    }
  }, [id, commentPage])

  useEffect(() => {
    if (!id) return
    let cancelled = false
    recipeRatingService
      .listByRecipe(id, undefined, { page: reviewPage, size: LIST_PAGE_SIZE })
      .then((result) => {
        if (cancelled) return
        setPagedRatings(result.content)
        setReviewPages(result.totalPages)
      })
      .catch((err) => {
        if (!cancelled) setError(getRecipeErrorMessage(err, "Không thể tải đánh giá. Vui lòng thử lại."))
      })
    return () => {
      cancelled = true
    }
  }, [id, reviewPage])

  async function handleReply(comment: ApiRecipeComment) {
    if (!replyText.trim()) return
    try {
      const reply = await recipeCommentService.create({
        recipeId: comment.recipeId,
        content: replyText.trim(),
        parentId: comment.id,
      })
      setRepliesByParentId((current) => ({ ...current, [comment.id]: [...(current[comment.id] ?? []), reply] }))
      setReplyText("")
      setReplyOpenFor(null)
    } catch (err) {
      setError(getRecipeErrorMessage(err, "Không thể gửi phản hồi. Vui lòng thử lại."))
    }
  }

  async function handleConfirmToggleStatus() {
    if (!recipe) return
    setError(null)
    const nextStatus = recipe.recipeStatus === ApiRecipeStatus.Published ? ApiRecipeStatus.Hidden : ApiRecipeStatus.Published
    setIsUpdatingStatus(true)
    try {
      const updated = await recipeApiService.updateStatus(recipe.id, nextStatus)
      setRecipe(updated)
    } catch (err) {
      setError(getRecipeErrorMessage(err, "Không thể cập nhật trạng thái công thức. Vui lòng thử lại."))
    } finally {
      setIsUpdatingStatus(false)
      setToggleStatusOpen(false)
    }
  }

  async function handleExportPdf() {
    if (!recipe) return
    setError(null)
    setIsExporting(true)
    try {
      const { blob, fileName } = await recipeApiService.exportPdf(recipe.id)
      downloadBlob(blob, fileName)
    } catch (err) {
      const parsed = await readBlobError(err)
      setError(getRecipeErrorMessage(parsed, "Không thể tải PDF. Vui lòng thử lại."))
    } finally {
      setIsExporting(false)
    }
  }

  /** Permanent delete (irreversible). Back to the list afterwards. */
  async function handleConfirmDelete() {
    if (!recipe) return
    setError(null)
    setIsUpdatingStatus(true)
    try {
      await recipeApiService.removePermanently(recipe.id)
      navigate(ROUTES.BAKERSTAFF.recipes)
    } catch (err) {
      // Already gone (e.g. deleted in another tab) — same outcome.
      if (getApiErrorCode(err) === "RECIPE_NOT_FOUND") {
        navigate(ROUTES.BAKERSTAFF.recipes)
        return
      }
      setError(getRecipeErrorMessage(err, "Không thể xóa công thức. Vui lòng thử lại."))
    } finally {
      setIsUpdatingStatus(false)
      setDeleteOpen(false)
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
    const title =
      loadStatus === 404 ? "Không tìm thấy công thức" : loadStatus === 403 ? "Bạn không có quyền xem công thức này" : "Không thể tải công thức"
    const detail =
      loadStatus === 404
        ? "Công thức không tồn tại, đã bị xóa, hoặc là công thức cá nhân của người khác."
        : (error ?? "Vui lòng thử lại sau.")
    return (
      <div className="flex flex-col items-center gap-2 py-16 text-center">
        <p className="font-semibold">{title}</p>
        <p className="text-sm text-muted-foreground">{detail}</p>
        <Button variant="outline" className="mt-2" onClick={() => navigate(ROUTES.BAKERSTAFF.recipes)}>
          <ArrowLeft className="size-4" /> Công thức của tôi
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
  const isPersonal = recipe.recipeStatus === ApiRecipeStatus.Personal

  return (
    <div className="flex flex-col gap-6">
      {error && <p className="text-sm text-destructive">{error}</p>}
      <div className="flex items-center justify-between">
        <Button variant="ghost" size="sm" onClick={() => navigate(ROUTES.BAKERSTAFF.recipes)}>
          <ArrowLeft className="size-4" /> Công thức của tôi
        </Button>
        <div className="flex items-center gap-2">
          <Badge className={STATUS_BADGE_CLASS[status]}>{STATUS_LABEL[status]}</Badge>
          {/* A PERSONAL recipe can't be edited or re-statused by anyone (BE 403 `RECIPE_ACCESS_DENIED`). */}
          {!isPersonal && (
            <Button variant="outline" size="sm" onClick={() => navigate(ROUTES.BAKERSTAFF.recipeEdit(recipe.id))}>Sửa</Button>
          )}
          {(!isPersonal || recipe.userId === user?.id) && (
            <Button variant="outline" size="sm" disabled={isExporting} onClick={handleExportPdf}>
              <Download className="size-4" /> {isExporting ? "Đang tạo PDF…" : "Tải PDF"}
            </Button>
          )}
          {!isPersonal && (
            <Button variant="outline" size="sm" disabled={isUpdatingStatus} onClick={() => setToggleStatusOpen(true)}>
              {status === "published" ? "Ẩn" : "Đăng"}
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            className="text-destructive hover:text-destructive"
            disabled={isUpdatingStatus}
            onClick={() => setDeleteOpen(true)}
          >
            <Trash2 className="size-4" /> Xóa vĩnh viễn
          </Button>
        </div>
      </div>

      <RecipeCoverImage src={recipe.imageUrls?.[0]} alt={recipe.title} className="h-64 w-full rounded-xl lg:h-80" />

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
            <span className="flex items-center gap-1" title="Lượt xem"><Eye className="size-4" /> {recipe.viewCount ?? 0}</span>
            <span className="flex items-center gap-1" title="Lượt lưu"><Heart className="size-4" /> {bookmarkCount}</span>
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
          <TabsTrigger value="comments">Bình luận ({commentTotals.elements})</TabsTrigger>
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
                      • {ing.quantity} {ing.unitName} {ing.ingredientName}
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
                        • {tool.toolName}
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
                    <img loading="lazy" src={step.imageUrls[0]} alt={`Bước ${step.stepNumber}`} className="aspect-4/3 w-full max-w-md rounded object-cover" />
                  )}
                  {(step.ingredients.length > 0 || step.tools.length > 0) && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {step.ingredients.map((link) => (
                        <Badge key={link.id} variant="outline" title={link.note}>
                          {link.quantity} {link.unitName} {link.ingredientName}
                          {link.note ? ` — ${link.note}` : ""}
                        </Badge>
                      ))}
                      {step.tools.map((link) => (
                        <Badge key={link.id} variant="outline" title={link.note}>
                          {link.toolName}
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
          {topComments.map((comment) => {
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
                      <span className="text-xs text-muted-foreground">{formatInstant(comment.createdAt)}</span>
                    </div>
                    <p className={comment.deleted ? "text-sm italic text-muted-foreground" : "text-sm"}>{comment.content}</p>
                    {/* A deleted comment can't be replied to (BE: parent must not be deleted). */}
                    {!comment.deleted && (
                      <div className="mt-1 flex gap-3 text-xs text-muted-foreground">
                        <button onClick={() => setReplyOpenFor(replyOpenFor === comment.id ? null : comment.id)}>Trả lời</button>
                      </div>
                    )}

                    {replyOpenFor === comment.id && !comment.deleted && (
                      <div className="mt-2 flex flex-col gap-2">
                        <Textarea
                          aria-label="Viết phản hồi"
                          rows={2}
                          maxLength={COMMENT_MAX_LENGTH}
                          value={replyText}
                          onChange={(e) => setReplyText(e.target.value)}
                          placeholder="Viết phản hồi..."
                        />
                        <Button size="sm" className="w-fit" onClick={() => handleReply(comment)}>Gửi</Button>
                      </div>
                    )}

                    {replies.map((reply) => (
                      <div key={reply.id} className="mt-3 ml-10">
                        <div className="flex items-center justify-between">
                          <p className="font-bold">{reply.user?.fullName ?? "Bạn"}</p>
                          <span className="text-xs text-muted-foreground">{formatInstant(reply.createdAt)}</span>
                        </div>
                        <p className={reply.deleted ? "text-sm italic text-muted-foreground" : "text-sm"}>{reply.content}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )
          })}
          <DataPagination page={commentPage + 1} totalPages={commentTotals.pages} onPageChange={(p) => setCommentPage(p - 1)} />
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

          {/* BE-FALLBACK(#7): ratings are score-only on the backend — there is no review text
              or reviewer display name attached to them. */}
          {pagedRatings.map((rating) => (
            <div key={rating.id} className="flex items-center justify-between text-sm">
              <p className="font-medium">Người dùng {rating.customerId}</p>
              <Stars rating={rating.score} />
            </div>
          ))}
          <DataPagination page={reviewPage + 1} totalPages={reviewPages} onPageChange={(p) => setReviewPage(p - 1)} />
        </TabsContent>
      </Tabs>

      <ConfirmationDialog
        open={toggleStatusOpen}
        onOpenChange={setToggleStatusOpen}
        title={nextStatus === "hidden" ? "Ẩn công thức này?" : "Đăng công thức này?"}
        description={nextStatus === "hidden" ? "Người dùng khác sẽ không còn thấy công thức này." : "Công thức sẽ hiển thị công khai trở lại."}
        confirmLabel="Xác nhận"
        cancelLabel="Hủy"
        isLoading={isUpdatingStatus}
        onConfirm={() => void handleConfirmToggleStatus()}
      />

      <ConfirmationDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title={`Xóa vĩnh viễn "${recipe.title}"?`}
        description={
          <>
            Công thức sẽ bị <b>xóa vĩnh viễn và không khôi phục được</b>, kèm toàn bộ bước làm, ảnh/video, bình luận, đánh giá và
            lượt lưu. Nếu chỉ muốn tạm gỡ khỏi trang công khai, hãy dùng "Ẩn".
          </>
        }
        confirmLabel="Xóa vĩnh viễn"
        cancelLabel="Hủy"
        destructive
        isLoading={isUpdatingStatus}
        onConfirm={() => void handleConfirmDelete()}
      />
    </div>
  )
}
