import { useEffect, useMemo, useState } from "react"
import { Loader2, RotateCw } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { LinesSkeleton } from "@/components/ui/skeleton-patterns"
import { getApiErrorCode, getRecipeErrorMessage } from "@/lib/apiError"
import { STATUS_TONE_CLASS } from "@/lib/statusStyles"
import { VEGETARIAN_STATUSES, VEGETARIAN_STATUS_LABEL } from "@/lib/vegetarianStatus"
import { allergenService } from "@/services/allergenService"
import { ingredientService } from "@/services/ingredientService"
import { VegetarianStatus } from "@/types"
import type { Allergen, Ingredient } from "@/types"

// BE `IngredientRequest.allergenIds` @Size(max = 20).
const MAX_ALLERGENS = 20

interface IngredientTagsDialogProps {
  /** The ingredient being edited; `null` closes the dialog. */
  ingredient: Ingredient | null
  onClose: () => void
  onSaved: (saved: Ingredient) => void
}

/**
 * Edits the vegetarian tag and the allergens of one ingredient in a single `PUT /api/v1/ingredients/{id}`
 * (`allergenIds` replaces the set).
 * The allergen options are the active allergens plus the ones already tagged: `GET /allergens` omits inactive ones, and
 * building the list from it alone would silently drop a deactivated allergen on save. The BE keeps an already
 * tagged allergen even when inactive, but won't accept it again once removed.
 */
