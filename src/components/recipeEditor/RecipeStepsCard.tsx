import { useRef, useState, type ChangeEvent } from "react"
import { Plus } from "lucide-react"

import { SortableItem, SortableList } from "@/components/common/SortableList"
import { RecipeStepCard } from "@/components/recipeEditor/RecipeStepCard"
import { SectionTitle } from "@/components/recipeEditor/SectionTitle"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import type { IngredientRow, RecipeStep, ToolRow } from "@/lib/recipeForm"
import { IMAGE_ACCEPT } from "@/services/mediaService"

interface RecipeStepsCardProps {
  steps: RecipeStep[]
  ingredients: IngredientRow[]
  tools: ToolRow[]
  /** From `useRecipeUploads`; a step's key is `step:<id>`. */
  uploadProgress: Record<string, number>
  onAdd: () => void
  onUpdate: (id: string, changes: Partial<RecipeStep>) => void
  onMove: (id: string, direction: -1 | 1) => void
  onRemove: (id: string) => void
  onReorder: (next: RecipeStep[]) => void
  onUploadImage: (stepId: string, file: File) => void
}

/** The sortable list of steps. One hidden file input serves every step's image button. */
export function RecipeStepsCard({
  steps,
  ingredients,
  tools,
  uploadProgress,
  onAdd,
  onUpdate,
  onMove,
  onRemove,
  onReorder,
  onUploadImage,
}: RecipeStepsCardProps) {
  const imageInputRef = useRef<HTMLInputElement>(null)
  const [imageStepId, setImageStepId] = useState<string | null>(null)

  function pickImage(stepId: string) {
    setImageStepId(stepId)
    imageInputRef.current?.click()
  }

  function handleImageChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ""
    setImageStepId(null)
    if (file && imageStepId) onUploadImage(imageStepId, file)
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-2">
        <SectionTitle title="Các bước thực hiện" count={steps.length} description="Kéo biểu tượng ⋮⋮ hoặc dùng nút ↑/↓ để sắp xếp. Mỗi bước chọn nguyên liệu, dụng cụ từ danh sách phía trên." />
        <Button type="button" variant="outline" size="sm" onClick={onAdd}><Plus className="size-4" /> Thêm bước</Button>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {steps.length === 0 && (
          <button
            type="button"
            onClick={onAdd}
            className="flex flex-col items-center gap-1 rounded-lg border border-dashed py-8 text-sm text-muted-foreground hover:bg-muted/40"
          >
            <Plus className="size-5" /> Chưa có bước nào — bấm để thêm bước đầu tiên
          </button>
        )}
        <SortableList items={steps} getId={(step) => step.id} onReorder={onReorder}>
        {steps.map((step, index) => (
          <SortableItem key={step.id} id={step.id}>
          {(handleProps) => (
              <RecipeStepCard
                step={step}
                isFirst={index === 0}
                isLast={index === steps.length - 1}
                handleProps={handleProps}
                ingredients={ingredients}
                tools={tools}
                uploadPercent={uploadProgress[`step:${step.id}`] ?? null}
                onUpdate={(changes) => onUpdate(step.id, changes)}
                onMove={(direction) => onMove(step.id, direction)}
                onRemove={() => onRemove(step.id)}
                onPickImage={() => pickImage(step.id)}
              />
            )}
          </SortableItem>
        ))}
        </SortableList>
        <input ref={imageInputRef} type="file" accept={IMAGE_ACCEPT} className="hidden" onChange={handleImageChange} />
      </CardContent>
    </Card>
  )
}
