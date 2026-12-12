import { useCallback, useEffect, useMemo, useState } from "react"
import type { ComponentProps, ReactNode } from "react"
import axios from "axios"
import {
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Loader2,
  Pencil,
  Plus,
  RotateCw,
  Search,
  ShieldAlert,
  Tags,
  Trash2,
  Upload,
  X,
} from "lucide-react"
import { toast } from "sonner"

import { ConfirmationDialog } from "@/components/common/ConfirmationDialog"
import { DataPagination } from "@/components/common/DataPagination"
import { PageHeader } from "@/components/common/PageHeader"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { FileUploadCard } from "@/components/ui/file-upload-card"
import type { UploadedFile } from "@/components/ui/file-upload-card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { LinesSkeleton, TableRowsSkeleton } from "@/components/ui/skeleton-patterns"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useUrlState } from "@/hooks/useUrlState"
import {
  getApiErrorCode,
  getApiErrorStatus,
  getRecipeErrorMessage,
  getRecipeImportRowErrors,
  readBlobError,
} from "@/lib/apiError"
import { catalogNameDialogCopy } from "@/lib/catalogCopy"
import type { CatalogNameDialogMode } from "@/lib/catalogCopy"
import { downloadBlob } from "@/lib/download"
import { LIST_PAGE_SIZE } from "@/lib/pagination"
import { STATUS_TONE_CLASS } from "@/lib/statusStyles"
import { cn } from "@/lib/utils"
import { VEGETARIAN_STATUS_LABEL, VEGETARIAN_STATUS_TONE, VEGETARIAN_STATUSES } from "@/lib/vegetarianStatus"
import { allergenService } from "@/services/allergenService"
import { catalogImportService } from "@/services/catalogImportService"
import { ingredientService } from "@/services/ingredientService"
import { recipeCategoryService } from "@/services/recipeCategoryService"
import { toolService } from "@/services/toolService"
import { unitService } from "@/services/unitService"
import { CatalogStatus, VegetarianStatus } from "@/types"
import type {
  Allergen,
  ApiPageResponse,
  ApproveCatalogItemRequest,
  CatalogImportAction,
  CatalogImportResource,
  CatalogImportResult,
  Ingredient,
  MeasurementUnit,
  PageParams,
  RecipeImportRowError,
} from "@/types"

/** Ingredients, tools and recipe categories; units have their own limit. */
const NAME_MAX_LENGTH = 150

// ---- List state ------------------------------------------------------------------------------------------

/**
 * Debounced search + paging state for one catalog tab. `fetchPage` must be referentially stable (a module-level
 * service method, or a `useCallback`) — a new reference refetches. Sorted by `name,asc`.
 */
