import { X } from "lucide-react"

import { SortableHandle, SortableItem, SortableList } from "@/components/common/SortableList"
import { UnpublishedHint } from "@/components/recipeEditor/UnpublishedHint"
import { CatalogPicker, type CatalogOption } from "@/components/recipes/CatalogPicker"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import type { RecipeStep, ToolRow } from "@/lib/recipeForm"
import { toolService } from "@/services/toolService"

/** The recipe's tool list: pick from the catalog, set quantity / note, drag to reorder. */
export function ToolRowsEditor({
  rows,
  steps,
  onAdd,
  onUpdate,
  onRemove,
  onReorder,
}: {
  rows: ToolRow[]
  /** when non-empty, flags a row if any step uses more of it than the recipe-level quantity */
  steps?: RecipeStep[]
  onAdd: () => void
  onUpdate: (localId: string, changes: Partial<ToolRow>) => void
  onRemove: (localId: string) => void
  onReorder: (next: ToolRow[]) => void
}) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex justify-end">
        <Button type="button" variant="outline" size="sm" onClick={onAdd}>Thêm dụng cụ</Button>
      </div>
      <SortableList items={rows} getId={(row) => row.localId} onReorder={onReorder}>
      {rows.map((tool) => {
        const overusedStep =
          steps && tool.name ? steps.find((step) => (step.tools.find((row) => row.ref === tool.ref)?.quantity ?? 0) > tool.quantity) : undefined
        return (
          <SortableItem key={tool.localId} id={tool.localId} className="flex flex-col gap-1">
            {(handleProps) => (
            <>
            <div className="flex items-center gap-2">
              <SortableHandle handleProps={handleProps} label="Kéo để sắp xếp dụng cụ" className="size-6" />
              <div className="flex-1">
                <CatalogPicker
                  value={tool.name}
                  placeholder="Tìm dụng cụ..."
                  onSearch={async (q): Promise<CatalogOption[]> => {
                    const page = await toolService.list(q, { size: 8 })
                    return page.content.map((item) => ({ id: item.id, name: item.name }))
                  }}
                  onSelect={(option) => onUpdate(tool.localId, { toolId: option.id, name: option.name, unpublished: false })}
                  onCreate={async (name) => {
                    const created = await toolService.create({ name })
                    return { id: created.id, name: created.name }
                  }}
                  createLabel={(name) => `+ Tạo dụng cụ mới "${name}"`}
                />
              </div>
              <Input
                aria-label="Số lượng dụng cụ"
                type="number"
                min={0}
                className="w-20"
                value={tool.quantity}
                onChange={(e) => onUpdate(tool.localId, { quantity: Number(e.target.value) || 0 })}
              />
              <Button type="button" variant="ghost" size="icon-sm" aria-label="Xóa dụng cụ" title="Xóa dụng cụ" onClick={() => onRemove(tool.localId)}>
                <X className="size-4" />
              </Button>
            </div>
            <Input
              aria-label="Ghi chú dụng cụ"
              className="ml-8 w-[calc(100%-2rem)]"
              placeholder="Ghi chú (không bắt buộc)"
              value={tool.note}
              onChange={(e) => onUpdate(tool.localId, { note: e.target.value })}
            />
            {tool.unpublished && <UnpublishedHint name={tool.name} />}
            {overusedStep && (
              <p className="ml-8 text-xs text-destructive">
                Bước {overusedStep.stepNumber} đang dùng nhiều hơn số lượng {tool.quantity} này — giảm số lượng ở bước đó hoặc tăng số lượng ở đây.
              </p>
            )}
            </>
            )}
          </SortableItem>
        )
      })}
      </SortableList>
    </div>
  )
}
