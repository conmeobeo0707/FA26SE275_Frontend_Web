import { useState } from "react"
import axios from "axios"
import { CheckCircle2, Download, FileSpreadsheet, Upload } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { FileUploadCard, type UploadedFile } from "@/components/ui/file-upload-card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { getRecipeErrorMessage, getRecipeImportRowErrors, readBlobError } from "@/lib/apiError"
import { downloadBlob } from "@/lib/download"
import { catalogImportService } from "@/services/catalogImportService"
import type { CatalogImportAction, CatalogImportResource, CatalogImportResult, RecipeImportRowError } from "@/types"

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
export function CatalogImportButton({ resource, onImported }: CatalogImportButtonProps) {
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
