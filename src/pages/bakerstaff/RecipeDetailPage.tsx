import { useState } from "react"
import { ArrowLeft, Eye, Heart, PlayCircle, Star, Users } from "lucide-react"
import { useNavigate, useParams } from "react-router-dom"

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

// ─── INTERFACES ───
interface Reply { id: string; userId: string; userName: string; userAvatar: string; content: string; createdAt: string }
interface Comment { id: string; userId: string; userName: string; userAvatar: string; content: string; createdAt: string; replies: Reply[]; isHidden: boolean }
interface Review { id: string; userId: string; userName: string; userAvatar: string; rating: number; content: string; createdAt: string }
interface RatingBreakdown { star: number; count: number; percentage: number }
interface RecipeIngredient { name: string; quantity: number; unit: string; note: string }
interface RecipeStep { stepNumber: number; title: string; description: string; image: string | null; videoUrl: string | null; duration: number | null }
type RecipeDifficulty = "easy" | "medium" | "hard"
interface RecipeDetail {
  id: string
  title: string
  description: string
  coverImage: string
  category: string
  difficulty: RecipeDifficulty
  prepTime: number
  cookTime: number
  servings: number
  status: "draft" | "published" | "hidden"
  viewCount: number
  likeCount: number
  averageRating: number
  ingredients: RecipeIngredient[]
  steps: RecipeStep[]
  comments: Comment[]
  reviews: Review[]
  ratingBreakdown: RatingBreakdown[]
}

const PLACEHOLDER_COVER = "https://placehold.co/1200x600/f5e6d3/8b4513?text=Ảnh+Bìa"
const PLACEHOLDER_STEP = "https://placehold.co/600x400/f5e6d3/8b4513?text=Bước"
const PLACEHOLDER_AVATAR = "https://placehold.co/40x40/d4b896/6b3d1e?text=U"
const formatDate = (s: string) => new Date(s).toLocaleDateString("vi-VN")
const formatDateTime = (s: string) => new Date(s).toLocaleString("vi-VN")

const DIFFICULTY_LABEL: Record<RecipeDifficulty, string> = { easy: "Dễ", medium: "Trung bình", hard: "Khó" }
const STATUS_LABEL = { draft: "Nháp", published: "Đã đăng", hidden: "Ẩn" } as const
const STATUS_BADGE_CLASS = {
  draft: "bg-gray-500/10 text-gray-600 border border-gray-500/30",
  published: "bg-green-500/10 text-green-600 border border-green-500/30",
  hidden: "bg-amber-500/10 text-amber-600 border border-amber-500/30",
} as const

