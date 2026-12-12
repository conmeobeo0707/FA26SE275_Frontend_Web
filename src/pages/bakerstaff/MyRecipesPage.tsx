import { useEffect, useMemo, useState } from "react"
import {
  CheckCircle2,
  ChefHat,
  Clock,
  Download,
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
  Upload,
  Users,
  X,
} from "lucide-react"
import { useNavigate } from "react-router-dom"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { FileUploadCard, type UploadedFile } from "@/components/ui/file-upload-card"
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
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { DataPagination } from "@/components/common/DataPagination"
import { ROUTES } from "@/config/routes"
import { useAuth } from "@/hooks/useAuth"
import { useUrlPage, useUrlState } from "@/hooks/useUrlState"
import { getApiErrorCode, getApiErrorMessage, getRecipeErrorMessage, getRecipeImportRowErrors } from "@/lib/apiError"
import { downloadBlob } from "@/lib/download"
import { RecipeCoverImage } from "@/components/common/RecipeCoverImage"
import { apiDifficultyToUi } from "@/lib/recipeAdapters"
import { RECIPE_STATUS_SOLID_CLASS } from "@/lib/statusStyles"
import { recipeApiService } from "@/services/recipeApiService"
import { recipeCategoryService } from "@/services/recipeCategoryService"
import { recipeCommentService } from "@/services/recipeCommentService"
import { recipeImportService } from "@/services/recipeImportService"
import {
  ApiRecipeStatus,
  type ApiRecipeDifficulty,
  type ApiRecipeSummary,
  type RecipeCategory,
  type RecipeImportResult,
  type RecipeImportRowError,
} from "@/types"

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
const STATUS_BADGE_CLASS: Record<ApiRecipeStatus, string> = RECIPE_STATUS_SOLID_CLASS

const SORT_OPTIONS = [
  { value: "createdAt,desc", label: "Mới nhất" },
  { value: "createdAt,asc", label: "Cũ nhất" },
  { value: "title,asc", label: "Tên A → Z" },
] as const

const ALL = "all"
const STATUS_TAB_VALUES = STATUS_TABS.map((tab) => tab.value)
const SORT_VALUES: string[] = SORT_OPTIONS.map((opt) => opt.value)
const DIFFICULTY_FILTER_VALUES: (ApiRecipeDifficulty | typeof ALL)[] = [ALL, "EASY", "MEDIUM", "HARD"]

type Stage = "idle" | "previewing" | "previewed" | "imported"

/** BE limit for `POST /api/v1/recipes/import`. */
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024

interface RecipeImportDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Called after a real (non-dry-run) import succeeds so the parent can refresh its list. */
  onImported: () => void
}

