import { useState } from "react"
import { Plus } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { getDuplicateNameErrorMessage } from "@/lib/apiError"
import type { RecipeDifficulty, RecipeFormData } from "@/lib/recipeForm"
import { recipeCategoryService } from "@/services/recipeCategoryService"
import type { RecipeCategory } from "@/types"

const DIFFICULTY_OPTIONS: { value: RecipeDifficulty; label: string; tone: string }[] = [
  { value: "easy", label: "Dễ", tone: "text-success border-success/30 has-[[data-state=checked]]:bg-success/15 has-[[data-state=checked]]:border-success" },
  { value: "medium", label: "Trung bình", tone: "text-warning border-warning/30 has-[[data-state=checked]]:bg-warning/15 has-[[data-state=checked]]:border-warning" },
  { value: "hard", label: "Khó", tone: "text-destructive border-destructive/30 has-[[data-state=checked]]:bg-destructive/15 has-[[data-state=checked]]:border-destructive" },
]

interface RecipeClassificationCardProps {
  categories: RecipeCategory[]
  categoryId: string
  difficulty: RecipeDifficulty
  onPatch: (partial: Partial<RecipeFormData>) => void
  onCategoryCreated: (category: RecipeCategory) => void
}

/** Category (with a "create new" dialog) and difficulty. */
export function RecipeClassificationCard({
  categories,
  categoryId,
  difficulty,
  onPatch,
  onCategoryCreated,
}: RecipeClassificationCardProps) {
  const [newName, setNewName] = useState("")
  const [dialogOpen, setDialogOpen] = useState(false)
  const [isCreating, setIsCreating] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleCreate() {
    const name = newName.trim()
    if (!name) return
    setIsCreating(true)
    setError(null)
    try {
      const created = await recipeCategoryService.create({ name })
      onCategoryCreated(created)
      onPatch({ categoryId: created.id })
      setNewName("")
      setDialogOpen(false)
    } catch (err) {
      setError(getDuplicateNameErrorMessage(err) ?? "Không thể tạo danh mục (có thể đã tồn tại).")
    } finally {
      setIsCreating(false)
    }
  }

  return (
    <Card>
      <CardHeader className="font-semibold">Phân loại</CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="grid gap-2">
          <Label htmlFor="recipe-category">Danh mục</Label>
          <div className="flex gap-2">
            <Select value={categoryId} onValueChange={(v) => onPatch({ categoryId: v })}>
              <SelectTrigger id="recipe-category" className="w-full"><SelectValue placeholder="Chọn danh mục" /></SelectTrigger>
              <SelectContent>
                {categories.map((cat) => (
                  <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
              <DialogTrigger asChild>
                <Button type="button" variant="outline" size="icon" title="Tạo danh mục mới" aria-label="Tạo danh mục mới">
                  <Plus className="size-4" />
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Tạo danh mục mới</DialogTitle>
                </DialogHeader>
                {error && <p className="text-sm text-destructive">{error}</p>}
                <Input
                  aria-label="Tên danh mục mới"
                  placeholder="Tên danh mục..."
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleCreate()}
                />
                <DialogFooter>
                  <Button type="button" disabled={isCreating} onClick={handleCreate}>
                    Tạo danh mục
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </div>
        <div className="grid gap-2">
          <Label id="recipe-difficulty">Độ khó</Label>
          <RadioGroup
            aria-labelledby="recipe-difficulty"
            className="grid grid-cols-[repeat(3,minmax(0,1fr))] gap-2"
            value={difficulty}
            onValueChange={(v) => onPatch({ difficulty: v as RecipeDifficulty })}
          >
            {DIFFICULTY_OPTIONS.map((opt) => (
              <label
                key={opt.value}
                className={`flex min-w-0 cursor-pointer items-center justify-center rounded-md border px-2 py-2 text-sm whitespace-nowrap has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring/50 ${opt.tone}`}>
                <RadioGroupItem value={opt.value} className="sr-only" />
                {opt.label}
              </label>
            ))}
          </RadioGroup>
        </div>
      </CardContent>
    </Card>
  )
}
