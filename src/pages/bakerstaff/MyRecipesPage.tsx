import { useEffect, useMemo, useState } from "react"
import { RecipeImportDialog } from "./RecipeImportDialog"
import {
  ChefHat,
  Clock,
  Eye,
  FileSpreadsheet,
  Heart,
  MessageCircle,
  MoreHorizontal,
  Plus,
  RotateCw,
  Search,
  Star,
  Trash2,
  Users,
  X,
} from "lucide-react"
import { useNavigate } from "react-router-dom"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { ConfirmationDialog } from "@/components/common/ConfirmationDialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { DataPagination } from "@/components/common/DataPagination"
import { ROUTES } from "@/config/routes"
import { useAuth } from "@/hooks/useAuth"
import { useUrlPage, useUrlState } from "@/hooks/useUrlState"
import { getApiErrorCode, getRecipeErrorMessage } from "@/lib/apiError"
import { RecipeCoverImage } from "@/components/common/RecipeCoverImage"
import { apiDifficultyToUi } from "@/lib/recipeAdapters"
import { STATUS_TONE_CLASS } from "@/lib/statusStyles"
import { recipeApiService } from "@/services/recipeApiService"
import { recipeCategoryService } from "@/services/recipeCategoryService"
import { recipeCommentService } from "@/services/recipeCommentService"
import { ApiRecipeStatus, type ApiRecipeDifficulty, type ApiRecipeSummary, type RecipeCategory } from "@/types"

const PAGE_SIZE = 12
const SEARCH_DEBOUNCE_MS = 400

const DIFFICULTY_LABEL = { easy: "Dễ", medium: "Trung bình", hard: "Khó" } as const
const DIFFICULTY_CLASS = {
  easy: "bg-success/10 text-success border-success/30",
  medium: "bg-warning/10 text-warning border-warning/30",
  hard: "bg-destructive/10 text-destructive border-destructive/30",
} as const

type StatusTab = ApiRecipeStatus | "ALL"
const STATUS_TABS: { value: StatusTab; label: string }[] = [
  { value: "ALL", label: "Tất cả" },
  { value: ApiRecipeStatus.Published, label: "Đã đăng" },
  { value: ApiRecipeStatus.Draft, label: "Nháp" },
  { value: ApiRecipeStatus.Hidden, label: "Ẩn" },
  // No PERSONAL tab: PERSONAL recipes belong to customers (mobile video extraction), never to bakerstaff.
]
const STATUS_LABEL: Record<ApiRecipeStatus, string> = { PUBLISHED: "Đã đăng", DRAFT: "Nháp", HIDDEN: "Ẩn", PERSONAL: "Cá nhân" }
const STATUS_BADGE_CLASS: Record<ApiRecipeStatus, string> = {
  PUBLISHED: STATUS_TONE_CLASS.success,
  DRAFT: STATUS_TONE_CLASS.neutral,
  HIDDEN: STATUS_TONE_CLASS.warning,
  PERSONAL: STATUS_TONE_CLASS.info,
}

const SORT_OPTIONS = [
  { value: "createdAt,desc", label: "Mới nhất" },
  { value: "createdAt,asc", label: "Cũ nhất" },
  { value: "title,asc", label: "Tên A → Z" },
] as const

const ALL = "all"
const STATUS_TAB_VALUES = STATUS_TABS.map((tab) => tab.value)
const SORT_VALUES: string[] = SORT_OPTIONS.map((opt) => opt.value)
const DIFFICULTY_FILTER_VALUES: (ApiRecipeDifficulty | typeof ALL)[] = [ALL, "EASY", "MEDIUM", "HARD"]