function RecipeImportDialog({ open, onOpenChange, onImported }: RecipeImportDialogProps) {
  const [upload, setUpload] = useState<UploadedFile | null>(null)
  const [stage, setStage] = useState<Stage>("idle")
  const [preview, setPreview] = useState<RecipeImportResult | null>(null)
  const [rowErrors, setRowErrors] = useState<RecipeImportRowError[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [importedCount, setImportedCount] = useState<number | null>(null)
  const [isDownloadingTemplate, setIsDownloadingTemplate] = useState(false)
  const [isImporting, setIsImporting] = useState(false)

  function resetResult() {
    setStage("idle")
    setPreview(null)
    setRowErrors(null)
    setError(null)
    setImportedCount(null)
  }

  function handleReset() {
    setUpload(null)
    resetResult()
  }

  function handleOpenChange(next: boolean) {
    if (!next) handleReset()
    onOpenChange(next)
  }

  function handleFilesChange(files: File[]) {
    const file = files[0]
    if (!file) return
    resetResult()
    if (!file.name.toLowerCase().endsWith(".xlsx")) {
      setUpload(null)
      setError("Chỉ hỗ trợ file Excel (.xlsx).")
      return
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      setUpload(null)
      setError("File vượt quá 5MB.")
      return
    }
    setUpload({ id: crypto.randomUUID(), file, progress: 100, status: "completed" })
  }

  async function handleDownloadTemplate() {
    setIsDownloadingTemplate(true)
    try {
      const blob = await recipeImportService.downloadTemplate()
      downloadBlob(blob, "recipe-import-template.xlsx")
    } catch (err) {
      setError(getApiErrorMessage(err, "Không thể tải template. Vui lòng thử lại."))
    } finally {
      setIsDownloadingTemplate(false)
    }
  }

  async function handlePreview() {
    if (!upload) return
    setStage("previewing")
    setError(null)
    setRowErrors(null)
    try {
      const result = await recipeImportService.import(upload.file, true)
      setPreview(result)
      setStage("previewed")
    } catch (err) {
      const errors = getRecipeImportRowErrors(err)
      if (errors) setRowErrors(errors)
      else setError(getApiErrorMessage(err, "File không hợp lệ. Vui lòng kiểm tra lại."))
      setStage("idle")
    }
  }

  async function handleConfirmImport() {
    if (!upload) return
    setIsImporting(true)
    setError(null)
    try {
      const result = await recipeImportService.import(upload.file, false)
      setImportedCount(result.importedCount)
      setStage("imported")
      onImported()
    } catch (err) {
      const errors = getRecipeImportRowErrors(err)
      if (errors) setRowErrors(errors)
      else setError(getApiErrorMessage(err, "Import thất bại. Không có công thức nào được tạo."))
    } finally {
      setIsImporting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Import công thức từ Excel</DialogTitle>
          <DialogDescription>Tải nhiều công thức lên cùng lúc bằng file Excel theo mẫu có sẵn.</DialogDescription>
        </DialogHeader>

        {stage === "imported" && importedCount !== null ? (
          <div className="flex flex-col items-center gap-3 py-8 text-center">
            <CheckCircle2 className="size-10 text-success" />
            <p className="text-lg font-medium">Đã tạo {importedCount} công thức ở trạng thái Nháp</p>
            <p className="max-w-md text-sm text-muted-foreground">
              Các công thức này chưa được công khai. Xem lại trong tab "Nháp" và đăng từng công thức.
            </p>
            <div className="flex gap-2">
              <Button type="button" variant="outline" onClick={handleReset}>
                Import file khác
              </Button>
              <Button type="button" onClick={() => handleOpenChange(false)}>
                Đóng
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
              <p className="text-sm text-muted-foreground">
                Hãy tải lại file mẫu mới. Đơn vị chọn từ danh sách hoặc gõ tên gọi khác (vd: g, gram). Chỉ nguyên
                liệu, dụng cụ, đơn vị đã duyệt mới được nhận.
              </p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="shrink-0"
                onClick={handleDownloadTemplate}
                disabled={isDownloadingTemplate}
              >
                <Download className="size-4" /> Tải template Excel
              </Button>
            </div>

            <FileUploadCard
              multiple={false}
              accept=".xlsx"
              title="File Excel công thức"
              description="Chọn file .xlsx theo template"
              hint="Chỉ .xlsx, tối đa 5MB, tối đa 50 công thức"
              files={upload ? [upload] : []}
              onFilesChange={handleFilesChange}
              onFileRemove={handleReset}
            />

            {error && <p className="text-sm text-destructive">{error}</p>}

            {rowErrors && rowErrors.length > 0 && (
              <div className="flex flex-col gap-3">
                <p className="text-sm font-medium text-destructive">
                  File có {rowErrors.length} lỗi — chưa có công thức nào được tạo. Sửa file rồi thử lại.
                </p>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Sheet</TableHead>
                      <TableHead>Dòng</TableHead>
                      <TableHead>Cột</TableHead>
                      <TableHead>Lỗi</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rowErrors.map((rowError, i) => (
                      <TableRow key={i}>
                        <TableCell>{rowError.sheetName ?? "—"}</TableCell>
                        <TableCell>{rowError.rowNumber ?? "—"}</TableCell>
                        <TableCell>{rowError.column ?? "—"}</TableCell>
                        <TableCell>{rowError.message}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}

            {stage === "previewed" && preview && (
              <div className="rounded-lg border p-4">
                <p className="text-sm font-medium">File hợp lệ — sẽ tạo {preview.importedCount} công thức (ở trạng thái Nháp)</p>
                <div className="mt-2 flex max-h-64 flex-col gap-1 overflow-y-auto text-sm">
                  {/* `id` is null on dry-run, so key by index. */}
                  {preview.recipes.map((recipe, i) => (
                    <details key={`${i}-${recipe.title}`} className="rounded-md px-2 py-1 hover:bg-muted/50">
                      <summary className="cursor-pointer">
                        {recipe.title}{" "}
                        <span className="text-muted-foreground">({recipe.ingredients.length} nguyên liệu)</span>
                      </summary>
                      {recipe.ingredients.length > 0 ? (
                        <ul className="mt-1 list-disc space-y-0.5 pl-6 text-muted-foreground">
                          {recipe.ingredients.map((ing, j) => (
                            <li key={`${j}-${ing.ingredientId}`}>
                              {ing.quantity} {ing.unitName} {ing.ingredientName}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="mt-1 pl-6 text-muted-foreground">Không có nguyên liệu.</p>
                      )}
                    </details>
                  ))}
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2">
              {stage === "previewed" ? (
                <Button type="button" onClick={handleConfirmImport} disabled={isImporting}>
                  <Upload className="size-4" />
                  {isImporting ? "Đang import..." : "Xác nhận import"}
                </Button>
              ) : (
                <Button type="button" onClick={handlePreview} disabled={!upload || stage === "previewing"}>
                  <FileSpreadsheet className="size-4" />
                  {stage === "previewing" ? "Đang kiểm tra..." : "Xem trước"}
                </Button>
              )}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}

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

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Công thức của tôi</h1>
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
