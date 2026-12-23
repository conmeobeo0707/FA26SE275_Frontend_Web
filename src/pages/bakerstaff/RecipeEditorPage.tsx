import { useEffect, useState } from "react"
import { ArrowLeft, Loader2 } from "lucide-react"
import { useNavigate, useParams } from "react-router-dom"

import { Banner } from "@/components/common/Banner"
import { ConfirmationDialog } from "@/components/common/ConfirmationDialog"
import { IngredientRowsEditor } from "@/components/recipeEditor/IngredientRowsEditor"
import { RecipeClassificationCard } from "@/components/recipeEditor/RecipeClassificationCard"
import { RecipeEditorSkeleton } from "@/components/recipeEditor/RecipeEditorSkeleton"
import { RecipeCoverCard, RecipeVideoCard } from "@/components/recipeEditor/RecipeMediaCards"
import { RecipeStepsCard } from "@/components/recipeEditor/RecipeStepsCard"
import { RecipeTimeCard } from "@/components/recipeEditor/RecipeTimeCard"
import { SectionTitle } from "@/components/recipeEditor/SectionTitle"
import { ToolRowsEditor } from "@/components/recipeEditor/ToolRowsEditor"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"
import { Textarea } from "@/components/ui/textarea"
import { ROUTES } from "@/config/routes"
import { useRecipeForm } from "@/hooks/useRecipeForm"
import { useRecipeUploads } from "@/hooks/useRecipeUploads"
import { getRecipeErrorMessage } from "@/lib/apiError"
import { buildRecipeRequest, computeTimesFromSteps, findFormError, withIngredientTotalsFromSteps } from "@/lib/recipeForm"
import { hasDuplicateMedia } from "@/lib/recipeRequest"
import { fetchAllPages } from "@/services/pageParams"
import { recipeApiService } from "@/services/recipeApiService"
import { recipeCategoryService } from "@/services/recipeCategoryService"
import { unitService } from "@/services/unitService"
import { useBreadcrumbLabel } from "@/stores/breadcrumbStore"
import { ApiRecipeStatus, type MeasurementUnit, type RecipeCategory } from "@/types"

const TITLE_MAX_LENGTH = 255 // BE `recipes.title` is a default varchar(255) column

