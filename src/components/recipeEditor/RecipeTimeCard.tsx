import { useMemo } from "react"

import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { computeTimesFromSteps, type RecipeFormData } from "@/lib/recipeForm"

interface RecipeTimeCardProps {
  form: RecipeFormData
  onPatch: (partial: Partial<RecipeFormData>) => void
}

/** Prep / cook time and servings. Once there are steps the times are summed from them and read-only. */
export function RecipeTimeCard({ form, onPatch }: RecipeTimeCardProps) {
  const derivedTimes = useMemo(() => computeTimesFromSteps(form.steps), [form.steps])
  const hasSteps = form.steps.length > 0
  const { prepTime, cookTime } = hasSteps ? derivedTimes : form

  return (
    <Card>
      <CardHeader className="font-semibold">Thời gian & khẩu phần</CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-3">
          <div className="grid gap-2">
            <Label htmlFor="r-prep">Chuẩn bị (phút)</Label>
            <Input
              id="r-prep"
              type="number"
              min={0}
              disabled={hasSteps}
              value={prepTime}
              onChange={(e) => onPatch({ prepTime: Number(e.target.value) || 0 })}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="r-cook">Nấu (phút)</Label>
            <Input
              id="r-cook"
              type="number"
              min={0}
              disabled={hasSteps}
              value={cookTime}
              onChange={(e) => onPatch({ cookTime: Number(e.target.value) || 0 })}
            />
          </div>
        </div>
        {hasSteps && (
          <p className="text-xs text-muted-foreground">Tự tính từ thời gian của các bước Sơ chế / Nấu.</p>
        )}
        <div className="grid gap-2">
          <Label htmlFor="r-servings">Khẩu phần (người)</Label>
          <Input id="r-servings" type="number" min={1} value={form.servings} onChange={(e) => onPatch({ servings: Number(e.target.value) || 0 })} />
        </div>
        <div className="grid grid-cols-3 gap-2 rounded-lg bg-muted/50 p-3 text-center">
          <div>
            <p className="text-lg font-semibold tabular-nums">{prepTime + cookTime}</p>
            <p className="text-xs text-muted-foreground">phút</p>
          </div>
          <div>
            <p className="text-lg font-semibold tabular-nums">{form.ingredients.length}</p>
            <p className="text-xs text-muted-foreground">nguyên liệu</p>
          </div>
          <div>
            <p className="text-lg font-semibold tabular-nums">{form.steps.length}</p>
            <p className="text-xs text-muted-foreground">bước</p>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
