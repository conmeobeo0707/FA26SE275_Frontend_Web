import { AlertTriangle } from "lucide-react"

/** Under a row whose catalog item is still AI_GENERATED: such a recipe can't be saved. */
export function UnpublishedHint({ name }: { name: string }) {
  return (
    <p className="ml-8 flex items-center gap-1 text-xs text-warning">
      <AlertTriangle className="size-3" /> "{name}" do AI tạo, chưa được duyệt trong danh mục — tìm và chọn lại một mục đã duyệt để có thể lưu công thức.
    </p>
  )
}
