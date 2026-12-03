import { recipeCategoryService } from "@/services/recipeCategoryService"
import { NamedCatalogTab } from "./NamedCatalogTab"

/** `/api/v1/recipe-categories` — the category a recipe is filed under. */
export function RecipeCategoriesTab() {
  return (
    <NamedCatalogTab
      service={recipeCategoryService}
      noun="danh mục"
      importResource="recipe-categories"
      usageHint="Đây là xóa vĩnh viễn. Nếu danh mục đang được gán cho công thức, thao tác có thể thất bại — hãy cân nhắc đổi tên thay vì xóa."
    />
  )
}