function useCatalogList<T>(
  fetchPage: (search: string | undefined, params: PageParams) => Promise<ApiPageResponse<T>>,
  loadErrorMessage: string,
) {
  const [searchInput, setSearchInput] = useState("")
  const [search, setSearch] = useState("")
  const [page, setPage] = useState(0)
  const [items, setItems] = useState<T[]>([])
  const [totalPages, setTotalPages] = useState(0)
  const [totalElements, setTotalElements] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim())
      setPage(0)
    }, 400)
    return () => clearTimeout(timer)
  }, [searchInput])

  useEffect(() => {
    let cancelled = false
    setIsLoading(true)
    setLoadError(null)
    fetchPage(search || undefined, { page, size: LIST_PAGE_SIZE, sort: "name,asc" })
      .then((res) => {
        if (cancelled) return
        // The last item of the last page was removed — step back instead of showing an empty page.
        if (res.content.length === 0 && page > 0 && res.totalPages > 0) {
          setPage(Math.min(page - 1, res.totalPages - 1))
          return
        }
        setItems(res.content)
        setTotalPages(res.totalPages)
        setTotalElements(res.totalElements)
        setIsLoading(false)
      })
      .catch((err) => {
        if (cancelled) return
        setLoadError(getRecipeErrorMessage(err, loadErrorMessage))
        setIsLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [fetchPage, loadErrorMessage, search, page, reloadKey])

  const reload = useCallback(() => setReloadKey((k) => k + 1), [])

  return {
    searchInput,
    setSearchInput,
    search,
    page,
    setPage,
    items,
    setItems,
    totalPages,
    totalElements,
    isLoading,
    loadError,
    reload,
    /** 1-based row number for the item at `index` on the current page. */
    rowNumber: (index: number) => page * LIST_PAGE_SIZE + index + 1,
  }
}

/**
 * `useCatalogList` plus the PUBLISHED / AI_GENERATED filter of the approvable catalogs (ingredients, tools,
 * units). With `approvable = false` no `status` is sent and the view stays on PUBLISHED.
 */
function useApprovableCatalogList<T>(
  fetchPage: (search: string | undefined, params: PageParams & { status?: CatalogStatus }) => Promise<ApiPageResponse<T>>,
  loadErrorMessage: string,
  approvable = true,
) {
  const [status, setStatus] = useState<CatalogStatus>(CatalogStatus.Published)
  const fetchWithStatus = useCallback(
    (search: string | undefined, params: PageParams) => fetchPage(search, approvable ? { ...params, status } : params),
    [fetchPage, approvable, status],
  )
  const list = useCatalogList(fetchWithStatus, loadErrorMessage)
  const { setPage } = list

  const changeStatus = useCallback(
    (next: CatalogStatus) => {
      setStatus(next)
      setPage(0)
    },
    [setPage],
  )

  return { ...list, status, changeStatus, isPendingView: status === CatalogStatus.AiGenerated }
}

// ---- Shared by the tabs ----------------------------------------------------------------------------------

const STATUS_FILTERS: { value: CatalogStatus; label: string }[] = [
  { value: CatalogStatus.Published, label: "Đã duyệt" },
  { value: CatalogStatus.AiGenerated, label: "Chờ duyệt" },
]

/** PUBLISHED / AI_GENERATED segmented filter for the approvable catalogs (shared `Tabs`, colors inverted: active = primary fill). */
function CatalogStatusFilter({ value, onChange }: { value: CatalogStatus; onChange: (next: CatalogStatus) => void }) {
  return (
    <Tabs value={value} onValueChange={(next) => onChange(next as CatalogStatus)} className="shrink-0">
      <TabsList aria-label="Lọc theo trạng thái" className="border bg-background">
        {STATUS_FILTERS.map((filter) => (
          <TabsTrigger
            key={filter.value}
            value={filter.value}
            className="px-3 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground"
          >
            {filter.label}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  )
}

/** Item name with an "AI tạo" badge while it awaits approval. */
function CatalogNameCell({ name, status }: { name: string; status?: CatalogStatus }) {
  return (
    <span className="flex items-center gap-2">
      {name}
      {status === CatalogStatus.AiGenerated && <Badge variant="outline">AI tạo</Badge>}
    </span>
  )
}

interface CatalogRowActionsProps {
  item: { name: string; status?: CatalogStatus; usageCount?: number }
  /** Shown only for AI_GENERATED items. */
  onApprove?: () => void
  onAliases?: () => void
  /** Ingredients only. */
  onAllergens?: () => void
  onRename: () => void
  onDelete: () => void
}

/**
 * Duyệt / Dị ứng / Tên gọi khác / Đổi tên / Xóa. Delete is disabled while `usageCount > 0` — the BE refuses it with
 * `*_IN_USE` anyway.
 */
function CatalogRowActions({ item, onApprove, onAliases, onAllergens, onRename, onDelete }: CatalogRowActionsProps) {
  const inUse = (item.usageCount ?? 0) > 0
  return (
    <div className="flex justify-end gap-1">
      {onApprove && item.status === CatalogStatus.AiGenerated && (
        <Button variant="ghost" size="sm" onClick={onApprove}>
          <CheckCircle2 className="size-4" /> Duyệt
        </Button>
      )}
      {onAllergens && (
        <Button variant="ghost" size="sm" onClick={onAllergens}>
          <ShieldAlert className="size-4" /> Dị ứng
        </Button>
      )}
      {onAliases && (
        <Button variant="ghost" size="sm" onClick={onAliases}>
          <Tags className="size-4" /> Tên gọi khác
        </Button>
      )}
      <Button variant="ghost" size="icon-sm" title="Đổi tên" aria-label={`Đổi tên ${item.name}`} onClick={onRename}>
        <Pencil className="size-4" />
      </Button>
      <Button
        variant="ghost"
        size="icon-sm"
        className="text-destructive hover:text-destructive"
        title={inUse ? `Đang được dùng ở ${item.usageCount} dòng công thức — không thể xóa` : "Xóa"}
        aria-label={`Xóa ${item.name}`}
        disabled={inUse}
        onClick={onDelete}
      >
        <Trash2 className="size-4" />
      </Button>
    </div>
  )
}

/** The parts of `useCatalogList`'s result the shell reads. */
interface CatalogListState {
  searchInput: string
  setSearchInput(value: string): void
  isLoading: boolean
  loadError: string | null
  reload(): void
  items: readonly unknown[]
  page: number
  totalPages: number
  setPage(page: number): void
}

interface CatalogListShellProps {
  list: CatalogListState
  searchPlaceholder: string
  /** e.g. "12 đơn vị" — shown once loaded. */
  countLabel: string
  addLabel: string
  onAdd: () => void
  actionError: string | null
  onDismissError: () => void
  emptyMessage: string
  skeletonColumns: ComponentProps<typeof TableRowsSkeleton>["columns"]
  /** The `<TableHeader>` of the populated table — kept visible (with skeleton rows below it) while loading. */
  tableHeader?: ReactNode
  /** Extra controls left of the count (e.g. a status filter). */
  filters?: ReactNode
  /** Extra buttons left of the add button. */
  extraActions?: ReactNode
  /** The populated table. */
  children: ReactNode
}

/** Search bar, add button, error banner, loading / error / empty states and pagination around a catalog table. */
function CatalogListShell({
  list,
  searchPlaceholder,
  countLabel,
  addLabel,
  onAdd,
  actionError,
  onDismissError,
  emptyMessage,
  skeletonColumns,
  tableHeader,
  filters,
  extraActions,
  children,
}: CatalogListShellProps) {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex w-full flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative w-full sm:max-w-sm">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input aria-label={searchPlaceholder} className="pl-9" placeholder={searchPlaceholder} value={list.searchInput} onChange={(e) => list.setSearchInput(e.target.value)} />
          </div>
          {filters}
        </div>
        <div className="flex shrink-0 items-center gap-3">
          {!list.isLoading && !list.loadError && <p className="text-sm text-muted-foreground">{countLabel}</p>}
          {extraActions}
          <Button onClick={onAdd}>
            <Plus className="size-4" /> {addLabel}
          </Button>
        </div>
      </div>

      {actionError && (
        <div className="flex items-start justify-between gap-2 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          <span>{actionError}</span>
          <button type="button" onClick={onDismissError} aria-label="Đóng"><X className="size-4" /></button>
        </div>
      )}

      <Card className="py-0">
        <CardContent className="p-0">
          {list.isLoading ? (
            tableHeader ? (
              <Table>
                {tableHeader}
                <TableBody>
                  <TableRow className="hover:bg-transparent">
                    <TableCell colSpan={skeletonColumns.length} className="p-0">
                      <TableRowsSkeleton columns={skeletonColumns} rows={8} />
                    </TableCell>
                  </TableRow>
                </TableBody>
              </Table>
            ) : (
              <TableRowsSkeleton columns={skeletonColumns} rows={8} />
            )
          ) : list.loadError ? (
            <div className="flex flex-col items-center gap-3 py-16 text-center">
              <p className="text-sm text-destructive">{list.loadError}</p>
              <Button variant="outline" onClick={list.reload}><RotateCw className="size-4" /> Thử lại</Button>
            </div>
          ) : list.items.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-16 text-center">
              <p className="text-sm text-muted-foreground">{emptyMessage}</p>
            </div>
          ) : (
            children
          )}
        </CardContent>
      </Card>

      {list.totalPages > 1 && <DataPagination page={list.page + 1} totalPages={list.totalPages} onPageChange={(p) => list.setPage(p - 1)} />}
    </div>
  )
}

const MAX_ALIASES = 20

interface CatalogNameDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string
  /** Field label, e.g. "Tên đơn vị". */
  label: string
  placeholder?: string
  maxLength: number
  initialName: string
  /** Set to show the comma-separated "other names" field (create only). */
  aliasPlaceholder?: string
  aliasMaxLength?: number
  submitLabel: string
  /** Fallback when the BE error has no mapped message. */
  errorFallback: string
  onSubmit: (name: string, aliases: string[]) => Promise<void>
}

/** Name (+ optional aliases) form shared by the create / rename / approve flows of the catalog tabs. */
function CatalogNameDialog({
  open,
  onOpenChange,
  title,
  description,
  label,
  placeholder,
  maxLength,
  initialName,
  aliasPlaceholder,
  aliasMaxLength = maxLength,
  submitLabel,
  errorFallback,
  onSubmit,
}: CatalogNameDialogProps) {
  const [name, setName] = useState("")
  const [aliasText, setAliasText] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    if (!open) return
    setName(initialName)
    setAliasText("")
    setError(null)
  }, [open, initialName])

  async function handleSubmit() {
    const trimmed = name.trim()
    if (!trimmed) return setError(`Vui lòng nhập ${label.toLowerCase()}.`)
    const aliases = aliasText
      .split(",")
      .map((alias) => alias.trim())
      .filter(Boolean)
    if (aliases.length > MAX_ALIASES) return setError(`Tối đa ${MAX_ALIASES} tên gọi khác.`)
    if (aliases.some((alias) => alias.length > aliasMaxLength)) return setError(`Mỗi tên gọi khác tối đa ${aliasMaxLength} ký tự.`)
    setIsSubmitting(true)
    setError(null)
    try {
      await onSubmit(trimmed, aliases)
      onOpenChange(false)
    } catch (err) {
      setError(getRecipeErrorMessage(err, errorFallback))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !isSubmitting && onOpenChange(next)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        {error && <p className="text-sm text-destructive">{error}</p>}
        <div className="grid gap-2">
          <Label htmlFor="catalog-name">{label} <span className="text-destructive">*</span></Label>
          <Input
            id="catalog-name"
            autoFocus
            maxLength={maxLength}
            placeholder={placeholder}
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && void handleSubmit()}
          />
        </div>
        {aliasPlaceholder !== undefined && (
          <div className="grid gap-2">
            <Label htmlFor="catalog-aliases">Tên gọi khác (không bắt buộc)</Label>
            <Input id="catalog-aliases" placeholder={aliasPlaceholder} value={aliasText} onChange={(e) => setAliasText(e.target.value)} />
          </div>
        )}
        <DialogFooter>
          <Button variant="outline" disabled={isSubmitting} onClick={() => onOpenChange(false)}>Hủy</Button>
          <Button disabled={isSubmitting} onClick={() => void handleSubmit()}>
            {isSubmitting && <Loader2 className="size-4 animate-spin" />}
            {submitLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

interface AliasItem {
  id: string
  alias: string
  languageCode?: string
}

/** The alias half of `ingredientService` / `unitService` — module-level objects, so stable across renders. */
interface CatalogAliasService<A extends AliasItem> {
  listAliases(ownerId: string): Promise<A[]>
  addAlias(ownerId: string, payload: { alias: string; languageCode?: string }): Promise<A>
  removeAlias(ownerId: string, aliasId: string): Promise<void>
}

interface CatalogAliasDialogProps<A extends AliasItem> {
  /** The catalog item whose aliases are edited; `null` closes the dialog. */
  owner: { id: string; name: string } | null
  onClose: () => void
  service: CatalogAliasService<A>
  description: string
  maxLength: number
  /** Ingredients carry an optional language code per alias; units don't. */
  showLanguage?: boolean
}

function CatalogAliasDialog<A extends AliasItem>({ owner, onClose, service, description, maxLength, showLanguage }: CatalogAliasDialogProps<A>) {
  const [aliases, setAliases] = useState<A[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [newAlias, setNewAlias] = useState("")
  const [newLang, setNewLang] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [forbidden, setForbidden] = useState(false)

  useEffect(() => {
    if (!owner) return
    let cancelled = false
    setAliases([])
    setIsLoading(true)
    setError(null)
    setForbidden(false)
    setNewAlias("")
    setNewLang("")
    service
      .listAliases(owner.id)
      .then((list) => {
        if (!cancelled) setAliases(list)
      })
      .catch((err) => {
        if (cancelled) return
        if (getApiErrorStatus(err) === 403) setForbidden(true)
        else setError(getRecipeErrorMessage(err, "Không thể tải danh sách tên gọi khác."))
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [owner, service])

  async function handleAdd() {
    const alias = newAlias.trim()
    if (!alias || !owner) return
    setError(null)
    setIsSubmitting(true)
    try {
      const payload = showLanguage ? { alias, languageCode: newLang.trim() || undefined } : { alias }
      const created = await service.addAlias(owner.id, payload)
      setAliases((current) => [...current, created])
      setNewAlias("")
    } catch (err) {
      if (getApiErrorStatus(err) === 403) setForbidden(true)
      else setError(getRecipeErrorMessage(err, "Không thể thêm tên gọi khác."))
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleRemove(alias: A) {
    if (!owner) return
    setError(null)
    try {
      await service.removeAlias(owner.id, alias.id)
      setAliases((current) => current.filter((a) => a.id !== alias.id))
    } catch (err) {
      setError(getRecipeErrorMessage(err, "Không thể xóa tên gọi khác này."))
    }
  }

  return (
    <Dialog open={!!owner} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Tên gọi khác — "{owner?.name}"</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        {forbidden ? (
          <p className="rounded-md border border-warning/30 bg-warning/10 px-3 py-2 text-sm text-warning">
            Tài khoản của bạn không có quyền quản lý tên gọi khác.
          </p>
        ) : (
          <>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <div className="flex max-h-64 flex-col gap-2 overflow-y-auto">
              {isLoading ? (
                <LinesSkeleton lines={2} className="h-8 w-full" />
              ) : aliases.length === 0 ? (
                <p className="text-sm text-muted-foreground">Chưa có tên gọi khác.</p>
              ) : (
                aliases.map((alias) => (
                  <div key={alias.id} className="flex items-center justify-between gap-2 rounded-md border px-3 py-1.5 text-sm">
                    <span className="flex items-center gap-2">
                      {alias.alias}
                      {alias.languageCode && <Badge variant="outline" className="uppercase">{alias.languageCode}</Badge>}
                    </span>
                    <Button variant="ghost" size="icon-sm" aria-label={`Xóa ${alias.alias}`} onClick={() => void handleRemove(alias)}>
                      <X className="size-4" />
                    </Button>
                  </div>
                ))
              )}
            </div>
            <div className="grid gap-2">
              <Label htmlFor="catalog-new-alias">Thêm tên gọi khác</Label>
              <div className="flex gap-2">
                <Input
                  id="catalog-new-alias"
                  placeholder="Tên gọi khác..."
                  maxLength={maxLength}
                  value={newAlias}
                  onChange={(e) => setNewAlias(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && void handleAdd()}
                />
                {showLanguage && (
                  <Input aria-label="Ngôn ngữ (vi/en)" className="w-20" placeholder="vi/en" maxLength={10} value={newLang} onChange={(e) => setNewLang(e.target.value)} />
                )}
                <Button disabled={isSubmitting || !newAlias.trim()} onClick={() => void handleAdd()}>Thêm</Button>
              </div>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}

/** BE limit for the catalog import file. The 1000-row limit is left to the BE. */
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024

const RESOURCES: Record<CatalogImportResource, { noun: string; hasAlias: boolean; hasPublish: boolean }> = {
  ingredients: { noun: "nguyên liệu", hasAlias: true, hasPublish: true },
  units: { noun: "đơn vị", hasAlias: true, hasPublish: true },
  tools: { noun: "dụng cụ", hasAlias: false, hasPublish: true },
  "recipe-categories": { noun: "danh mục", hasAlias: false, hasPublish: false },
}

const ACTION_LABEL: Record<CatalogImportAction, string> = { CREATED: "Thêm mới", PUBLISHED: "Duyệt", SKIPPED: "Bỏ qua" }
const COLUMN_LABEL: Record<string, string> = { A: "A (Tên)", B: "B (Alias)" }

/** The BE writes its import 400 messages in Vietnamese, so those are shown as they are. */
function importErrorMessage(error: unknown, fallback: string): string {
  if (axios.isAxiosError<{ message?: string }>(error) && error.response?.status === 400 && error.response.data?.message) {
    return error.response.data.message
  }
  return getRecipeErrorMessage(error, fallback)
}

interface CatalogImportButtonProps {
  resource: CatalogImportResource
  /** Called after a real (non-dry-run) import so the list can reload. */
  onImported: () => void
}

/** "Import Excel" button plus its dialog: template → pick file → dry run → confirm. */
function CatalogImportButton({ resource, onImported }: CatalogImportButtonProps) {
  const { noun, hasAlias, hasPublish } = RESOURCES[resource]
  const [open, setOpen] = useState(false)
  const [upload, setUpload] = useState<UploadedFile | null>(null)
  const [preview, setPreview] = useState<CatalogImportResult | null>(null)
  const [imported, setImported] = useState<CatalogImportResult | null>(null)
  const [rowErrors, setRowErrors] = useState<RecipeImportRowError[]>([])
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState<"template" | "preview" | "import" | null>(null)

  function resetResult() {
    setPreview(null)
    setImported(null)
    setRowErrors([])
    setError(null)
  }

  function handleReset() {
    setUpload(null)
    resetResult()
  }

  function handleOpenChange(next: boolean) {
    // A request in flight would write its result into the reset dialog.
    if (!next && (busy === "preview" || busy === "import")) return
    if (!next) handleReset()
    setOpen(next)
  }

  function handleFilesChange(files: File[]) {
    const file = files[0]
    if (!file || busy) return
    handleReset()
    if (!file.name.toLowerCase().endsWith(".xlsx")) return setError("Chỉ hỗ trợ file Excel (.xlsx).")
    if (file.size > MAX_FILE_SIZE_BYTES) return setError("File vượt quá 5MB.")
    setUpload({ id: crypto.randomUUID(), file, progress: 100, status: "completed" })
  }

  async function handleDownloadTemplate() {
    setBusy("template")
    setError(null)
    try {
      downloadBlob(await catalogImportService.downloadTemplate(resource), `${resource}-import-template.xlsx`)
    } catch (err) {
      setError(getRecipeErrorMessage(await readBlobError(err), "Không thể tải file mẫu. Vui lòng thử lại."))
    } finally {
      setBusy(null)
    }
  }

  async function runImport(dryRun: boolean) {
    if (!upload) return
    setBusy(dryRun ? "preview" : "import")
    resetResult()
    try {
      const result = await catalogImportService.import(resource, upload.file, dryRun)
      if (dryRun) {
        setPreview(result)
      } else {
        setImported(result)
        onImported()
      }
    } catch (err) {
      // The preview is already cleared, so a failed commit has to be previewed again.
      setRowErrors(getRecipeImportRowErrors(err) ?? [])
      setError(importErrorMessage(err, "Không thể import file. Chưa có dữ liệu nào được lưu."))
    } finally {
      setBusy(null)
    }
  }

  function summary(result: CatalogImportResult) {
    return [
      `Thêm mới: ${result.createdCount}`,
      hasPublish && `Duyệt: ${result.publishedCount}`,
      `Bỏ qua: ${result.skippedCount}`,
      hasAlias && `Alias thêm: ${result.aliasesAddedCount}`,
    ]
      .filter(Boolean)
      .join(" · ")
  }

  // File-level errors have no row: their text goes in the list under the message instead of the table.
  const fileErrors = rowErrors.filter((e) => e.rowNumber === null)
  const lineErrors = rowErrors.filter((e) => e.rowNumber !== null)

  return (
    <>
      <Button type="button" variant="outline" onClick={() => setOpen(true)}>
        <Upload className="size-4" /> Import Excel
      </Button>

      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Import {noun} từ Excel</DialogTitle>
            <DialogDescription>
              Nhập ở sheet NhapLieu từ dòng 2, không đổi tên sheet.
              {hasAlias && " Nhiều alias cách nhau bằng dấu chấm phẩy (;)."}
            </DialogDescription>
          </DialogHeader>

          {imported ? (
            <div className="flex flex-col items-center gap-3 py-8 text-center">
              <CheckCircle2 className="size-10 text-success" />
              <p className="text-lg font-medium">Import thành công</p>
              <p className="text-sm text-muted-foreground">{summary(imported)}</p>
              {resource === "ingredients" && imported.createdCount + imported.publishedCount > 0 && (
                <p className="rounded-md border border-warning/30 bg-warning/10 px-3 py-2 text-sm">
                  File import không có cột dị ứng. Hãy lọc “Chưa có thông tin dị ứng” để gắn bổ sung.
                </p>
              )}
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
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="self-start"
                disabled={busy !== null}
                onClick={handleDownloadTemplate}
              >
                <Download className="size-4" /> {busy === "template" ? "Đang tải..." : "Tải file mẫu"}
              </Button>

              <FileUploadCard
                multiple={false}
                accept=".xlsx"
                title={`File Excel ${noun}`}
                description="Chọn file .xlsx theo file mẫu"
                hint="Chỉ .xlsx, tối đa 5MB và 1000 dòng"
                files={upload ? [upload] : []}
                onFilesChange={handleFilesChange}
                onFileRemove={() => !busy && handleReset()}
              />

              {error && <p className="text-sm text-destructive">{error}</p>}
              {fileErrors.map((fileError, i) =>
                fileError.message === error ? null : (
                  <p key={i} className="text-sm text-destructive">
                    {fileError.message}
                  </p>
                ),
              )}

              {lineErrors.length > 0 && (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Dòng</TableHead>
                      <TableHead>Cột</TableHead>
                      <TableHead>Lỗi</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {lineErrors.map((rowError, i) => (
                      <TableRow key={i}>
                        <TableCell>{rowError.rowNumber}</TableCell>
                        <TableCell>{rowError.column ? (COLUMN_LABEL[rowError.column] ?? rowError.column) : "—"}</TableCell>
                        <TableCell className="whitespace-normal">{rowError.message}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}

              {preview && (
                <div className="flex flex-col gap-2">
                  <p className="text-sm font-medium">File hợp lệ. {summary(preview)}</p>
                  <div className="max-h-64 overflow-y-auto rounded-lg border">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Dòng</TableHead>
                          <TableHead>Tên</TableHead>
                          <TableHead>Xử lý</TableHead>
                          {hasAlias && <TableHead>Alias được thêm</TableHead>}
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {preview.rows.map((row) => (
                          <TableRow key={row.rowNumber}>
                            <TableCell>{row.rowNumber}</TableCell>
                            <TableCell className="whitespace-normal">{row.name}</TableCell>
                            <TableCell>{ACTION_LABEL[row.action]}</TableCell>
                            {hasAlias && (
                              <TableCell className="whitespace-normal">{row.aliasesAdded?.join(", ") || "—"}</TableCell>
                            )}
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </div>
              )}

              <div className="flex justify-end">
                {preview ? (
                  <Button type="button" disabled={busy !== null} onClick={() => runImport(false)}>
                    <Upload className="size-4" /> Xác nhận import
                  </Button>
                ) : (
                  <Button type="button" disabled={!upload || busy !== null} onClick={() => runImport(true)}>
                    <FileSpreadsheet className="size-4" />
                    {busy === "preview" ? "Đang kiểm tra..." : busy === "import" ? "Đang import..." : "Xem trước"}
                  </Button>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}

// ---- Ingredients -----------------------------------------------------------------------------------------

// BE `IngredientRequest.allergenIds` @Size(max = 20).
const MAX_ALLERGENS = 20

interface IngredientAllergenDialogProps {
  /** The ingredient being edited; `null` closes the dialog. */
  ingredient: Ingredient | null
  onClose: () => void
  onSaved: (saved: Ingredient) => void
}

/**
 * Tags allergens on one ingredient (`PUT /api/v1/ingredients/{id}` with `allergenIds`, which replaces the set).
 * The options are the active allergens plus the ones already tagged: `GET /allergens` omits inactive ones, and
 * building the list from it alone would silently drop a deactivated allergen on save. The BE keeps an already
 * tagged allergen even when inactive, but won't accept it again once removed.
 */
function IngredientAllergenDialog({ ingredient, onClose, onSaved }: IngredientAllergenDialogProps) {
  const [active, setActive] = useState<Allergen[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [isSaving, setIsSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)

  const ingredientId = ingredient?.id

  useEffect(() => {
    if (!ingredientId) return
    setSaveError(null)
    setSelected(new Set((ingredient?.allergens ?? []).map((a) => a.id)))
    // Only re-seed when a different ingredient is opened.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ingredientId])

  useEffect(() => {
    if (!ingredientId) return
    let cancelled = false
    setIsLoading(true)
    setLoadError(null)
    allergenService
      .listActive()
      .then((list) => {
        if (!cancelled) setActive(list)
      })
      .catch((err) => {
        if (!cancelled) setLoadError(getRecipeErrorMessage(err, "Không tải được danh mục chất gây dị ứng."))
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [ingredientId, reloadKey])

  const options = useMemo(() => {
    const byId = new Map<string, Allergen>()
    for (const allergen of active) byId.set(allergen.id, allergen)
    for (const allergen of ingredient?.allergens ?? []) if (!byId.has(allergen.id)) byId.set(allergen.id, allergen)
    return [...byId.values()].sort((a, b) => a.name.localeCompare(b.name, "vi"))
  }, [active, ingredient])

  const isFull = selected.size >= MAX_ALLERGENS

  function toggle(id: string, checked: boolean) {
    setSelected((current) => {
      const next = new Set(current)
      if (checked) next.add(id)
      else next.delete(id)
      return next
    })
  }

  async function dropUnavailable() {
    try {
      const list = await allergenService.listActive()
      const allowed = new Set([...list, ...(ingredient?.allergens ?? [])].map((a) => a.id))
      setActive(list)
      setSelected((current) => new Set([...current].filter((id) => allowed.has(id))))
    } catch {
      // Keep the current list; the save error is already shown.
    }
  }

  async function handleSave() {
    if (!ingredient) return
    setIsSaving(true)
    setSaveError(null)
    try {
      const saved = await ingredientService.update(ingredient.id, { name: ingredient.name, allergenIds: [...selected] })
      onSaved(saved)
      onClose()
    } catch (err) {
      setSaveError(getRecipeErrorMessage(err, "Không lưu được thông tin dị ứng. Vui lòng thử lại."))
      // An allergen switched off since the dialog opened: reload the list and untick it.
      if (getApiErrorCode(err) === "INVALID_ALLERGEN_SELECTION") await dropUnavailable()
    } finally {
      setIsSaving(false)
    }
  }

  function renderOptions() {
    if (isLoading) return <LinesSkeleton lines={4} />
    if (loadError) {
      return (
        <div className="flex flex-col items-center gap-3 py-6 text-center">
          <p className="text-sm text-destructive">{loadError}</p>
          <Button variant="outline" size="sm" onClick={() => setReloadKey((k) => k + 1)}>
            <RotateCw className="size-4" /> Thử lại
          </Button>
        </div>
      )
    }
    if (options.length === 0) {
      return (
        <p className="py-6 text-center text-sm text-muted-foreground">
          Chưa có chất gây dị ứng nào trong danh mục. Admin cần tạo danh mục trước.
        </p>
      )
    }
    return (
      <ul className="flex max-h-80 flex-col gap-1 overflow-y-auto pr-1">
        {options.map((allergen) => {
          const checked = selected.has(allergen.id)
          const inputId = `ingredient-allergen-${allergen.id}`
          return (
            <li key={allergen.id}>
              <label
                htmlFor={inputId}
                className="flex cursor-pointer items-start gap-3 rounded-md px-2 py-2 hover:bg-muted/50 has-disabled:cursor-not-allowed"
              >
                <Checkbox
                  id={inputId}
                  className="mt-0.5"
                  checked={checked}
                  disabled={isSaving || (!checked && isFull)}
                  onCheckedChange={(value) => toggle(allergen.id, value === true)}
                />
                <span className="flex min-w-0 flex-col">
                  <span className="flex items-center gap-2 text-sm font-medium">
                    {allergen.name}
                    {!allergen.active && <Badge className={STATUS_TONE_CLASS.neutral}>Ngừng sử dụng</Badge>}
                  </span>
                  {allergen.description && <span className="text-xs text-muted-foreground">{allergen.description}</span>}
                </span>
              </label>
            </li>
          )
        })}
      </ul>
    )
  }

  const hasInactive = options.some((a) => !a.active)

  return (
    <Dialog open={!!ingredient} onOpenChange={(open) => !open && !isSaving && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Chất gây dị ứng của “{ingredient?.name ?? ""}”</DialogTitle>
          <DialogDescription>
            Món chứa nguyên liệu này sẽ được cảnh báo cho khách đã khai báo dị ứng. Bỏ chọn hết nếu nguyên liệu không chứa chất nào.
          </DialogDescription>
        </DialogHeader>

        {saveError && (
          <p role="alert" className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {saveError}
          </p>
        )}

        {renderOptions()}

        {!isLoading && !loadError && options.length > 0 && (
          <p className="text-xs text-muted-foreground">
            Đã chọn {selected.size}/{MAX_ALLERGENS}.
            {hasInactive && " Chất đã ngừng sử dụng vẫn được giữ nếu để chọn, nhưng bỏ chọn rồi lưu thì không gắn lại được."}
          </p>
        )}

        <DialogFooter>
          <Button type="button" variant="outline" disabled={isSaving} onClick={onClose}>
            Đóng
          </Button>
          <Button type="button" disabled={isSaving || isLoading || !!loadError} onClick={() => void handleSave()}>
            {isSaving && <Loader2 className="size-4 animate-spin" />}
            {isSaving ? "Đang lưu…" : "Lưu"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// The catalog IS `/api/v1/ingredients` since BE migration V52 (2026-11-22) — the old
// `/api/v1/management/ingredient-catalog/**` (active toggle, "unlinked names" tab) no longer exists.

/**
 * Values of the single tag filter besides an allergen id. Allergens and vegetarian tags share one select because the
 * BE applies only one of these filters per request. `VegetarianStatus` values are used as they are.
 */
const TAG_FILTER_ALL = "all"
const TAG_FILTER_MISSING_ALLERGEN = "missing"

function asVegetarianStatus(value: string): VegetarianStatus | undefined {
  return VEGETARIAN_STATUSES.find((status) => status === value)
}

function tagFilterParams(filter: string) {
  if (filter === TAG_FILTER_ALL) return {}
  if (filter === TAG_FILTER_MISSING_ALLERGEN) return { missingAllergenInfo: true }
  const vegetarianStatus = asVegetarianStatus(filter)
  return vegetarianStatus ? { vegetarianStatus } : { allergenId: filter }
}

/** Tagged allergens as badges; inactive ones muted. "Chưa có" when none — which may also mean "contains none". */
function AllergenBadges({ allergens }: { allergens?: Allergen[] }) {
  if (!allergens?.length) return <span className="text-sm italic text-muted-foreground/70">Chưa có</span>
  return (
    <div className="flex flex-wrap gap-1">
      {allergens.map((allergen) => (
        <Badge
          key={allergen.id}
          className={allergen.active ? STATUS_TONE_CLASS.warning : STATUS_TONE_CLASS.neutral}
          title={allergen.active ? allergen.description ?? undefined : "Ngừng sử dụng"}
        >
          {allergen.name}
        </Badge>
      ))}
    </div>
  )
}

interface VegetarianSelectProps {
  ingredient: Ingredient
  /** Value being saved, shown right away instead of the stored one. */
  pending?: VegetarianStatus
  onChange: (next: VegetarianStatus) => void
}

/** The ingredient's vegetarian tag, editable in place: staff have hundreds of them to go through. */
function VegetarianSelect({ ingredient, pending, onChange }: VegetarianSelectProps) {
  const value = pending ?? ingredient.vegetarianStatus ?? VegetarianStatus.Unknown
  return (
    <Select value={value} disabled={pending !== undefined} onValueChange={(next) => onChange(next as VegetarianStatus)}>
      <SelectTrigger
        size="sm"
        aria-label={`Nhãn ăn chay của ${ingredient.name}`}
        className={cn("w-32 text-xs font-medium", STATUS_TONE_CLASS[VEGETARIAN_STATUS_TONE[value]])}
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {VEGETARIAN_STATUSES.map((status) => (
          <SelectItem key={status} value={status}>
            {VEGETARIAN_STATUS_LABEL[status]}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

function IngredientsTab() {
  const [tagFilter, setTagFilter] = useState(TAG_FILTER_ALL)
  const [allergenOptions, setAllergenOptions] = useState<Allergen[]>([])

  useEffect(() => {
    // Only feeds the filter: if it fails, the filter still offers everything but the allergen names.
    allergenService
      .listActive()
      .then(setAllergenOptions)
      .catch(() => {})
  }, [])

  const fetchPage = useCallback(
    (search: string | undefined, params: PageParams & { status?: CatalogStatus }) =>
      ingredientService.list(search, { ...params, ...tagFilterParams(tagFilter) }),
    [tagFilter],
  )
  const list = useApprovableCatalogList(fetchPage, "Không thể tải danh mục nguyên liệu.")
  const [allergenTarget, setAllergenTarget] = useState<Ingredient | null>(null)

  const [pendingVegetarian, setPendingVegetarian] = useState<Record<string, VegetarianStatus>>({})
  /** Set for the reload after tagging in a filtered view, so the rows stay up instead of flashing the skeleton. */
  const [isQuietReload, setIsQuietReload] = useState(false)

  useEffect(() => {
    if (!list.isLoading) setIsQuietReload(false)
  }, [list.isLoading])

  function changeTagFilter(next: string) {
    setTagFilter(next)
    setIsQuietReload(false)
    list.setPage(0)
  }

  function handleAllergensSaved(saved: Ingredient) {
    // A filtered view may no longer include the row, so refetch; otherwise patch it in place.
    if (tagFilter !== TAG_FILTER_ALL) {
      list.reload()
      return
    }
    list.setItems((current) => current.map((item) => (item.id === saved.id ? { ...item, allergens: saved.allergens } : item)))
  }
  const [actionError, setActionError] = useState<string | null>(null)

  async function handleVegetarianChange(ingredient: Ingredient, next: VegetarianStatus) {
    setPendingVegetarian((current) => ({ ...current, [ingredient.id]: next }))
    setActionError(null)
    try {
      const saved = await ingredientService.update(ingredient.id, { name: ingredient.name, vegetarianStatus: next })
      list.setItems((current) =>
        current.map((item) => (item.id === saved.id ? { ...item, vegetarianStatus: saved.vegetarianStatus } : item)),
      )
      // The row no longer matches the filter: refetch so it leaves and the next one moves up.
      if (asVegetarianStatus(tagFilter)) {
        setIsQuietReload(true)
        list.reload()
      }
    } catch (err) {
      setActionError(getRecipeErrorMessage(err, `Không lưu được nhãn ăn chay của "${ingredient.name}". Vui lòng thử lại.`))
    } finally {
      setPendingVegetarian((current) => {
        const rest = { ...current }
        delete rest[ingredient.id]
        return rest
      })
    }
  }
  const [dialog, setDialog] = useState<{ open: boolean; mode: CatalogNameDialogMode; ingredient: Ingredient | null }>({
    open: false,
    mode: "create",
    ingredient: null,
  })
  const [aliasTarget, setAliasTarget] = useState<Ingredient | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Ingredient | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  const copy = catalogNameDialogCopy("nguyên liệu", dialog.mode)

  async function handleSave(name: string, aliases: string[]) {
    const { mode, ingredient } = dialog
    if (mode === "create") {
      await ingredientService.create({ name, aliases: aliases.length ? aliases.map((alias) => ({ alias })) : undefined })
      list.reload()
    } else if (mode === "approve" && ingredient) {
      // Approved items leave the pending list.
      const approved = await ingredientService.approve(ingredient.id, name !== ingredient.name ? { name } : undefined)
      // Approving changes neither tag, and AI-created items start without them.
      const missing = [
        !approved.allergens?.length && "thông tin dị ứng",
        (approved.vegetarianStatus ?? VegetarianStatus.Unknown) === VegetarianStatus.Unknown && "nhãn ăn chay",
      ].filter(Boolean)
      if (missing.length) toast.warning(`“${approved.name}” chưa có ${missing.join(" và ")}. Nhớ bổ sung.`)
      list.reload()
    } else if (ingredient) {
      const saved = await ingredientService.update(ingredient.id, { name })
      list.setItems((current) => current.map((item) => (item.id === saved.id ? { ...item, name: saved.name } : item)))
    }
  }

  async function handleDelete() {
    const target = deleteTarget
    if (!target) return
    setIsDeleting(true)
    setActionError(null)
    try {
      await ingredientService.remove(target.id)
      list.reload()
    } catch (err) {
      setActionError(getRecipeErrorMessage(err, `Không thể xóa "${target.name}" — có thể nguyên liệu đang được dùng trong công thức.`))
    } finally {
      setIsDeleting(false)
      setDeleteTarget(null)
    }
  }

  const tableHeader = (
    <TableHeader>
      <TableRow>
        <TableHead className="w-12 pl-4">#</TableHead>
        <TableHead>Tên nguyên liệu</TableHead>
        <TableHead>Chất gây dị ứng</TableHead>
        <TableHead>Ăn chay</TableHead>
        <TableHead className="text-right">Lượt dùng</TableHead>
        <TableHead className="pr-4 text-right">Thao tác</TableHead>
      </TableRow>
    </TableHeader>
  )

  return (
    <>
      <p className="mb-4 text-sm text-muted-foreground">
        Đơn vị không gắn với nguyên liệu — mỗi công thức tự chọn đơn vị cho từng dòng, từ danh sách ở tab "Đơn vị".
      </p>

      <CatalogListShell
        list={isQuietReload ? { ...list, isLoading: false } : list}
        searchPlaceholder="Tìm theo tên nguyên liệu..."
        countLabel={`${list.totalElements} nguyên liệu`}
        addLabel="Thêm nguyên liệu"
        onAdd={() => setDialog({ open: true, mode: "create", ingredient: null })}
        actionError={actionError}
        onDismissError={() => setActionError(null)}
        emptyMessage={
          list.search
            ? `Không có nguyên liệu nào khớp "${list.search}".`
            : tagFilter === TAG_FILTER_MISSING_ALLERGEN
              ? "Mọi nguyên liệu đều đã có thông tin dị ứng."
              : tagFilter === VegetarianStatus.Unknown
                ? "Mọi nguyên liệu đều đã gắn nhãn ăn chay."
                : asVegetarianStatus(tagFilter)
                  ? "Không có nguyên liệu nào mang nhãn này."
                  : tagFilter !== TAG_FILTER_ALL
                    ? "Không có nguyên liệu nào chứa chất này."
                    : list.isPendingView
                  ? "Không có nguyên liệu nào đang chờ duyệt."
                  : "Danh mục đang trống."
        }
        skeletonColumns={["text", "text", "badge", "badge", "text", "actions"]}
        tableHeader={tableHeader}
        filters={
          <>
            <CatalogStatusFilter value={list.status} onChange={list.changeStatus} />
            <Select value={tagFilter} onValueChange={changeTagFilter}>
              <SelectTrigger aria-label="Lọc theo dị ứng hoặc ăn chay" className="w-full sm:w-52 sm:shrink-0">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={TAG_FILTER_ALL}>Dị ứng, ăn chay: tất cả</SelectItem>
                <SelectSeparator />
                <SelectGroup>
                  <SelectLabel>Ăn chay</SelectLabel>
                  {VEGETARIAN_STATUSES.map((status) => (
                    <SelectItem key={status} value={status}>
                      {status === VegetarianStatus.Unknown ? "Chưa gắn nhãn ăn chay" : VEGETARIAN_STATUS_LABEL[status]}
                    </SelectItem>
                  ))}
                </SelectGroup>
                <SelectSeparator />
                <SelectGroup>
                  <SelectLabel>Dị ứng</SelectLabel>
                  <SelectItem value={TAG_FILTER_MISSING_ALLERGEN}>Chưa có thông tin dị ứng</SelectItem>
                  {allergenOptions.map((allergen) => (
                    <SelectItem key={allergen.id} value={allergen.id}>
                      Chứa {allergen.name}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </>
        }
        extraActions={<CatalogImportButton resource="ingredients" onImported={list.reload} />}
      >
        <Table>
          {tableHeader}
          <TableBody>
            {list.items.map((item, index) => (
              <TableRow key={item.id}>
                <TableCell className="pl-4 text-muted-foreground tabular-nums">{list.rowNumber(index)}</TableCell>
                <TableCell className="font-medium"><CatalogNameCell name={item.name} status={item.status} /></TableCell>
                <TableCell className="max-w-64"><AllergenBadges allergens={item.allergens} /></TableCell>
                <TableCell>
                  <VegetarianSelect
                    ingredient={item}
                    pending={pendingVegetarian[item.id]}
                    onChange={(next) => void handleVegetarianChange(item, next)}
                  />
                </TableCell>
                <TableCell className="text-right tabular-nums text-muted-foreground">{item.usageCount ?? 0}</TableCell>
                <TableCell className="pr-4">
                  <CatalogRowActions
                    item={item}
                    onApprove={() => setDialog({ open: true, mode: "approve", ingredient: item })}
                    onAllergens={() => setAllergenTarget(item)}
                    onAliases={() => setAliasTarget(item)}
                    onRename={() => setDialog({ open: true, mode: "rename", ingredient: item })}
                    onDelete={() => setDeleteTarget(item)}
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CatalogListShell>

      <CatalogNameDialog
        open={dialog.open}
        onOpenChange={(open) => setDialog((current) => ({ ...current, open }))}
        title={copy.title}
        description={copy.description}
        label="Tên nguyên liệu"
        placeholder="VD: Bột mì đa dụng"
        maxLength={NAME_MAX_LENGTH}
        initialName={dialog.ingredient?.name ?? ""}
        aliasPlaceholder={dialog.mode === "create" ? "Cách nhau bằng dấu phẩy — VD: all-purpose flour, bột số 11" : undefined}
        submitLabel={copy.submitLabel}
        errorFallback={copy.errorFallback}
        onSubmit={handleSave}
      />

      <IngredientAllergenDialog ingredient={allergenTarget} onClose={() => setAllergenTarget(null)} onSaved={handleAllergensSaved} />

      <CatalogAliasDialog
        owner={aliasTarget}
        onClose={() => setAliasTarget(null)}
        service={ingredientService}
        description='Giúp ô tìm nguyên liệu và nhận diện ảnh khớp được tên tiếng Anh hoặc cách viết khác (VD: "bột mì đa dụng", "all-purpose flour").'
        maxLength={NAME_MAX_LENGTH}
        showLanguage
      />

      <ConfirmationDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title={`Xóa "${deleteTarget?.name ?? ""}" khỏi danh mục?`}
        description="Đây là xóa vĩnh viễn, kèm toàn bộ tên gọi khác của nguyên liệu."
        confirmLabel="Xóa"
        cancelLabel="Hủy"
        destructive
        isLoading={isDeleting}
        onConfirm={() => void handleDelete()}
      />
    </>
  )
}

// ---- Units -----------------------------------------------------------------------------------------------

/** BE `INVALID_UNIT_NAME`: at most 50 chars; aliases are capped at 50 too. */
const UNIT_NAME_MAX_LENGTH = 50

/**
 * `/api/v1/units` — measurement units recipe ingredient rows pick from. Units extracted from videos arrive as
 * AI_GENERATED and can't be picked in the recipe editor until approved here.
 */
function UnitsTab() {
  const list = useApprovableCatalogList(unitService.list, "Không thể tải danh sách đơn vị.")
  const [actionError, setActionError] = useState<string | null>(null)
  const [dialog, setDialog] = useState<{ open: boolean; mode: CatalogNameDialogMode; unit: MeasurementUnit | null }>({
    open: false,
    mode: "create",
    unit: null,
  })
  const [aliasTarget, setAliasTarget] = useState<MeasurementUnit | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<MeasurementUnit | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  const copy = catalogNameDialogCopy("đơn vị", dialog.mode)

  async function handleSave(name: string, aliases: string[]) {
    const { mode, unit } = dialog
    if (mode === "create") {
      await unitService.create({ name, aliases: aliases.length ? aliases.map((alias) => ({ alias })) : undefined })
      list.reload()
    } else if (mode === "approve" && unit) {
      // Approved units leave the pending list.
      await unitService.approve(unit.id, name !== unit.name ? { name } : undefined)
      list.reload()
    } else if (unit) {
      const saved = await unitService.update(unit.id, { name })
      list.setItems((current) => current.map((item) => (item.id === saved.id ? { ...item, name: saved.name } : item)))
    }
  }

  async function handleDelete() {
    const target = deleteTarget
    if (!target) return
    setIsDeleting(true)
    setActionError(null)
    try {
      await unitService.remove(target.id)
      list.reload()
    } catch (err) {
      setActionError(getRecipeErrorMessage(err, `Không thể xóa "${target.name}".`))
    } finally {
      setIsDeleting(false)
      setDeleteTarget(null)
    }
  }

  const tableHeader = (
    <TableHeader>
      <TableRow>
        <TableHead className="w-12 pl-4">#</TableHead>
        <TableHead>Tên đơn vị</TableHead>
        <TableHead className="text-right">Lượt dùng</TableHead>
        <TableHead className="pr-4 text-right">Thao tác</TableHead>
      </TableRow>
    </TableHeader>
  )

  return (
    <>
      <CatalogListShell
        list={list}
        searchPlaceholder="Tìm theo tên đơn vị..."
        countLabel={`${list.totalElements} đơn vị`}
        addLabel="Thêm đơn vị"
        onAdd={() => setDialog({ open: true, mode: "create", unit: null })}
        actionError={actionError}
        onDismissError={() => setActionError(null)}
        emptyMessage={
          list.search
            ? `Không có đơn vị nào khớp "${list.search}".`
            : list.isPendingView
              ? "Không có đơn vị nào đang chờ duyệt."
              : "Danh sách đang trống."
        }
        skeletonColumns={["text", "text", "text", "actions"]}
        tableHeader={tableHeader}
        filters={<CatalogStatusFilter value={list.status} onChange={list.changeStatus} />}
        extraActions={<CatalogImportButton resource="units" onImported={list.reload} />}
      >
        <Table>
          {tableHeader}
          <TableBody>
            {list.items.map((item, index) => (
              <TableRow key={item.id}>
                <TableCell className="pl-4 text-muted-foreground tabular-nums">{list.rowNumber(index)}</TableCell>
                <TableCell className="font-medium"><CatalogNameCell name={item.name} status={item.status} /></TableCell>
                <TableCell className="text-right tabular-nums text-muted-foreground">{item.usageCount ?? 0}</TableCell>
                <TableCell className="pr-4">
                  <CatalogRowActions
                    item={item}
                    onApprove={() => setDialog({ open: true, mode: "approve", unit: item })}
                    onAliases={() => setAliasTarget(item)}
                    onRename={() => setDialog({ open: true, mode: "rename", unit: item })}
                    onDelete={() => setDeleteTarget(item)}
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CatalogListShell>

      <CatalogNameDialog
        open={dialog.open}
        onOpenChange={(open) => setDialog((current) => ({ ...current, open }))}
        title={copy.title}
        description={copy.description}
        label="Tên đơn vị"
        placeholder="VD: g, ml, muỗng canh"
        maxLength={UNIT_NAME_MAX_LENGTH}
        initialName={dialog.unit?.name ?? ""}
        aliasPlaceholder={dialog.mode === "create" ? "Cách nhau bằng dấu phẩy — VD: gram, gr" : undefined}
        aliasMaxLength={UNIT_NAME_MAX_LENGTH}
        submitLabel={copy.submitLabel}
        errorFallback={copy.errorFallback}
        onSubmit={handleSave}
      />

      <CatalogAliasDialog
        owner={aliasTarget}
        onClose={() => setAliasTarget(null)}
        service={unitService}
        description='Giúp nhận diện đơn vị viết theo nhiều cách khi nhập hoặc trích xuất công thức (VD: "g" = "gram", "gr").'
        maxLength={UNIT_NAME_MAX_LENGTH}
      />

      <ConfirmationDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title={`Xóa đơn vị "${deleteTarget?.name ?? ""}"?`}
        description="Đây là xóa vĩnh viễn, kèm toàn bộ tên gọi khác của đơn vị."
        confirmLabel="Xóa"
        cancelLabel="Hủy"
        destructive
        isLoading={isDeleting}
        onConfirm={() => void handleDelete()}
      />
    </>
  )
}

// ---- Tools and recipe categories -------------------------------------------------------------------------

interface NamedItem {
  id: string
  name: string
  status?: CatalogStatus
  usageCount?: number
}

/** The shared shape of `toolService` and `recipeCategoryService` (both `{ name }` catalogs). */
interface NamedCatalogService<T extends NamedItem> {
  list(search?: string, params?: PageParams & { status?: CatalogStatus }): Promise<ApiPageResponse<T>>
  create(payload: { name: string }): Promise<T>
  update(id: string, payload: { name: string }): Promise<T>
  remove(id: string): Promise<void>
  /** Present for catalogs with an AI_GENERATED → PUBLISHED review (tools); enables the status filter. */
  approve?(id: string, payload?: ApproveCatalogItemRequest): Promise<T>
}

interface NamedCatalogTabProps<T extends NamedItem> {
  /** Must be a module-level service object (stable reference). */
  service: NamedCatalogService<T>
  /** Lower-case noun used in labels, e.g. "dụng cụ". */
  noun: string
  /** Shown in the delete confirmation: what a delete can break. */
  usageHint: string
  importResource: CatalogImportResource
}

/**
 * Paged, searchable list of a flat `{ id, name }` catalog with create / rename / delete — plus, when the service
 * has `approve`, the pending (AI_GENERATED) filter, approve action and usage column.
 * Used by the tools and recipe-category tabs.
 */
function NamedCatalogTab<T extends NamedItem>({ service, noun, usageHint, importResource }: NamedCatalogTabProps<T>) {
  const approvable = !!service.approve
  const list = useApprovableCatalogList(service.list, `Không thể tải danh sách ${noun}.`, approvable)
  const [actionError, setActionError] = useState<string | null>(null)
  const [dialog, setDialog] = useState<{ open: boolean; mode: CatalogNameDialogMode; item: T | null }>({
    open: false,
    mode: "create",
    item: null,
  })
  const [deleteTarget, setDeleteTarget] = useState<T | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  const copy = catalogNameDialogCopy(noun, dialog.mode)

  async function handleSave(name: string) {
    const { mode, item } = dialog
    if (mode === "create") {
      await service.create({ name })
      list.reload()
    } else if (mode === "approve" && item && service.approve) {
      // Approved items leave the pending list.
      await service.approve(item.id, name !== item.name ? { name } : undefined)
      list.reload()
    } else if (item) {
      const saved = await service.update(item.id, { name })
      list.setItems((current) => current.map((row) => (row.id === saved.id ? { ...row, name: saved.name } : row)))
    }
  }

  async function handleDelete() {
    const target = deleteTarget
    if (!target) return
    setIsDeleting(true)
    setActionError(null)
    try {
      await service.remove(target.id)
      list.reload()
    } catch (err) {
      setActionError(getRecipeErrorMessage(err, `Không thể xóa "${target.name}" — có thể ${noun} đang được dùng trong công thức.`))
    } finally {
      setIsDeleting(false)
      setDeleteTarget(null)
    }
  }

  const tableHeader = (
    <TableHeader>
      <TableRow>
        <TableHead className="w-12 pl-4">#</TableHead>
        <TableHead>Tên {noun}</TableHead>
        {approvable && <TableHead className="text-right">Lượt dùng</TableHead>}
        <TableHead className="pr-4 text-right">Thao tác</TableHead>
      </TableRow>
    </TableHeader>
  )

  return (
    <>
      <CatalogListShell
        list={list}
        searchPlaceholder={`Tìm theo tên ${noun}...`}
        countLabel={`${list.totalElements} ${noun}`}
        addLabel={`Thêm ${noun}`}
        onAdd={() => setDialog({ open: true, mode: "create", item: null })}
        actionError={actionError}
        onDismissError={() => setActionError(null)}
        emptyMessage={
          list.search
            ? `Không có ${noun} nào khớp "${list.search}".`
            : list.isPendingView
              ? `Không có ${noun} nào đang chờ duyệt.`
              : "Danh sách đang trống."
        }
        skeletonColumns={approvable ? ["text", "text", "text", "actions"] : ["text", "text", "actions"]}
        tableHeader={tableHeader}
        filters={approvable && <CatalogStatusFilter value={list.status} onChange={list.changeStatus} />}
        extraActions={<CatalogImportButton resource={importResource} onImported={list.reload} />}
      >
        <Table>
          {tableHeader}
          <TableBody>
            {list.items.map((item, index) => (
              <TableRow key={item.id}>
                <TableCell className="pl-4 text-muted-foreground tabular-nums">{list.rowNumber(index)}</TableCell>
                <TableCell className="font-medium"><CatalogNameCell name={item.name} status={item.status} /></TableCell>
                {approvable && <TableCell className="text-right tabular-nums text-muted-foreground">{item.usageCount ?? 0}</TableCell>}
                <TableCell className="pr-4">
                  <CatalogRowActions
                    item={item}
                    onApprove={approvable ? () => setDialog({ open: true, mode: "approve", item }) : undefined}
                    onRename={() => setDialog({ open: true, mode: "rename", item })}
                    onDelete={() => setDeleteTarget(item)}
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CatalogListShell>

      <CatalogNameDialog
        open={dialog.open}
        onOpenChange={(open) => setDialog((current) => ({ ...current, open }))}
        title={copy.title}
        // Only approvable catalogs merge a same-name AI item on create — categories get no create hint.
        description={dialog.mode === "create" && !approvable ? undefined : copy.description}
        label={`Tên ${noun}`}
        maxLength={NAME_MAX_LENGTH}
        initialName={dialog.item?.name ?? ""}
        submitLabel={copy.submitLabel}
        errorFallback={copy.errorFallback}
        onSubmit={(name) => handleSave(name)}
      />

      <ConfirmationDialog
        open={!!deleteTarget}
        title={`Xóa "${deleteTarget?.name ?? ""}"?`}
        description={usageHint}
        confirmLabel="Xóa"
        destructive
        isLoading={isDeleting}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        onConfirm={() => void handleDelete()}
      />
    </>
  )
}

// ---- Page ------------------------------------------------------------------------------------------------

const TAB_VALUES = ["ingredients", "units", "tools", "recipe-categories"] as const
type CatalogTab = (typeof TAB_VALUES)[number]

/** Shared recipe catalogs (BAKER_STAFF). Tools and recipe categories are both plain `{ name }` lists. */
export default function IngredientCatalogPage() {
  // Active tab lives in the URL so reload/Back/shared links reopen the same tab.
  const [tab, setTab] = useUrlState<CatalogTab>("tab", "ingredients", TAB_VALUES)

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Danh mục nguyên liệu"
        description="Nguyên liệu, đơn vị, dụng cụ và danh mục công thức dùng chung cho mọi công thức."
      />

      <Tabs value={tab} onValueChange={(value) => setTab(value as CatalogTab)}>
        <TabsList>
          <TabsTrigger value="ingredients">Nguyên liệu</TabsTrigger>
          <TabsTrigger value="units">Đơn vị</TabsTrigger>
          <TabsTrigger value="tools">Dụng cụ</TabsTrigger>
          <TabsTrigger value="recipe-categories">Danh mục công thức</TabsTrigger>
        </TabsList>

        <TabsContent value="ingredients" className="mt-4">
          <IngredientsTab />
        </TabsContent>
        <TabsContent value="units" className="mt-4">
          <UnitsTab />
        </TabsContent>
        <TabsContent value="tools" className="mt-4">
          <NamedCatalogTab
            service={toolService}
            noun="dụng cụ"
            importResource="tools"
            usageHint="Đây là xóa vĩnh viễn. Nếu dụng cụ đang được dùng trong công thức, thao tác có thể thất bại — hãy cân nhắc đổi tên thay vì xóa."
          />
        </TabsContent>
        <TabsContent value="recipe-categories" className="mt-4">
          <NamedCatalogTab
            service={recipeCategoryService}
            noun="danh mục"
            importResource="recipe-categories"
            usageHint="Đây là xóa vĩnh viễn. Nếu danh mục đang được gán cho công thức, thao tác có thể thất bại — hãy cân nhắc đổi tên thay vì xóa."
          />
        </TabsContent>
      </Tabs>
    </div>
  )
}