export default function RecipeEditorPage() {
  const navigate = useNavigate()
  const { id } = useParams<{ id: string }>()
  const isEdit = !!id

  const editor = useRecipeForm(id)
  const { form, isLoading, isDirty, loadError, patch } = editor
  const [categories, setCategories] = useState<RecipeCategory[]>([])
  const [units, setUnits] = useState<MeasurementUnit[]>([])
  const [isSaving, setIsSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [isLeaveConfirmOpen, setIsLeaveConfirmOpen] = useState(false)
  /** show the inline "title required" error once the field was left blank or a save was attempted */
  const [titleTouched, setTitleTouched] = useState(false)

  const uploads = useRecipeUploads({
    onCover: (media) => patch({ coverImage: media.url, coverImageId: media.id }),
    onVideo: (media) => patch({ videoId: media.id, videoUrl: media.url }),
    onStepImage: editor.setStepImage,
    onError: setSaveError,
  })

  useEffect(() => {
    recipeCategoryService
      .list(undefined, { size: 100 })
      .then((page) => setCategories(page.content))
      .catch(() => setCategories([]))
    // PUBLISHED units only (the BE default) — the only ones a recipe may use.
    fetchAllPages((params) => unitService.list(undefined, { ...params, sort: "name,asc" }))
      .then(setUnits)
      .catch(() => setUnits([]))
  }, [])

  useEffect(() => setSaveError(null), [id])

  // Breadcrumb: "Công thức của tôi › <tên công thức> › Chỉnh sửa" instead of "› Chi tiết › Edit".
  useBreadcrumbLabel(id ? ROUTES.BAKERSTAFF.recipeDetail(id) : undefined, editor.loadedTitle)

  async function handleSave(intent: "draft" | "published") {
    if (isSaving) return
    setSaveError(null)
    const status = intent === "published" ? ApiRecipeStatus.Published : ApiRecipeStatus.Draft
    // Once there are steps, prepTime/cookTime are derived from their durationMinutes (see
    // computeTimesFromSteps) and recipe-level ingredient quantities from the step quantities (see
    // withIngredientTotalsFromSteps), rather than whatever was last typed into the now-disabled inputs.
    const effectiveForm = form.steps.length > 0 ? withIngredientTotalsFromSteps({ ...form, ...computeTimesFromSteps(form.steps) }) : form
    const formError = findFormError(effectiveForm)
    if (!form.title.trim()) {
      setTitleTouched(true)
      document.getElementById("r-title")?.focus()
    }
    if (formError) {
      setSaveError(formError)
      return
    }
    const payload = buildRecipeRequest(effectiveForm, status)
    if (hasDuplicateMedia(payload)) {
      setSaveError("Một ảnh đang được dùng ở nhiều chỗ (ảnh bìa / ảnh bước). Mỗi ảnh chỉ được dùng một lần — hãy tải lại ảnh khác.")
      return
    }
    setIsSaving(true)
    try {
      const saved = isEdit && id ? await recipeApiService.update(id, payload) : await recipeApiService.create(payload)
      editor.markSaved()
      navigate(ROUTES.BAKERSTAFF.recipeDetail(saved.id))
    } catch (err) {
      // BE validation errors come back as a 400 with a `code` (+ ids/quantities in `data`) and an English
      // `message` meant for logs — map the code to Vietnamese, naming the row from the form where possible.
      const itemName = (itemId: string) =>
        form.ingredients.find((row) => row.ingredientId === itemId)?.name || form.tools.find((row) => row.toolId === itemId)?.name
      setSaveError(getRecipeErrorMessage(err, "Không thể lưu công thức. Vui lòng thử lại.", { itemName }))
    } finally {
      setIsSaving(false)
    }
  }

  function handleBack() {
    if (isDirty) setIsLeaveConfirmOpen(true)
    else navigate(ROUTES.BAKERSTAFF.recipes)
  }

  const titleInvalid = titleTouched && !form.title.trim()

  return (
    <div className="flex flex-col gap-6 pb-20">
      <div className="sticky -top-4 z-30 -mx-4 -mt-4 flex flex-wrap items-center gap-3 border-b bg-background/95 px-4 py-3 backdrop-blur sm:-top-6 sm:-mx-6 sm:-mt-6 sm:px-6">
        <Button variant="ghost" size="icon-sm" onClick={handleBack} title="Quay lại" aria-label="Quay lại">
          <ArrowLeft className="size-4" />
        </Button>
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex items-center gap-2">
            <h1 className="text-lg font-semibold">{isEdit ? "Sửa công thức" : "Tạo công thức mới"}</h1>
            {form.originalStatus && (
              <Badge variant="outline" className="shrink-0">
                {{ DRAFT: "Nháp", PUBLISHED: "Đã đăng", HIDDEN: "Ẩn", PERSONAL: "Cá nhân" }[form.originalStatus]}
              </Badge>
            )}
          </div>
          <div className="truncate text-xs text-muted-foreground">
            {isLoading ? (
              <Skeleton className="mt-1 h-3 w-40" />
            ) : uploads.isUploading ? (
              <span className="inline-flex items-center gap-1"><Loader2 className="size-3 animate-spin" /> Đang tải ảnh...</span>
            ) : isDirty ? (
              <span className="inline-flex items-center gap-1"><span className="size-1.5 rounded-full bg-warning" /> Có thay đổi chưa lưu</span>
            ) : (
              form.title.trim() || "Chưa đặt tên"
            )}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" disabled={isSaving || uploads.isUploading || isLoading || !!loadError} onClick={() => handleSave("draft")}>
            Lưu nháp
          </Button>
          <Button disabled={isSaving || uploads.isUploading || isLoading || !!loadError} onClick={() => handleSave("published")}>
            {isSaving && <Loader2 className="size-4 animate-spin" />}
            {form.originalStatus === ApiRecipeStatus.Published ? "Lưu & đăng" : "Đăng công thức"}
          </Button>
        </div>
      </div>

      {saveError && (
        <Banner tone="danger" onDismiss={() => setSaveError(null)}>
          {saveError}
        </Banner>
      )}

      {loadError ? (
        <div className="flex flex-col items-center gap-2 py-16 text-center">
          <p className="font-semibold">
            {loadError.status === 404 ? "Không tìm thấy công thức" : loadError.status === 403 ? "Bạn không có quyền sửa công thức này" : "Không thể tải công thức"}
          </p>
          <p className="text-sm text-muted-foreground">
            {loadError.status === 404 ? "Công thức không tồn tại, đã bị xóa, hoặc là công thức cá nhân của người khác." : loadError.message}
          </p>
          <Button variant="outline" className="mt-2" onClick={() => navigate(ROUTES.BAKERSTAFF.recipes)}>
            <ArrowLeft className="size-4" /> Công thức của tôi
          </Button>
        </div>
      ) : isLoading ? (
        <RecipeEditorSkeleton />
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
          <div className="flex min-w-0 flex-col gap-6">
            <Card>
              <CardContent className="flex flex-col gap-4 pt-6">
                <div className="grid gap-2">
                  <Label htmlFor="r-title" className="text-sm">
                    Tên công thức <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="r-title"
                    autoFocus={!isEdit}
                    value={form.title}
                    maxLength={TITLE_MAX_LENGTH}
                    onChange={(e) => {
                      patch({ title: e.target.value })
                      if (e.target.value.trim()) setTitleTouched(false)
                    }}
                    onBlur={() => setTitleTouched(true)}
                    placeholder="VD: Bánh bông lan trứng muối"
                    aria-invalid={titleInvalid}
                    className="h-12 text-lg font-semibold md:text-xl"
                  />
                  <div className="flex items-center justify-between text-xs">
                    {titleInvalid ? (
                      <span className="text-destructive">Vui lòng nhập tên công thức.</span>
                    ) : (
                      <span className="text-muted-foreground">Tên ngắn gọn, dễ tìm — sẽ hiển thị trên thẻ công thức.</span>
                    )}
                    <span className="text-muted-foreground tabular-nums">{form.title.length}/{TITLE_MAX_LENGTH}</span>
                  </div>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="r-desc">Mô tả</Label>
                  <Textarea
                    id="r-desc"
                    rows={4}
                    placeholder="Giới thiệu ngắn về món: hương vị, nguồn gốc, mẹo nhỏ..."
                    value={form.description}
                    onChange={(e) => patch({ description: e.target.value })}
                  />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <SectionTitle title="Nguyên liệu" count={form.ingredients.length} description="Toàn bộ nguyên liệu của công thức. Các bước bên dưới chọn lại từ danh sách này." />
              </CardHeader>
              <CardContent>
                <IngredientRowsEditor
                  rows={form.ingredients}
                  units={units}
                  steps={form.steps}
                  onAdd={editor.addIngredient}
                  onUpdate={editor.updateIngredient}
                  onRemove={editor.removeIngredient}
                  onReorder={(ingredients) => patch({ ingredients })}
                />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <SectionTitle title="Dụng cụ" count={form.tools.length} description="Dụng cụ cần chuẩn bị cho cả công thức." />
              </CardHeader>
              <CardContent>
                <ToolRowsEditor
                  rows={form.tools}
                  steps={form.steps}
                  onAdd={editor.addTool}
                  onUpdate={editor.updateTool}
                  onRemove={editor.removeTool}
                  onReorder={(tools) => patch({ tools })}
                />
              </CardContent>
            </Card>

            <RecipeStepsCard
              steps={form.steps}
              ingredients={form.ingredients}
              tools={form.tools}
              uploadProgress={uploads.progress}
              onAdd={editor.addStep}
              onUpdate={editor.updateStep}
              onMove={editor.moveStep}
              onRemove={editor.removeStep}
              onReorder={editor.reorderSteps}
              onUploadImage={uploads.uploadStepImage}
            />
          </div>

          <aside className="flex flex-col gap-6 lg:sticky lg:top-20">
            <RecipeCoverCard
              imageUrl={form.coverImage}
              hasImage={!!form.coverImageId}
              uploadPercent={uploads.progress.cover ?? null}
              onUpload={uploads.uploadCover}
              onRemove={() => patch({ coverImage: "", coverImageId: null })}
            />
            <RecipeVideoCard
              videoUrl={form.videoUrl}
              hasVideo={!!form.videoId}
              uploadPercent={uploads.progress.video ?? null}
              onUpload={uploads.uploadVideo}
              onRemove={() => patch({ videoId: null, videoUrl: "" })}
            />
            <RecipeClassificationCard
              categories={categories}
              categoryId={form.categoryId}
              difficulty={form.difficulty}
              onPatch={patch}
              onCategoryCreated={(category) => setCategories((current) => [...current, category])}
            />
            <RecipeTimeCard form={form} onPatch={patch} />
          </aside>
        </div>
      )}

      <ConfirmationDialog
        open={isLeaveConfirmOpen}
        title="Rời trang?"
        description="Bạn có thay đổi chưa lưu. Rời trang sẽ bỏ các thay đổi này."
        confirmLabel="Rời trang"
        cancelLabel="Ở lại"
        destructive
        onOpenChange={setIsLeaveConfirmOpen}
        onConfirm={() => {
          setIsLeaveConfirmOpen(false)
          navigate(ROUTES.BAKERSTAFF.recipes)
        }}
      />
    </div>
  )
}
