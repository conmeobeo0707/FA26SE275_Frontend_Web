import { ArrowDown, ArrowUp, Camera, X } from "lucide-react"

import { SortableHandle, type SortableHandleProps } from "@/components/common/SortableList"
import { StepIngredientChecklist, StepToolChecklist } from "@/components/recipeEditor/StepChecklists"
import { UploadOverlay } from "@/components/recipeEditor/UploadOverlay"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Textarea } from "@/components/ui/textarea"
import { generateId, type IngredientRow, type RecipeStep, type StepType, type ToolRow } from "@/lib/recipeForm"

const STEP_TYPE_OPTIONS: { value: StepType; label: string }[] = [
  { value: "preparation", label: "Sơ chế" },
  { value: "cooking", label: "Nấu" },
]

interface RecipeStepCardProps {
  step: RecipeStep
  isFirst: boolean
  isLast: boolean
  handleProps: SortableHandleProps
  /** Recipe-level rows the step picks from. */
  ingredients: IngredientRow[]
  tools: ToolRow[]
  /** Image upload progress (0-100); `null` = idle. */
  uploadPercent: number | null
  onUpdate: (changes: Partial<RecipeStep>) => void
  onMove: (direction: -1 | 1) => void
  onRemove: () => void
  onPickImage: () => void
}

/** One cooking step: instruction, type, duration, note, the ingredients / tools it uses, and its image. */
export function RecipeStepCard({
  step,
  isFirst,
  isLast,
  handleProps,
  ingredients,
  tools,
  uploadPercent,
  onUpdate,
  onMove,
  onRemove,
  onPickImage,
}: RecipeStepCardProps) {
  function toggleIngredient(option: IngredientRow, checked: boolean) {
    onUpdate({
      ingredients: checked
        ? [
            ...step.ingredients,
            { localId: generateId(), ref: option.ref, ingredientId: option.ingredientId, name: option.name, unitId: option.unitId, unitName: option.unitName, quantity: 1, note: "" },
          ]
        : step.ingredients.filter((ing) => ing.ref !== option.ref),
    })
  }
  function updateIngredient(localId: string, changes: Partial<IngredientRow>) {
    onUpdate({ ingredients: step.ingredients.map((ing) => (ing.localId === localId ? { ...ing, ...changes } : ing)) })
  }

  function toggleTool(option: ToolRow, checked: boolean) {
    onUpdate({
      tools: checked
        ? [...step.tools, { localId: generateId(), ref: option.ref, toolId: option.toolId, name: option.name, quantity: option.quantity || 1, note: "" }]
        : step.tools.filter((tool) => tool.ref !== option.ref),
    })
  }
  function updateTool(localId: string, changes: Partial<ToolRow>) {
    onUpdate({ tools: step.tools.map((tool) => (tool.localId === localId ? { ...tool, ...changes } : tool)) })
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <div className="flex items-center gap-2">
          <SortableHandle handleProps={handleProps} label="Kéo để sắp xếp bước" />
          <Badge variant="secondary">Bước {step.stepNumber}</Badge>
        </div>
        <div className="flex items-center gap-1">
          <Button type="button" variant="ghost" size="icon-sm" aria-label="Đưa bước lên" title="Đưa bước lên" disabled={isFirst} onClick={() => onMove(-1)}>
            <ArrowUp className="size-4" />
          </Button>
          <Button type="button" variant="ghost" size="icon-sm" aria-label="Đưa bước xuống" title="Đưa bước xuống" disabled={isLast} onClick={() => onMove(1)}>
            <ArrowDown className="size-4" />
          </Button>
          <Button type="button" variant="ghost" size="icon-sm" aria-label="Xóa bước" title="Xóa bước" onClick={onRemove}>
            <X className="size-4" />
          </Button>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <Label htmlFor={`step-description-${step.id}`}>Hướng dẫn</Label>
        <Textarea
          id={`step-description-${step.id}`}
          className="-mt-1"
          rows={3}
          placeholder="Hướng dẫn bước này..."
          value={step.description}
          onChange={(e) => onUpdate({ description: e.target.value })}
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="grid gap-2">
            <Label id={`step-type-${step.id}`}>Loại bước</Label>
            <RadioGroup
              aria-labelledby={`step-type-${step.id}`}
              className="flex gap-4"
              value={step.stepType}
              onValueChange={(v) => onUpdate({ stepType: v as StepType })}
            >
              {STEP_TYPE_OPTIONS.map((opt) => (
                <label key={opt.value} className="flex items-center gap-2 text-sm">
                  <RadioGroupItem value={opt.value} />
                  {opt.label}
                </label>
              ))}
            </RadioGroup>
          </div>
          <div className="grid gap-2">
            <Label htmlFor={`step-duration-${step.id}`}>Thời gian (phút)</Label>
            <Input
              id={`step-duration-${step.id}`}
              type="number"
              min={0}
              value={step.durationMinutes}
              onChange={(e) => onUpdate({ durationMinutes: Number(e.target.value) || 0 })}
            />
          </div>
        </div>
        <div className="grid gap-2">
          <Label htmlFor={`step-note-${step.id}`}>Ghi chú (tuỳ chọn)</Label>
          <Textarea
            id={`step-note-${step.id}`}
            rows={2}
            value={step.notes}
            onChange={(e) => onUpdate({ notes: e.target.value })}
          />
        </div>
        <div className="grid gap-3 rounded-lg border p-3">
          <Label className="text-xs text-muted-foreground">Nguyên liệu dùng ở bước này (tuỳ chọn)</Label>
          <StepIngredientChecklist
            options={ingredients}
            selected={step.ingredients}
            onToggle={toggleIngredient}
            onQuantityChange={(localId, quantity) => updateIngredient(localId, { quantity })}
            onNoteChange={(localId, note) => updateIngredient(localId, { note })}
          />
        </div>
        <div className="grid gap-3 rounded-lg border p-3">
          <Label className="text-xs text-muted-foreground">Dụng cụ dùng ở bước này (tuỳ chọn)</Label>
          <StepToolChecklist
            options={tools}
            selected={step.tools}
            onToggle={toggleTool}
            onQuantityChange={(localId, quantity) => updateTool(localId, { quantity })}
            onNoteChange={(localId, note) => updateTool(localId, { note })}
          />
        </div>
        {step.image ? (
          <div className="group relative aspect-4/3 w-full max-w-xs overflow-hidden rounded-lg border">
            <img src={step.image} alt={`Bước ${step.stepNumber}`} className="size-full object-cover" />
            <UploadOverlay percent={uploadPercent} label="Đang tải ảnh" />
            <div className="absolute inset-0 flex items-center justify-center gap-2 bg-black/50 opacity-0 transition-opacity group-hover:opacity-100">
              <Button type="button" size="sm" variant="secondary" onClick={onPickImage}>Thay</Button>
              <Button type="button" size="sm" variant="secondary" onClick={() => onUpdate({ image: null, imageId: null })}>Xóa</Button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={onPickImage}
            disabled={uploadPercent !== null}
            className="relative flex aspect-4/3 w-full max-w-xs items-center justify-center overflow-hidden rounded-lg border border-dashed text-sm text-muted-foreground"
          >
            <UploadOverlay percent={uploadPercent} label="Đang tải ảnh" />
            <Camera className="mr-2 size-4" /> Thêm ảnh
          </button>
        )}
      </CardContent>
    </Card>
  )
}
