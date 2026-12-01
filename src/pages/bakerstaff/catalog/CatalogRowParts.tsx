import { CheckCircle2, Pencil, Tags, Trash2 } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { CatalogStatus } from "@/types"

const STATUS_FILTERS: { value: CatalogStatus; label: string }[] = [
  { value: CatalogStatus.Published, label: "Đã duyệt" },
  { value: CatalogStatus.AiGenerated, label: "Chờ duyệt (AI tạo)" },
]

/** PUBLISHED / AI_GENERATED segmented filter for the approvable catalogs. */
export function CatalogStatusFilter({ value, onChange }: { value: CatalogStatus; onChange: (next: CatalogStatus) => void }) {
  return (
    <div className="inline-flex shrink-0 rounded-md border p-0.5" role="group" aria-label="Lọc theo trạng thái">
      {STATUS_FILTERS.map((filter) => (
        <button
          key={filter.value}
          type="button"
          aria-pressed={value === filter.value}
          onClick={() => filter.value !== value && onChange(filter.value)}
          className={cn(
            "rounded px-3 py-1 text-sm transition-colors",
            value === filter.value ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {filter.label}
        </button>
      ))}
    </div>
  )
}

/** Item name with an "AI tạo" badge while it awaits approval. */
export function CatalogNameCell({ name, status }: { name: string; status?: CatalogStatus }) {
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
  onRename: () => void
  onDelete: () => void
}

/**
 * Duyệt / Tên gọi khác / Đổi tên / Xóa. Delete is disabled while `usageCount > 0` — the BE refuses it with
 * `*_IN_USE` anyway.
 */
export function CatalogRowActions({ item, onApprove, onAliases, onRename, onDelete }: CatalogRowActionsProps) {
  const inUse = (item.usageCount ?? 0) > 0
  return (
    <div className="flex justify-end gap-1">
      {onApprove && item.status === CatalogStatus.AiGenerated && (
        <Button variant="ghost" size="sm" onClick={onApprove}>
          <CheckCircle2 className="size-4" /> Duyệt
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
