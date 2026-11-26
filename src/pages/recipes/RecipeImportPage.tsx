import { useRef, useState, type ChangeEvent } from "react"
import { CheckCircle2, Clock, Download, FileSpreadsheet, Star, Upload } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { PageHeader } from "@/components/common/PageHeader"
import { recipeImportService } from "@/services/recipeImportService"
import { downloadBlob } from "@/lib/download"
import { getApiErrorMessage, getRecipeImportRowErrors } from "@/lib/apiError"
import { mapApiRecipeToCard, RECIPE_PLACEHOLDER_IMAGE } from "@/lib/recipeAdapters"
import { RATING_STAR_CLASS } from "@/lib/statusStyles"
import type { RecipeImportResult, RecipeImportRowError } from "@/types"

type Stage = "idle" | "previewing" | "previewed" | "imported"

/**
 * Non-interactive preview card for a recipe that only exists on a `dryRun` response — it has no stable
 * id to link to yet (and even after a real `dryRun=false` import it's a DRAFT, not publicly viewable at
 * `/recipes/:id`), so this reuses `RecipeCard`'s layout without its `Link` wrapper.
 */
function RecipeImportPreviewCard({ recipe }: { recipe: ReturnType<typeof mapApiRecipeToCard> }) {
  return (
    <Card className="overflow-hidden py-0">
      <div className="aspect-video w-full overflow-hidden bg-muted">
        <img src={recipe.imageUrl ?? RECIPE_PLACEHOLDER_IMAGE} alt={recipe.title} className="h-full w-full object-cover" loading="lazy" />
      </div>
      <CardContent className="space-y-2 py-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="line-clamp-1 font-medium">{recipe.title}</h3>
          <Badge variant="outline" className="shrink-0 capitalize">
            {recipe.difficulty}
          </Badge>
        </div>
        <p className="line-clamp-2 text-sm text-muted-foreground">{recipe.description}</p>
        <div className="flex items-center gap-4 pt-1 text-xs text-muted-foreground">
          <span className="flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" />
            {recipe.durationMinutes} phút
          </span>
          <span className="flex items-center gap-1">
            <Star className={`h-3.5 w-3.5 ${RATING_STAR_CLASS}`} />
            {recipe.ingredients.length} nguyên liệu
          </span>
        </div>
      </CardContent>
    </Card>
  )
}

export default function RecipeImportPage() {
  const [file, setFile] = useState<File | null>(null)
  const [stage, setStage] = useState<Stage>("idle")
  const [preview, setPreview] = useState<RecipeImportResult | null>(null)
  const [rowErrors, setRowErrors] = useState<RecipeImportRowError[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [importedCount, setImportedCount] = useState<number | null>(null)
  const [isDownloadingTemplate, setIsDownloadingTemplate] = useState(false)
  const [isImporting, setIsImporting] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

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

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const next = e.target.files?.[0] ?? null
    setFile(next)
    setStage("idle")
    setPreview(null)
    setRowErrors(null)
    setError(null)
    setImportedCount(null)
  }

  async function handlePreview() {
    if (!file) return
    setStage("previewing")
    setError(null)
    setRowErrors(null)
    try {
      const result = await recipeImportService.import(file, true)
      setPreview(result)
      setStage("previewed")
    } catch (err) {
      const errors = getRecipeImportRowErrors(err)
      if (errors) {
        setRowErrors(errors)
      } else {
        setError(getApiErrorMessage(err, "File không hợp lệ. Vui lòng kiểm tra lại."))
      }
      setStage("idle")
    }
  }

  async function handleConfirmImport() {
    if (!file) return
    setIsImporting(true)
    setError(null)
    try {
      const result = await recipeImportService.import(file, false)
      setImportedCount(result.importedCount)
      setStage("imported")
    } catch (err) {
      const errors = getRecipeImportRowErrors(err)
      if (errors) {
        setRowErrors(errors)
      } else {
        setError(getApiErrorMessage(err, "Import thất bại. Không có công thức nào được tạo."))
      }
    } finally {
      setIsImporting(false)
    }
  }

  function handleReset() {
    setFile(null)
    setStage("idle")
    setPreview(null)
    setRowErrors(null)
    setError(null)
    setImportedCount(null)
    if (fileInputRef.current) fileInputRef.current.value = ""
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Import công thức từ Excel"
        description="Tải nhiều công thức lên cùng lúc bằng file Excel theo mẫu có sẵn."
        actions={
          <Button type="button" variant="outline" onClick={handleDownloadTemplate} disabled={isDownloadingTemplate}>
            <Download className="size-4" /> Tải template Excel
          </Button>
        }
      />

      {stage === "imported" && importedCount !== null ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
            <CheckCircle2 className="size-10 text-success" />
            <p className="text-lg font-medium">Đã tạo {importedCount} công thức ở trạng thái Nháp (DRAFT)</p>
            <p className="max-w-md text-sm text-muted-foreground">
              Các công thức này chưa được công khai. Vào mục quản lý công thức để xem lại và đăng (publish) từng công thức.
            </p>
            <Button type="button" variant="outline" onClick={handleReset}>
              Import file khác
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
          <Card>
            <CardContent className="flex flex-col gap-4 pt-6">
              <div className="flex flex-wrap items-center gap-3">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx"
                  onChange={handleFileChange}
                  className="text-sm file:mr-3 file:rounded-md file:border file:bg-muted file:px-3 file:py-1.5 file:text-sm"
                />
                <Button type="button" onClick={handlePreview} disabled={!file || stage === "previewing"}>
                  <FileSpreadsheet className="size-4" />
                  {stage === "previewing" ? "Đang kiểm tra..." : "Xem trước"}
                </Button>
              </div>
              {error && <p className="text-sm text-destructive">{error}</p>}
            </CardContent>
          </Card>

          {rowErrors && rowErrors.length > 0 && (
            <Card>
              <CardContent className="flex flex-col gap-3 pt-6">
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
                        <TableCell>{rowError.sheetName}</TableCell>
                        <TableCell>{rowError.rowNumber}</TableCell>
                        <TableCell>{rowError.column}</TableCell>
                        <TableCell>{rowError.message}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          )}

          {stage === "previewed" && preview && (
            <Card>
              <CardContent className="flex flex-col gap-4 pt-6">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium">
                    File hợp lệ — sẽ tạo {preview.importedCount} công thức (ở trạng thái Nháp)
                  </p>
                  <Button type="button" onClick={handleConfirmImport} disabled={isImporting}>
                    <Upload className="size-4" />
                    Xác nhận import
                  </Button>
                </div>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {preview.recipes.map((recipe) => (
                    <RecipeImportPreviewCard key={recipe.id} recipe={mapApiRecipeToCard(recipe)} />
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  )
}
