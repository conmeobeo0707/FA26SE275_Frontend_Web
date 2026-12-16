import { CheckCircle2, Pencil, ShieldAlert, Tags, Trash2 } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { CatalogStatus } from "@/types"

const STATUS_FILTERS: { value: CatalogStatus; label: string }[] = [
  { value: CatalogStatus.Published, label: "Đã duyệt" },
  { value: CatalogStatus.AiGenerated, label: "Chờ duyệt" },
]

/** PUBLISHED / AI_GENERATED segmented filter for the approvable catalogs (shared `Tabs`, colors inverted: active = primary fill). */
export function CatalogStatusFilter({ value, onChange }: { value: CatalogStatus; onChange: (next: CatalogStatus) => void }) {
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
  /** Allergens + vegetarian tag; ingredients only. */
  onEditTags?: () => void
  onRename: () => void
  onDelete: () => void
}

/**
 * Duyệt / Sửa nhãn / Tên gọi khác / Đổi tên / Xóa. Delete is disabled while `usageCount > 0` — the BE refuses it with
 * `*_IN_USE` anyway.
 */
export function CatalogRowActions({ item, onApprove, onAliases, onEditTags, onRename, onDelete }: CatalogRowActionsProps) {
  const inUse = (item.usageCount ?? 0) > 0
  return (
    <div className="flex justify-end gap-1">
      {onApprove && item.status === CatalogStatus.AiGenerated && (
        <Button variant="ghost" size="sm" onClick={onApprove}>
          <CheckCircle2 className="size-4" /> Duyệt
        </Button>
      )}
      {onEditTags && (
        <Button variant="ghost" size="sm" title="Sửa chất gây dị ứng và nhãn ăn chay" onClick={onEditTags}>
          <ShieldAlert className="size-4" /> Sửa nhãn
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