// ─── MOCK DATA ───
const MOCK_RECIPE: RecipeDetail = {
  id: "1", title: "Bánh Mì Baguette Giòn", description: "Bánh mì Pháp với vỏ giòn vàng và ruột xốp mềm.",
  coverImage: PLACEHOLDER_COVER, category: "Bánh mì", difficulty: "medium", prepTime: 60, cookTime: 30, servings: 4,
  status: "published", viewCount: 1245, likeCount: 89, averageRating: 4.5,
  ingredients: [
    { name: "Bột mì số 8", quantity: 500, unit: "g", note: "" },
    { name: "Nước ấm 35–38°C", quantity: 320, unit: "ml", note: "Nhiệt độ quan trọng" },
    { name: "Men nở khô", quantity: 7, unit: "g", note: "" },
    { name: "Muối", quantity: 10, unit: "g", note: "" },
  ],
  steps: [
    { stepNumber: 1, title: "Kích hoạt men", description: "Hòa tan men vào nước ấm với 1 tsp đường. Để 5–10 phút đến khi sủi bọt.", image: PLACEHOLDER_STEP, videoUrl: null, duration: 10 },
    { stepNumber: 2, title: "Nhào bột", description: "Trộn bột và muối. Thêm hỗn hợp men, nhào 10 phút đến khi bột mịn đàn hồi.", image: PLACEHOLDER_STEP, videoUrl: null, duration: 15 },
    { stepNumber: 3, title: "Ủ bột lần 1", description: "Phủ khăn ẩm lên tô. Ủ 1 tiếng cho bột nở gấp đôi.", image: null, videoUrl: null, duration: 60 },
    { stepNumber: 4, title: "Tạo hình", description: "Đấm xẹp bột, cuộn thành baguette dài 30–40cm.", image: PLACEHOLDER_STEP, videoUrl: null, duration: 15 },
    { stepNumber: 5, title: "Ủ lần 2", description: "Đặt bánh lên khay, phủ khăn, ủ thêm 30 phút.", image: null, videoUrl: null, duration: 30 },
    { stepNumber: 6, title: "Rạch & nướng", description: "Rạch 3 đường chéo. Nướng 220°C trong 25–30 phút đến vàng giòn.", image: PLACEHOLDER_STEP, videoUrl: null, duration: 30 },
  ],
  comments: [
    { id: "1", userId: "c1", userName: "Minh Anh", userAvatar: PLACEHOLDER_AVATAR, content: "Công thức chi tiết! Mình làm theo và bánh ra rất giòn.", createdAt: "2026-10-05T10:30:00", replies: [{ id: "r1", userId: "b1", userName: "Chef Baker (you)", userAvatar: PLACEHOLDER_AVATAR, content: "Cảm ơn! Bí quyết là nhiệt độ lò cao và hơi nước 😊", createdAt: "2026-10-05T11:00:00" }], isHidden: false },
    { id: "2", userId: "c2", userName: "Thu Hằng", userAvatar: PLACEHOLDER_AVATAR, content: "Mình thử rồi nhưng bánh không giòn lắm?", createdAt: "2026-10-06T14:20:00", replies: [], isHidden: false },
    { id: "3", userId: "c3", userName: "Spam", userAvatar: PLACEHOLDER_AVATAR, content: "Mua bánh ngon tại xyz.vn...", createdAt: "2026-10-07T09:00:00", replies: [], isHidden: true },
  ],
  reviews: [
    { id: "1", userId: "r1", userName: "Ngọc Lan", userAvatar: PLACEHOLDER_AVATAR, rating: 5, content: "Xuất sắc! Bánh giòn y như tiệm bánh Pháp.", createdAt: "2026-10-03" },
    { id: "2", userId: "r2", userName: "Trung Kiên", userAvatar: PLACEHOLDER_AVATAR, rating: 4, content: "Công thức tốt, cần luyện thêm kỹ thuật tạo hình.", createdAt: "2026-10-04" },
    { id: "3", userId: "r3", userName: "Bảo Châu", userAvatar: PLACEHOLDER_AVATAR, rating: 5, content: "Làm theo lần đầu đã ra đúng! Hướng dẫn rõ từng bước.", createdAt: "2026-10-05" },
  ],
  ratingBreakdown: [
    { star: 5, count: 45, percentage: 75 }, { star: 4, count: 10, percentage: 17 },
    { star: 3, count: 3, percentage: 5 }, { star: 2, count: 1, percentage: 2 }, { star: 1, count: 1, percentage: 1 },
  ],
}
// TODO: const { data: MOCK_RECIPE } = useQuery({ queryKey: ['recipe-detail', id], queryFn: () => api.get('/recipes/' + id) })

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
  void id

  const [recipe, setRecipe] = useState<RecipeDetail>(MOCK_RECIPE)
  const [toggleStatusOpen, setToggleStatusOpen] = useState(false)
  const [replyOpenFor, setReplyOpenFor] = useState<string | null>(null)
  const [replyText, setReplyText] = useState("")
  const [commentsShown, setCommentsShown] = useState(PAGE_SIZE)
  const [reviewsShown, setReviewsShown] = useState(PAGE_SIZE)

  const visibleComments = recipe.comments.filter((c) => !c.isHidden)
  const nextStatus = recipe.status === "published" ? "hidden" : "published"

  function toggleCommentHidden(commentId: string) {
    setRecipe((r) => ({
      ...r,
      comments: r.comments.map((c) => (c.id === commentId ? { ...c, isHidden: !c.isHidden } : c)),
    }))
  }

  function submitReply(commentId: string) {
    if (!replyText.trim()) return
    setRecipe((r) => ({
      ...r,
      comments: r.comments.map((c) =>
        c.id === commentId
          ? { ...c, replies: [...c.replies, { id: `r-${Date.now()}`, userId: "me", userName: "Chef Baker (you)", userAvatar: PLACEHOLDER_AVATAR, content: replyText, createdAt: new Date().toISOString() }] }
          : c
      ),
    }))
    setReplyText("")
    setReplyOpenFor(null)
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <Button variant="ghost" size="sm" onClick={() => navigate(ROUTES.BAKERSTAFF.recipes)}>
          <ArrowLeft className="size-4" /> Công thức của tôi
        </Button>
        <div className="flex items-center gap-2">
          <Badge className={STATUS_BADGE_CLASS[recipe.status]}>{STATUS_LABEL[recipe.status]}</Badge>
          <Button variant="outline" size="sm" onClick={() => navigate(ROUTES.BAKERSTAFF.recipeEdit(recipe.id))}>Sửa</Button>
          <Button variant="outline" size="sm" onClick={() => setToggleStatusOpen(true)}>
            {recipe.status === "published" ? "Ẩn" : "Đăng"}
          </Button>
        </div>
      </div>

      <div className="flex flex-col gap-4">
        <img src={recipe.coverImage} alt={recipe.title} className="max-h-80 w-full rounded-lg object-cover" />
        <div>
          <h1 className="text-2xl font-semibold">{recipe.title}</h1>
          <p className="mt-1 text-muted-foreground">{recipe.description}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline">{recipe.category}</Badge>
          <Badge variant="outline">{DIFFICULTY_LABEL[recipe.difficulty]}</Badge>
          <span className="text-sm text-muted-foreground">⏱ {recipe.prepTime + recipe.cookTime} phút</span>
          <span className="flex items-center gap-1 text-sm text-muted-foreground"><Users className="size-3" /> {recipe.servings} người</span>
        </div>
        <div className="flex items-center gap-4 text-sm text-muted-foreground">
          <span className="flex items-center gap-1"><Eye className="size-4" /> {recipe.viewCount}</span>
          <span className="flex items-center gap-1"><Heart className="size-4" /> {recipe.likeCount}</span>
          <span className="flex items-center gap-1"><Star className="size-4" /> {recipe.averageRating.toFixed(1)} ({recipe.reviews.length} đánh giá)</span>
        </div>
      </div>

      <Tabs defaultValue="guide">
        <TabsList>
          <TabsTrigger value="guide">Hướng dẫn</TabsTrigger>
          <TabsTrigger value="comments">Bình luận ({visibleComments.length})</TabsTrigger>
          <TabsTrigger value="reviews">Đánh giá ({recipe.reviews.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="guide" className="grid gap-4 pt-4 lg:grid-cols-[300px_1fr]">
          <Card>
            <CardContent className="flex flex-col gap-2 pt-6">
              <h2 className="font-semibold">Nguyên liệu</h2>
              <ul className="flex flex-col gap-1 text-sm">
                {recipe.ingredients.map((ing, i) => (
                  <li key={i}>
                    • {ing.quantity} {ing.unit} {ing.name}
                    {ing.note && <span className="ml-1 text-muted-foreground italic">({ing.note})</span>}
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>

          <div className="flex flex-col gap-4">
            {recipe.steps.map((step) => (
              <Card key={step.stepNumber}>
                <CardContent className="flex flex-col gap-3 pt-6">
                  <div className="flex items-center gap-3">
                    <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
                      {step.stepNumber}
                    </span>
                    <h3 className="font-semibold">{step.title}</h3>
                    {step.duration && <Badge className="bg-amber-500/10 text-amber-600 border border-amber-500/30">⏱ {step.duration} phút</Badge>}
                  </div>
                  <p className="text-sm text-muted-foreground">{step.description}</p>
                  {step.image && <img src={step.image} alt={step.title} className="aspect-4/3 w-full max-w-md rounded object-cover" />}
                  {step.videoUrl && (
                    <div className="flex items-center gap-2 rounded-md bg-muted p-3 text-sm">
                      <PlayCircle className="size-5" />
                      <div>
                        <p className="font-medium">Video hướng dẫn</p>
                        <p className="text-muted-foreground">{step.videoUrl}</p>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="comments" className="flex flex-col gap-4 pt-4">
          {recipe.comments.slice(0, commentsShown).map((comment) => (
            <div key={comment.id} className={comment.isHidden ? "opacity-50" : ""}>
              <div className="flex items-start gap-3">
                <img src={comment.userAvatar} alt={comment.userName} className="size-9 rounded-full" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between">
                    <p className="font-bold">{comment.userName}</p>
                    <span className="text-xs text-muted-foreground">{formatDateTime(comment.createdAt)}</span>
                  </div>
                  {comment.isHidden ? (
                    <p className="italic text-muted-foreground">
                      Bình luận đã bị ẩn ·{" "}
                      <button className="underline" onClick={() => toggleCommentHidden(comment.id)}>Hiện lại</button>
                    </p>
                  ) : (
                    <p className="text-sm">{comment.content}</p>
                  )}
                  <div className="mt-1 flex gap-3 text-xs text-muted-foreground">
                    {!comment.isHidden && (
                      <>
                        <button onClick={() => setReplyOpenFor(replyOpenFor === comment.id ? null : comment.id)}>Trả lời</button>
                        <button onClick={() => toggleCommentHidden(comment.id)}>Ẩn bình luận</button>
                      </>
                    )}
                  </div>

                  {replyOpenFor === comment.id && (
                    <div className="mt-2 flex flex-col gap-2">
                      <Textarea rows={2} value={replyText} onChange={(e) => setReplyText(e.target.value)} placeholder="Viết phản hồi..." />
                      <Button size="sm" className="w-fit" onClick={() => submitReply(comment.id)}>Gửi</Button>
                    </div>
                  )}

                  {comment.replies.map((reply) => (
                    <div key={reply.id} className="mt-3 ml-10 flex items-start gap-3">
                      <img src={reply.userAvatar} alt={reply.userName} className="size-8 rounded-full" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between">
                          <p className="font-bold">{reply.userName}</p>
                          <span className="text-xs text-muted-foreground">{formatDateTime(reply.createdAt)}</span>
                        </div>
                        <p className="text-sm">{reply.content}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ))}
          {recipe.comments.length > commentsShown && (
            <Button variant="outline" className="w-fit" onClick={() => setCommentsShown((n) => n + PAGE_SIZE)}>Tải thêm</Button>
          )}
        </TabsContent>

        <TabsContent value="reviews" className="flex flex-col gap-4 pt-4">
          <Card>
            <CardContent className="flex items-center gap-6 pt-6">
              <div className="text-center">
                <p className="text-4xl font-bold">{recipe.averageRating.toFixed(1)}</p>
                <Stars rating={recipe.averageRating} />
                <p className="text-sm text-muted-foreground">({recipe.reviews.length} đánh giá)</p>
              </div>
              <div className="flex-1 space-y-1">
                {recipe.ratingBreakdown.map((row) => (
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

          {recipe.reviews.slice(0, reviewsShown).map((review) => (
            <div key={review.id} className="flex items-start gap-3">
              <img src={review.userAvatar} alt={review.userName} className="size-9 rounded-full" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between">
                  <p className="font-bold">{review.userName}</p>
                  <span className="text-xs text-muted-foreground">{formatDate(review.createdAt)}</span>
                </div>
                <Stars rating={review.rating} />
                <p className="mt-1 text-sm">{review.content}</p>
              </div>
            </div>
          ))}
          {recipe.reviews.length > reviewsShown && (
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
            <AlertDialogAction
              onClick={() => {
                setRecipe((r) => ({ ...r, status: nextStatus }))
                setToggleStatusOpen(false)
              }}
            >
              Xác nhận
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