export default function MyRecipesPage() {
  const navigate = useNavigate()
  const { user } = useAuth()

  // ─── filters (all applied server-side by GET /recipes/search) ───
  // Filters, sort and page live in the URL (survive reload/Back, shareable). The search box
  // keeps its own fast-changing text and only writes the debounced keyword to the URL.
  const [search, setSearch] = useUrlState("q", "")
  const [searchInput, setSearchInput] = useState(search)
  const [statusTab, setStatusTab] = useUrlState<StatusTab>("status", "ALL", STATUS_TAB_VALUES)
  const [difficulty, setDifficulty] = useUrlState<ApiRecipeDifficulty | typeof ALL>("difficulty", ALL, DIFFICULTY_FILTER_VALUES)
  const [categoryId, setCategoryId] = useUrlState<string>("category", ALL)
  const [sort, setSort] = useUrlState<string>("sort", SORT_OPTIONS[0].value, SORT_VALUES)
  const [page, setPage] = useUrlPage() // 0-based, like the BE's `currentPage`

  // ─── data ───
  const [recipes, setRecipes] = useState<ApiRecipeSummary[]>([])
  const [totalPages, setTotalPages] = useState(0)
  const [totalElements, setTotalElements] = useState(0)
  const [statusCounts, setStatusCounts] = useState<Partial<Record<StatusTab, number>>>({})
  const [commentCounts, setCommentCounts] = useState<Record<string, number>>({})
  const [categories, setCategories] = useState<RecipeCategory[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  // ─── actions ───
  const [actionError, setActionError] = useState<string | null>(null)
  const [pendingId, setPendingId] = useState<string | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<ApiRecipeSummary | null>(null)
  const [importOpen, setImportOpen] = useState(false)

  const reload = () => setReloadKey((key) => key + 1)

  // Debounce the search box; any filter change goes back to the first page.
  useEffect(() => {
    const timer = setTimeout(() => {
      const next = searchInput.trim()
      // Only a real keyword change resets the page — not the first run on load,
      // which would wipe a `?page=` restored from the URL.
      if (next === search) return
      setSearch(next)
      setPage(0)
    }, SEARCH_DEBOUNCE_MS)
    return () => clearTimeout(timer)
  }, [searchInput, search, setSearch, setPage])

  useEffect(() => {
    recipeCategoryService
      .list(undefined, { size: 100 })
      .then((res) => setCategories(res.content))
      .catch(() => setCategories([]))
  }, [])

  // Per-status totals come from the BE (`totalElements` of a 1-row search), never counted client-side.
  useEffect(() => {
    if (!user) return
    let cancelled = false
    Promise.all(
      STATUS_TABS.map((tab) =>
        recipeApiService
          .search({ userId: user.id, recipeStatus: tab.value === "ALL" ? undefined : tab.value, page: 0, size: 1 })
          .then((res) => [tab.value, res.totalElements] as const)
          .catch(() => [tab.value, undefined] as const),
      ),
    ).then((entries) => {
      if (!cancelled) setStatusCounts(Object.fromEntries(entries))
    })
    return () => {
      cancelled = true
    }
  }, [user, reloadKey])

  useEffect(() => {
    if (!user) return
    let cancelled = false
    setIsLoading(true)
    setLoadError(null)
    recipeApiService
      .search({
        userId: user.id,
        search: search || undefined,
        recipeStatus: statusTab === "ALL" ? undefined : statusTab,
        difficulty: difficulty === ALL ? undefined : difficulty,
        categoryId: categoryId === ALL ? undefined : categoryId,
        page,
        size: PAGE_SIZE,
        sort,
      })
      .then((res) => {
        if (cancelled) return
        // Deleting/hiding the last card of a page leaves it empty — step back instead of showing nothing.
        if (res.content.length === 0 && page > 0 && res.totalPages > 0) {
          setPage(Math.min(page - 1, res.totalPages - 1))
          return
        }
        setRecipes(res.content)
        setTotalPages(res.totalPages)
        setTotalElements(res.totalElements)
        setIsLoading(false)
        // Comment totals for the visible page only (12 small calls, not one per recipe the baker owns).
        Promise.all(
          res.content.map((recipe) =>
            recipeCommentService
              .listByRecipe(recipe.id, undefined, { page: 0, size: 1 })
              .then((comments) => [recipe.id, comments.totalElements] as const)
              .catch(() => [recipe.id, 0] as const),
          ),
        ).then((entries) => {
          if (!cancelled) setCommentCounts(Object.fromEntries(entries))
        })
      })
      .catch((err) => {
        if (cancelled) return
        setLoadError(getRecipeErrorMessage(err, "Không thể tải danh sách công thức."))
        setIsLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [user, search, statusTab, difficulty, categoryId, sort, page, reloadKey, setPage])

  const categoryNames = useMemo(() => new Map(categories.map((c) => [c.id, c.name])), [categories])
  const hasFilters = !!search || difficulty !== ALL || categoryId !== ALL

  function resetFilters() {
    setSearchInput("")
    setSearch("")
    setDifficulty(ALL)
    setCategoryId(ALL)
    setPage(0)
  }

  async function handleChangeStatus(recipe: ApiRecipeSummary, nextStatus: ApiRecipeStatus) {
    setActionError(null)
    setPendingId(recipe.id)
    try {
      await recipeApiService.updateStatus(recipe.id, nextStatus)
      reload()
    } catch (err) {
      setActionError(getRecipeErrorMessage(err, "Không thể cập nhật trạng thái công thức. Vui lòng thử lại."))
    } finally {
      setPendingId(null)
    }
  }

  async function handleDelete() {
    const target = deleteTarget
    if (!target) return
    setDeleteTarget(null)
    setActionError(null)
    setPendingId(target.id)
    try {
      await recipeApiService.removePermanently(target.id)
    } catch (err) {
      // Already gone (e.g. deleted in another tab) — the refresh below drops it from the list.
      if (getApiErrorCode(err) !== "RECIPE_NOT_FOUND") {
        setActionError(getRecipeErrorMessage(err, "Không thể xóa công thức. Vui lòng thử lại."))
      }
    } finally {
      setPendingId(null)
      reload()
    }
  }

  const summary = [
    { label: "tổng", value: statusCounts.ALL },
    { label: "đã đăng", value: statusCounts.PUBLISHED },
    { label: "nháp", value: statusCounts.DRAFT },
    { label: "ẩn", value: statusCounts.HIDDEN },
  ]

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Công thức của tôi</h1>
          <div className="mt-2 flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
            {summary.map((item) =>
              item.value === undefined ? (
                <Skeleton key={item.label} className="h-4 w-16" />
              ) : (
                <span key={item.label}>
                  <span className="font-medium text-foreground">{item.value}</span> {item.label}
                </span>
              ),
            )}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => setImportOpen(true)}>
            <FileSpreadsheet className="size-4" /> Import Excel
          </Button>
          <Button onClick={() => navigate(ROUTES.BAKERSTAFF.recipeCreate)}>
            <Plus className="size-4" /> Tạo công thức
          </Button>
        </div>
      </div>

      <RecipeImportDialog open={importOpen} onOpenChange={setImportOpen} onImported={reload} />

      <div className="flex flex-col gap-3">
        <Tabs
          value={statusTab}
          onValueChange={(v) => {
            setStatusTab(v as StatusTab)
            setPage(0)
          }}
        >
          <TabsList className="h-auto flex-wrap">
            {STATUS_TABS.map((tab) => (
              <TabsTrigger key={tab.value} value={tab.value}>
                {tab.label}
                {statusCounts[tab.value] !== undefined && (
                  <span className="ml-1 text-xs text-muted-foreground">({statusCounts[tab.value]})</span>
                )}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

        <div className="flex flex-col gap-2 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              aria-label="Tìm công thức"
              className="pl-9"
              placeholder="Tìm theo tên công thức..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
          </div>
          <Select
            value={categoryId}
            onValueChange={(v) => {
              setCategoryId(v)
              setPage(0)
            }}
          >
            <SelectTrigger aria-label="Lọc theo danh mục" className="w-full md:w-44"><SelectValue placeholder="Danh mục" /></SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>Mọi danh mục</SelectItem>
              {categories.map((cat) => (
                <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select
            value={difficulty}
            onValueChange={(v) => {
              setDifficulty(v as ApiRecipeDifficulty | typeof ALL)
              setPage(0)
            }}
          >
            <SelectTrigger aria-label="Lọc theo độ khó" className="w-full md:w-36"><SelectValue placeholder="Độ khó" /></SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>Mọi độ khó</SelectItem>
              <SelectItem value="EASY">Dễ</SelectItem>
              <SelectItem value="MEDIUM">Trung bình</SelectItem>
              <SelectItem value="HARD">Khó</SelectItem>
            </SelectContent>
          </Select>
          <Select
            value={sort}
            onValueChange={(v) => {
              setSort(v)
              setPage(0)
            }}
          >
            <SelectTrigger aria-label="Sắp xếp" className="w-full md:w-36"><SelectValue /></SelectTrigger>
            <SelectContent>
              {SORT_OPTIONS.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          {hasFilters && (
            <Button variant="ghost" size="sm" onClick={resetFilters}>
              <X className="size-4" /> Xóa lọc
            </Button>
          )}
        </div>
      </div>

      {actionError && (
        <div className="flex items-start justify-between gap-2 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          <span>{actionError}</span>
          <button type="button" onClick={() => setActionError(null)} aria-label="Đóng">
            <X className="size-4" />
          </button>
        </div>
      )}

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <Card key={i} className="gap-0 overflow-hidden py-0">
              <div className="relative">
                <Skeleton className="aspect-[16/9] w-full rounded-none" />
                <Skeleton className="absolute top-2 left-2 h-5 w-14 rounded-full bg-background/60" />
              </div>
              <CardContent className="flex flex-col gap-2 p-4">
                <div className="flex items-center gap-2">
                  <Skeleton className="h-5 w-16 rounded-full" />
                  <Skeleton className="h-5 w-12 rounded-full" />
                </div>
                <Skeleton className="h-5 w-3/4" />
                <div className="flex min-h-10 flex-col gap-1.5">
                  <Skeleton className="h-3.5 w-full" />
                  <Skeleton className="h-3.5 w-4/6" />
                </div>
                <div className="flex items-center gap-3">
                  <Skeleton className="h-3 w-14" />
                  <Skeleton className="h-3 w-14" />
                  <Skeleton className="h-3 w-10" />
                </div>
                <div className="flex items-center gap-3">
                  <Skeleton className="h-3 w-8" />
                  <Skeleton className="h-3 w-8" />
                  <Skeleton className="h-3 w-8" />
                  <Skeleton className="h-3 w-10" />
                </div>
              </CardContent>
              <div className="flex items-center justify-end gap-1 border-t px-4 py-3">
                <Skeleton className="h-8 w-12" />
                <Skeleton className="h-8 w-12" />
                <Skeleton className="size-8" />
                <Skeleton className="size-8" />
              </div>
            </Card>
          ))}
        </div>
      ) : loadError ? (
        <div className="flex flex-col items-center gap-3 py-20 text-center">
          <p className="text-sm text-destructive">{loadError}</p>
          <Button variant="outline" onClick={reload}>
            <RotateCw className="size-4" /> Thử lại
          </Button>
        </div>
      ) : recipes.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-20 text-center">
          <ChefHat className="size-10 text-muted-foreground" />
          {hasFilters || statusTab !== "ALL" ? (
            <>
              <p className="text-sm text-muted-foreground">Không có công thức nào phù hợp với bộ lọc.</p>
              {hasFilters && <Button variant="outline" onClick={resetFilters}>Xóa bộ lọc</Button>}
            </>
          ) : (
            <>
              <p className="text-sm text-muted-foreground">Bạn chưa có công thức nào</p>
              <Button onClick={() => navigate(ROUTES.BAKERSTAFF.recipeCreate)}>Tạo công thức đầu tiên</Button>
            </>
          )}
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {recipes.map((recipe) => {
              const status = recipe.recipeStatus ?? ApiRecipeStatus.Draft
              const uiDifficulty = apiDifficultyToUi(recipe.difficulty)
              const category = categoryNames.get(recipe.categoryId ?? "")
              const totalTime = (recipe.prepTimeMinutes ?? 0) + (recipe.cookTimeMinutes ?? 0)
              const isPending = pendingId === recipe.id
              return (
                <Card key={recipe.id} className={`gap-0 overflow-hidden py-0 transition-opacity ${isPending ? "opacity-60" : ""}`}>
                  <button
                    type="button"
                    className="relative block overflow-hidden"
                    onClick={() => navigate(ROUTES.BAKERSTAFF.recipeDetail(recipe.id))}
                  >
                    <RecipeCoverImage
                      src={recipe.imageUrls?.[0]}
                      alt={recipe.title}
                      className="aspect-[16/9] w-full transition-transform duration-300 hover:scale-105"
                    />
                    <Badge className={`absolute top-2 left-2 ${STATUS_BADGE_CLASS[status]}`}>{STATUS_LABEL[status]}</Badge>
                  </button>
                  <CardContent className="flex flex-1 flex-col gap-2 p-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="outline">{category ?? "Chưa phân loại"}</Badge>
                      <Badge variant="outline" className={DIFFICULTY_CLASS[uiDifficulty]}>{DIFFICULTY_LABEL[uiDifficulty]}</Badge>
                    </div>
                    <p className="line-clamp-1 font-semibold" title={recipe.title}>{recipe.title}</p>
                    <p className="line-clamp-2 min-h-10 text-sm text-muted-foreground">{recipe.description || "Chưa có mô tả."}</p>
                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1"><Clock className="size-3" /> {totalTime} phút</span>
                      {recipe.servings != null && (
                        <span className="flex items-center gap-1"><Users className="size-3" /> {recipe.servings} người</span>
                      )}
                      <span>{recipe.stepCount} bước</span>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1" title="Lượt xem"><Eye className="size-3" /> {recipe.viewCount ?? 0}</span>
                      <span className="flex items-center gap-1" title="Lượt lưu"><Heart className="size-3" /> {recipe.bookmarkCount ?? 0}</span>
                      <span className="flex items-center gap-1" title="Bình luận"><MessageCircle className="size-3" /> {commentCounts[recipe.id] ?? "–"}</span>
                      <span className="flex items-center gap-1" title="Đánh giá">
                        <Star className="size-3" /> {recipe.averageRating ? recipe.averageRating.toFixed(1) : "–"}
                        {recipe.ratingCount ? ` (${recipe.ratingCount})` : ""}
                      </span>
                    </div>
                  </CardContent>
                  <div className="flex items-center justify-end gap-1 border-t px-4 py-3">
                    <Button variant="outline" size="sm" onClick={() => navigate(ROUTES.BAKERSTAFF.recipeDetail(recipe.id))}>Xem</Button>
                    <Button variant="outline" size="sm" onClick={() => navigate(ROUTES.BAKERSTAFF.recipeEdit(recipe.id))}>Sửa</Button>
                    <Button
                      variant="outline"
                      size="icon-sm"
                      className="text-destructive hover:text-destructive"
                      disabled={isPending}
                      title="Xóa vĩnh viễn"
                      aria-label="Xóa vĩnh viễn công thức"
                      onClick={() => setDeleteTarget(recipe)}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon-sm" disabled={isPending} aria-label="Thao tác khác">
                          <MoreHorizontal className="size-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        {status === ApiRecipeStatus.Published ? (
                          <DropdownMenuItem onClick={() => handleChangeStatus(recipe, ApiRecipeStatus.Hidden)}>Ẩn</DropdownMenuItem>
                        ) : (
                          <DropdownMenuItem onClick={() => handleChangeStatus(recipe, ApiRecipeStatus.Published)}>Đăng</DropdownMenuItem>
                        )}
                        {status === ApiRecipeStatus.Published && (
                          <DropdownMenuItem onClick={() => handleChangeStatus(recipe, ApiRecipeStatus.Draft)}>Chuyển về nháp</DropdownMenuItem>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </Card>
              )
            })}
          </div>

          <div className="flex flex-col items-center justify-between gap-2 sm:flex-row">
            <p className="text-sm text-muted-foreground">
              Hiển thị {page * PAGE_SIZE + 1}–{page * PAGE_SIZE + recipes.length} / {totalElements} công thức
            </p>
            {totalPages > 1 && (
              <DataPagination page={page + 1} totalPages={totalPages} onPageChange={(p) => setPage(p - 1)} className="sm:mx-0 sm:w-auto" />
            )}
          </div>
        </>
      )}

      <ConfirmationDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title={`Xóa vĩnh viễn "${deleteTarget?.title ?? ""}"?`}
        description={
          <>
            Công thức sẽ bị <b>xóa vĩnh viễn và không khôi phục được</b>, kèm toàn bộ bước làm, ảnh/video, bình luận, đánh giá và
            lượt lưu. Nếu chỉ muốn tạm gỡ khỏi trang công khai, hãy dùng "Ẩn".
          </>
        }
        confirmLabel="Xóa vĩnh viễn"
        cancelLabel="Hủy"
        destructive
        onConfirm={() => void handleDelete()}
      />
    </div>
  )
}
