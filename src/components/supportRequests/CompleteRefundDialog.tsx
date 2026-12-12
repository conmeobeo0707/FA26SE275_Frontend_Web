import { useEffect, useRef, useState } from "react"
import { Loader2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { FileUploadCard, type UploadedFile } from "@/components/ui/file-upload-card"
import { getApiErrorMessage } from "@/lib/apiError"
import { formatVND } from "@/lib/format"
import { IMAGE_ACCEPT, validateImageFile } from "@/services/mediaService"
import { supportRequestService } from "@/services/supportRequestService"
import type { ApiSupportRequest } from "@/types"

interface CompleteRefundDialogProps {
  request: ApiSupportRequest
  open: boolean
  onOpenChange: (open: boolean) => void
  onCompleted: (updated: ApiSupportRequest) => void
  /** Returns the message to show here, or `null` when the caller already dealt with it. */
  onError: (error: unknown, fallback: string) => string | null
}

/** Records a refund the manager has already transferred by hand: proof photo, then confirm. Can't be undone. */
export function CompleteRefundDialog({ request, open, onOpenChange, onCompleted, onError }: CompleteRefundDialogProps) {
  const [upload, setUpload] = useState<UploadedFile | null>(null)
  const [proofUrl, setProofUrl] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  /** Drops the result of an upload that was replaced, removed or closed meanwhile. */
  const uploadId = useRef(0)

  function reset() {
    uploadId.current++
    setUpload(null)
    setProofUrl(null)
    setError(null)
  }

  useEffect(() => {
    if (open) reset()
  }, [open])

  async function handleFiles([file]: File[]) {
    reset()
    const invalid = validateImageFile(file)
    if (invalid) {
      setError(invalid)
      return
    }
    const id = uploadId.current
    const patch = (next: Partial<UploadedFile>) => {
      if (id === uploadId.current) setUpload((current) => (current ? { ...current, ...next } : current))
    }
    setUpload({ id: String(id), file, progress: 0, status: "uploading" })
    try {
      const url = await supportRequestService.uploadProof(file, (progress) => patch({ progress }))
      if (id !== uploadId.current) return
      setProofUrl(url)
      patch({ progress: 100, status: "completed" })
    } catch (e) {
      patch({ status: "error", errorMessage: getApiErrorMessage(e, "Không tải được ảnh lên. Hãy chọn lại.") })
    }
  }

  async function handleConfirm() {
    if (!proofUrl) return
    setIsSaving(true)
    setError(null)
    try {
      onCompleted(await supportRequestService.completeRefund(request.id, proofUrl))
    } catch (e) {
      setError(onError(e, "Không xác nhận được. Vui lòng thử lại."))
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !isSaving && onOpenChange(next)}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Xác nhận đã hoàn tiền</DialogTitle>
          <DialogDescription>
            Chỉ xác nhận sau khi bạn đã chuyển {formatVND(request.refundAmount ?? 0)} tới tài khoản {request.accountNumber} (
            {request.bankName}, {request.accountHolder}). Hệ thống sẽ tạo phiếu chi và khách sẽ thấy ảnh này. Không hoàn tác được.
          </DialogDescription>
        </DialogHeader>

        <FileUploadCard
          multiple={false}
          accept={IMAGE_ACCEPT}
          title="Ảnh giao dịch"
          description="Ảnh chụp màn hình chuyển khoản thành công"
          hint="JPG, PNG hoặc WebP, tối đa 5 MB"
          files={upload ? [upload] : []}
          onFilesChange={(files) => void handleFiles(files)}
          onFileRemove={reset}
        />

        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}

        <DialogFooter>
          <Button type="button" variant="outline" disabled={isSaving} onClick={() => onOpenChange(false)}>
            Đóng
          </Button>
          <Button type="button" disabled={isSaving || !proofUrl} onClick={() => void handleConfirm()}>
            {isSaving && <Loader2 className="size-4 animate-spin" />}
            Xác nhận đã hoàn tiền
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
