import { useState } from "react"
import { CheckCircle2, Download, FileSpreadsheet, Upload } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { FileUploadCard, type UploadedFile } from "@/components/ui/file-upload-card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { recipeImportService } from "@/services/recipeImportService"
import { downloadBlob } from "@/lib/download"
import { getApiErrorMessage, getRecipeImportRowErrors } from "@/lib/apiError"
import type { RecipeImportResult, RecipeImportRowError } from "@/types"

type Stage = "idle" | "previewing" | "previewed" | "imported"

/** BE limit for `POST /api/v1/recipes/import`. */
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024

interface RecipeImportDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Called after a real (non-dry-run) import succeeds so the parent can refresh its list. */
  onImported: () => void
}

export function RecipeImportDialog({ open, onOpenChange, onImported }: RecipeImportDialogProps) {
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