export function IngredientTagsDialog({ ingredient, onClose, onSaved }: IngredientTagsDialogProps) {
  const [active, setActive] = useState<Allergen[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [vegetarian, setVegetarian] = useState<VegetarianStatus>(VegetarianStatus.Unknown)
  const [isSaving, setIsSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)

  const ingredientId = ingredient?.id

  useEffect(() => {
    if (!ingredientId) return
    setSaveError(null)
    setSelected(new Set((ingredient?.allergens ?? []).map((a) => a.id)))
    setVegetarian(ingredient?.vegetarianStatus ?? VegetarianStatus.Unknown)
    // Only re-seed when a different ingredient is opened.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ingredientId])

  useEffect(() => {
    if (!ingredientId) return
    let cancelled = false
    setIsLoading(true)
    setLoadError(null)
    allergenService
      .listActive()
      .then((list) => {
        if (!cancelled) setActive(list)
      })
      .catch((err) => {
        if (!cancelled) setLoadError(getRecipeErrorMessage(err, "Không tải được danh mục chất gây dị ứng."))
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [ingredientId, reloadKey])

  const options = useMemo(() => {
    const byId = new Map<string, Allergen>()
    for (const allergen of active) byId.set(allergen.id, allergen)
    for (const allergen of ingredient?.allergens ?? []) if (!byId.has(allergen.id)) byId.set(allergen.id, allergen)
    return [...byId.values()].sort((a, b) => a.name.localeCompare(b.name, "vi"))
  }, [active, ingredient])

  const isFull = selected.size >= MAX_ALLERGENS

  function toggle(id: string, checked: boolean) {
    setSelected((current) => {
      const next = new Set(current)
      if (checked) next.add(id)
      else next.delete(id)
      return next
    })
  }

  async function dropUnavailable() {
    try {
      const list = await allergenService.listActive()
      const allowed = new Set([...list, ...(ingredient?.allergens ?? [])].map((a) => a.id))
      setActive(list)
      setSelected((current) => new Set([...current].filter((id) => allowed.has(id))))
    } catch {
      // Keep the current list; the save error is already shown.
    }
  }

  async function handleSave() {
    if (!ingredient) return
    setIsSaving(true)
    setSaveError(null)
    try {
      const saved = await ingredientService.update(ingredient.id, {
        name: ingredient.name,
        vegetarianStatus: vegetarian,
        // Omitted = unchanged: without the options on screen there was nothing to edit.
        allergenIds: loadError ? undefined : [...selected],
      })
      onSaved(saved)
      onClose()
    } catch (err) {
      setSaveError(getRecipeErrorMessage(err, "Không lưu được nhãn của nguyên liệu. Vui lòng thử lại."))
      // An allergen switched off since the dialog opened: reload the list and untick it.
      if (getApiErrorCode(err) === "INVALID_ALLERGEN_SELECTION") await dropUnavailable()
    } finally {
      setIsSaving(false)
    }
  }

  function renderOptions() {
    if (isLoading) return <LinesSkeleton lines={4} />
    if (loadError) {
      return (
        <div className="flex flex-col items-center gap-3 py-6 text-center">
          <p className="text-sm text-destructive">{loadError}</p>
          <Button variant="outline" size="sm" onClick={() => setReloadKey((k) => k + 1)}>
            <RotateCw className="size-4" /> Thử lại
          </Button>
        </div>
      )
    }
    if (options.length === 0) {
      return (
        <p className="py-6 text-center text-sm text-muted-foreground">
          Chưa có chất gây dị ứng nào trong danh mục. Admin cần tạo danh mục trước.
        </p>
      )
    }
    return (
      <ul className="flex max-h-64 flex-col gap-1 overflow-y-auto pr-1">
        {options.map((allergen) => {
          const checked = selected.has(allergen.id)
          const inputId = `ingredient-allergen-${allergen.id}`
          return (
            <li key={allergen.id}>
              <label
                htmlFor={inputId}
                className="flex cursor-pointer items-start gap-3 rounded-md px-2 py-2 hover:bg-muted/50 has-disabled:cursor-not-allowed"
              >
                <Checkbox
                  id={inputId}
                  className="mt-0.5"
                  checked={checked}
                  disabled={isSaving || (!checked && isFull)}
                  onCheckedChange={(value) => toggle(allergen.id, value === true)}
                />
                <span className="flex min-w-0 flex-col">
                  <span className="flex items-center gap-2 text-sm font-medium">
                    {allergen.name}
                    {!allergen.active && <Badge className={STATUS_TONE_CLASS.neutral}>Ngừng sử dụng</Badge>}
                  </span>
                  {allergen.description && <span className="text-xs text-muted-foreground">{allergen.description}</span>}
                </span>
              </label>
            </li>
          )
        })}
      </ul>
    )
  }

  const hasInactive = options.some((a) => !a.active)

  return (
    <Dialog open={!!ingredient} onOpenChange={(open) => !open && !isSaving && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Dị ứng và ăn chay của “{ingredient?.name ?? ""}”</DialogTitle>
          <DialogDescription>
            Dùng để cảnh báo khách đã khai báo dị ứng và nhận biết món chay.
          </DialogDescription>
        </DialogHeader>

        {saveError && (
          <p role="alert" className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {saveError}
          </p>
        )}

        <div className="flex flex-col gap-2">
          <p id="ingredient-vegetarian-label" className="text-sm font-semibold">Ăn chay</p>
          <RadioGroup
            aria-labelledby="ingredient-vegetarian-label"
            className="flex flex-wrap gap-x-6 gap-y-2"
            value={vegetarian}
            disabled={isSaving}
            onValueChange={(next) => setVegetarian(next as VegetarianStatus)}
          >
            {VEGETARIAN_STATUSES.map((status) => (
              <div key={status} className="flex items-center gap-2">
                <RadioGroupItem id={`ingredient-vegetarian-${status}`} value={status} />
                <Label htmlFor={`ingredient-vegetarian-${status}`} className="cursor-pointer font-normal">
                  {VEGETARIAN_STATUS_LABEL[status]}
                </Label>
              </div>
            ))}
          </RadioGroup>
        </div>

        <div className="flex flex-col gap-2">
          <div>
            <p className="text-sm font-semibold">Chất gây dị ứng</p>
            <p className="text-xs text-muted-foreground">Bỏ chọn hết nếu nguyên liệu không chứa chất nào.</p>
          </div>
          {renderOptions()}
        </div>

        {!isLoading && !loadError && options.length > 0 && (
          <p className="text-xs text-muted-foreground">
            Đã chọn {selected.size}/{MAX_ALLERGENS}.
            {hasInactive && " Chất đã ngừng sử dụng vẫn được giữ nếu để chọn, nhưng bỏ chọn rồi lưu thì không gắn lại được."}
          </p>
        )}

        <DialogFooter>
          <Button type="button" variant="outline" disabled={isSaving} onClick={onClose}>
            Đóng
          </Button>
          <Button type="button" disabled={isSaving || isLoading} onClick={() => void handleSave()}>
            {isSaving && <Loader2 className="size-4 animate-spin" />}
            {isSaving ? "Đang lưu…" : "Lưu"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
