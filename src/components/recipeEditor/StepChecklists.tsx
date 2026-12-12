import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import type { IngredientRow, ToolRow } from "@/lib/recipeForm"

// Step-level ingredients/tools are a subset of what's already on the recipe — pick by checkbox
// from that list instead of searching the catalog again.
export function StepIngredientChecklist({
  options,
  selected,
  onToggle,
  onQuantityChange,
  onNoteChange,
}: {
  options: IngredientRow[]
  selected: IngredientRow[]
  onToggle: (option: IngredientRow, checked: boolean) => void
  onQuantityChange: (localId: string, quantity: number) => void
  onNoteChange: (localId: string, note: string) => void
}) {
  const available = options.filter((option) => option.name)
  if (available.length === 0) {
    return <p className="text-xs text-muted-foreground">Thêm nguyên liệu ở mục "Nguyên liệu (cả công thức)" phía trên trước.</p>
  }
  return (
    <div className="flex flex-col gap-1.5">
      {available.map((option) => {
        const match = selected.find((row) => row.ref === option.ref)
        return (
          <div key={option.localId} className="flex items-center gap-2">
            <Checkbox aria-label={`Dùng ${option.name} ở bước này`} checked={!!match} onCheckedChange={(checked) => onToggle(option, checked === true)} />
            <span className="flex-1 text-sm">{option.name}</span>
            {match && (
              <>
                <Input aria-label={`Số lượng ${option.name}`}
                  type="number"
                  min={0}
                  className="h-7 w-16"
                  value={match.quantity}
                  onChange={(e) => onQuantityChange(match.localId, Number(e.target.value) || 0)}
                />
                <span className="w-10 text-xs text-muted-foreground">{option.unitName}</span>
                <Input aria-label={`Ghi chú ${option.name}`}
                  className="h-7 w-32"
                  placeholder="Ghi chú"
                  value={match.note}
                  onChange={(e) => onNoteChange(match.localId, e.target.value)}
                />
              </>
            )}
          </div>
        )
      })}
    </div>
  )
}

export function StepToolChecklist({
  options,
  selected,
  onToggle,
  onQuantityChange,
  onNoteChange,
}: {
  options: ToolRow[]
  selected: ToolRow[]
  onToggle: (option: ToolRow, checked: boolean) => void
  onQuantityChange: (localId: string, quantity: number) => void
  onNoteChange: (localId: string, note: string) => void
}) {
  const available = options.filter((option) => option.name)
  if (available.length === 0) {
    return <p className="text-xs text-muted-foreground">Thêm dụng cụ ở mục "Dụng cụ (cả công thức)" phía trên trước.</p>
  }
  return (
    <div className="flex flex-col gap-1.5">
      {available.map((option) => {
        const match = selected.find((row) => row.ref === option.ref)
        return (
          <div key={option.localId} className="flex items-center gap-2">
            <Checkbox aria-label={`Dùng ${option.name} ở bước này`} checked={!!match} onCheckedChange={(checked) => onToggle(option, checked === true)} />
            <span className="flex-1 text-sm">{option.name}</span>
            {match && (
              <>
                <Input aria-label={`Số lượng ${option.name}`}
                  type="number"
                  min={0}
                  className="h-7 w-16"
                  value={match.quantity}
                  onChange={(e) => onQuantityChange(match.localId, Number(e.target.value) || 0)}
                />
                <Input aria-label={`Ghi chú ${option.name}`}
                  className="h-7 w-32"
                  placeholder="Ghi chú"
                  value={match.note}
                  onChange={(e) => onNoteChange(match.localId, e.target.value)}
                />
              </>
            )}
          </div>
        )
      })}
    </div>
  )
}
