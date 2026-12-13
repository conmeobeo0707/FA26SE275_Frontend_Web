import { useEffect, useState } from "react"

import { getApiErrorStatus, getRecipeErrorMessage } from "@/lib/apiError"
import {
  computeTimesFromSteps,
  generateId,
  INITIAL_FORM,
  mapApiRecipeToForm,
  roundQuantity,
  withIngredientTotalsFromSteps,
  type IngredientRow,
  type RecipeFormData,
  type RecipeStep,
  type ToolRow,
} from "@/lib/recipeForm"
import { recipeApiService } from "@/services/recipeApiService"

/**
 * State of the recipe editor: loads recipe `id` (or starts blank without one) and keeps the recipe-level rows
 * and the steps that reference them consistent.
 */
export function useRecipeForm(id: string | undefined) {
  const [form, setForm] = useState<RecipeFormData>(INITIAL_FORM)
  const [isLoading, setIsLoading] = useState(!!id)
  const [isDirty, setIsDirty] = useState(false)
  /** failed initial load (404 also covers someone else's PERSONAL recipe — the BE hides it on purpose) */
  const [loadError, setLoadError] = useState<{ status?: number; message: string } | null>(null)
  /** title as loaded from the BE — names the "…/recipes/:id" breadcrumb (not live-updated while typing) */
  const [loadedTitle, setLoadedTitle] = useState("")

  useEffect(() => {
    setIsDirty(false)
    setLoadError(null)
    if (!id) {
      setForm(INITIAL_FORM)
      setIsLoading(false)
      return
    }
    let cancelled = false
    setIsLoading(true)
    recipeApiService
      .get(id)
      .then((recipe) => {
        if (cancelled) return
        setForm(mapApiRecipeToForm(recipe))
        setLoadedTitle(recipe.title)
      })
      .catch((err) => {
        if (!cancelled) setLoadError({ status: getApiErrorStatus(err), message: getRecipeErrorMessage(err, "Không thể tải công thức.") })
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [id])

  function patch(partial: Partial<RecipeFormData>) {
    setForm((f) => ({ ...f, ...partial }))
    setIsDirty(true)
  }

  function addIngredient() {
    patch({ ingredients: [...form.ingredients, { localId: generateId(), ref: `i-${generateId()}`, ingredientId: null, name: "", unitId: null, unitName: "", quantity: 1, note: "" }] })
  }
  function updateIngredient(localId: string, changes: Partial<IngredientRow>) {
    patch({ ingredients: form.ingredients.map((ing) => (ing.localId === localId ? { ...ing, ...changes } : ing)) })
  }
  function removeIngredient(localId: string) {
    const removed = form.ingredients.find((ing) => ing.localId === localId)
    patch({
      ingredients: form.ingredients.filter((ing) => ing.localId !== localId),
      // Drop it from any step that referenced it too, so a step never ends up using an
      // ingredient the recipe itself no longer lists.
      steps: form.steps.map((step) => ({
        ...step,
        ingredients: step.ingredients.filter((ing) => !removed || ing.ref !== removed.ref),
      })),
    })
  }

  function addTool() {
    patch({ tools: [...form.tools, { localId: generateId(), ref: `t-${generateId()}`, toolId: null, name: "", quantity: 1, note: "" }] })
  }
  function updateTool(localId: string, changes: Partial<ToolRow>) {
    patch({ tools: form.tools.map((tool) => (tool.localId === localId ? { ...tool, ...changes } : tool)) })
  }
  function removeTool(localId: string) {
    const removed = form.tools.find((tool) => tool.localId === localId)
    patch({
      tools: form.tools.filter((tool) => tool.localId !== localId),
      steps: form.steps.map((step) => ({
        ...step,
        tools: step.tools.filter((tool) => !removed || tool.ref !== removed.ref),
      })),
    })
  }

  function addStep() {
    patch({
      steps: [
        ...form.steps,
        { id: generateId(), stepNumber: form.steps.length + 1, title: "", description: "", durationMinutes: 5, notes: "", stepType: "preparation", image: null, imageId: null, extraImageIds: [], ingredients: [], tools: [] },
      ],
    })
  }
  function updateStep(id: string, changes: Partial<RecipeStep>) {
    patch({ steps: form.steps.map((step) => (step.id === id ? { ...step, ...changes } : step)) })
  }
  /** Functional update — the form may have changed while the upload was in flight. */
  function setStepImage(stepId: string, image: { url: string; id: string }) {
    setForm((f) => ({ ...f, steps: f.steps.map((step) => (step.id === stepId ? { ...step, image: image.url, imageId: image.id } : step)) }))
    setIsDirty(true)
  }
  function removeStep(id: string) {
    const remaining = form.steps.filter((step) => step.id !== id).map((step, index) => ({ ...step, stepNumber: index + 1 }))
    if (remaining.length === 0) {
      // Removing the last step re-enables manual ingredient quantities and prep/cook times — start them from
      // the totals the steps added up to, not the stale values typed before steps existed.
      const totals = withIngredientTotalsFromSteps(form).ingredients
      patch({
        steps: remaining,
        ...computeTimesFromSteps(form.steps),
        ingredients: totals.map((row) => ({ ...row, quantity: roundQuantity(row.quantity) })),
      })
      return
    }
    patch({ steps: remaining })
  }
  function reorderSteps(next: RecipeStep[]) {
    patch({ steps: next.map((step, i) => ({ ...step, stepNumber: i + 1 })) })
  }
  function moveStep(id: string, direction: -1 | 1) {
    const index = form.steps.findIndex((step) => step.id === id)
    const targetIndex = index + direction
    if (targetIndex < 0 || targetIndex >= form.steps.length) return
    const next = [...form.steps]
    const [item] = next.splice(index, 1)
    next.splice(targetIndex, 0, item)
    const resequenced = next.map((step, i) => ({ ...step, stepNumber: i + 1 }))
    patch({ steps: resequenced })
  }

  return {
    form,
    isLoading,
    isDirty,
    loadError,
    loadedTitle,
    /** Call after a successful save. */
    markSaved: () => setIsDirty(false),
    patch,
    addIngredient,
    updateIngredient,
    removeIngredient,
    addTool,
    updateTool,
    removeTool,
    addStep,
    updateStep,
    setStepImage,
    removeStep,
    reorderSteps,
    moveStep,
  }
}
