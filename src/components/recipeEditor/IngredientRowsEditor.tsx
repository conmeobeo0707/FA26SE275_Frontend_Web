import { X } from "lucide-react"
import { toast } from "sonner"

import { SortableHandle, SortableItem, SortableList } from "@/components/common/SortableList"
import { UnpublishedHint } from "@/components/recipeEditor/UnpublishedHint"
import { CatalogPicker, type CatalogOption } from "@/components/recipes/CatalogPicker"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ingredientUsageAcrossSteps, roundQuantity, type IngredientRow, type RecipeStep } from "@/lib/recipeForm"
import { ingredientService } from "@/services/ingredientService"
import type { MeasurementUnit } from "@/types"

// The unit belongs to this recipe's line only (sent as `IngredientEmbeddedRequest.unitId`), picked from the
// PUBLISHED units of `/api/v1/units`; it is optional, so the select also offers "no unit".
const NO_UNIT = "__none__"

/** The recipe's ingredient list: pick from the catalog, set quantity / unit / note, drag to reorder. */
export function IngredientRowsEditor({
  rows,
  units,
  steps,
  onAdd,
  onUpdate,
  onRemove,
  onReorder,
}: {
  rows: IngredientRow[]
  /** PUBLISHED units from `/api/v1/units` */
  units: MeasurementUnit[]
  /** when non-empty, each row's quantity is the sum of its step quantities (read-only, see
   * `withIngredientTotalsFromSteps`); with no steps it is typed by hand */
  steps?: RecipeStep[]
  onAdd: () => void
  onUpdate: (localId: string, changes: Partial<IngredientRow>) => void
  onRemove: (localId: string) => void
  onReorder: (next: IngredientRow[]) => void
}) {
  const stepList = steps ?? []
  const hasSteps = stepList.length > 0
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <p className="text-xs text-muted-foreground">
          Chọn từ danh mục nguyên liệu chung — đơn vị chỉ áp dụng cho công thức này.
          {hasSteps && " Số lượng tự tính bằng tổng số lượng ở các bước."}
        </p>
        <Button type="button" variant="outline" size="sm" onClick={onAdd}>Thêm nguyên liệu</Button>
      </div>
      <SortableList items={rows} getId={(row) => row.localId} onReorder={onReorder}>
      {rows.map((ingredient) => {
        const total = hasSteps ? ingredientUsageAcrossSteps(ingredient.ref, stepList) : null
        return (
          <SortableItem key={ingredient.localId} id={ingredient.localId} className="flex flex-col gap-1">
            {(handleProps) => (
            <>
            <div className="flex items-center gap-2">
              <SortableHandle handleProps={handleProps} label="Kéo để sắp xếp nguyên liệu" className="size-6" />
              <div className="flex-1">
                <CatalogPicker
                  value={ingredient.name}
                  placeholder="Tìm nguyên liệu..."
                  onSearch={async (q): Promise<CatalogOption[]> => {
                    const page = await ingredientService.list(q, { size: 8 })
                    return page.content.map((item) => ({ id: item.id, name: item.name }))
                  }}
                  // The list only returns PUBLISHED items, so re-picking clears the "not approved" flag.
                  onSelect={(option) => onUpdate(ingredient.localId, { ingredientId: option.id, name: option.name, unpublished: false })}
                  onCreate={async (name) => {
                    const created = await ingredientService.create({ name })
                    toast.warning(`“${created.name}” chưa có thông tin dị ứng. Gắn chất ở Danh mục nguyên liệu nếu có.`)
                    return { id: created.id, name: created.name }
                  }}
                  createLabel={(name) => `+ Tạo nguyên liệu mới "${name}"`}
                />
              </div>
              <Input
                aria-label="Số lượng nguyên liệu"
                type="number"
                min={0}
                className="w-20"
                disabled={hasSteps}
                title={hasSteps ? "Tự tính từ các bước" : undefined}
                value={total !== null ? roundQuantity(total) : ingredient.quantity}
                onChange={(e) => onUpdate(ingredient.localId, { quantity: Number(e.target.value) || 0 })}
              />
              <Select
                value={ingredient.unitId ?? NO_UNIT}
                onValueChange={(v) =>
                  onUpdate(
                    ingredient.localId,
                    v === NO_UNIT
                      ? { unitId: null, unitName: "" }
                      : { unitId: v, unitName: units.find((unit) => unit.id === v)?.name ?? "" },
                  )
                }
              >
                <SelectTrigger aria-label="Đơn vị nguyên liệu" className="w-28"><SelectValue placeholder="Đơn vị" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={NO_UNIT}>Không có đơn vị</SelectItem>
                  {units.map((unit) => (
                    <SelectItem key={unit.id} value={unit.id}>{unit.name}</SelectItem>
                  ))}
                  {/* A loaded unit that isn't in the published list (e.g. not approved yet) still shows its name. */}
                  {ingredient.unitId && !units.some((unit) => unit.id === ingredient.unitId) && (
                    <SelectItem value={ingredient.unitId}>{ingredient.unitName || "(đơn vị cũ)"}</SelectItem>
                  )}
                </SelectContent>
              </Select>
              <Button type="button" variant="ghost" size="icon-sm" aria-label="Xóa nguyên liệu" title="Xóa nguyên liệu" onClick={() => onRemove(ingredient.localId)}>
                <X className="size-4" />
              </Button>
            </div>
            <Input
              aria-label="Ghi chú nguyên liệu"
              className="ml-8 w-[calc(100%-2rem)]"
              placeholder="Ghi chú (không bắt buộc)"
              value={ingredient.note}
              onChange={(e) => onUpdate(ingredient.localId, { note: e.target.value })}
            />
            {ingredient.unpublished && <UnpublishedHint name={ingredient.name} />}
            {total === 0 && ingredient.name && (
              <p className="ml-8 text-xs text-destructive">Chưa dùng ở bước nào — chọn nguyên liệu này ở ít nhất một bước bên dưới hoặc xoá dòng.</p>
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
