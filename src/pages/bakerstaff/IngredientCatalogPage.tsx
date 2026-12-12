import { useSearchParams } from "react-router-dom"

import { PageHeader } from "@/components/common/PageHeader"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useUrlState } from "@/hooks/useUrlState"
import { recipeCategoryService } from "@/services/recipeCategoryService"
import { toolService } from "@/services/toolService"
import { IngredientsTab } from "@/components/ingredientCatalog/IngredientsTab"
import { NamedCatalogTab } from "@/components/ingredientCatalog/NamedCatalogTab"
import { UnitsTab } from "@/components/ingredientCatalog/UnitsTab"

const TAB_VALUES = ["ingredients", "units", "tools", "recipe-categories"] as const
type CatalogTab = (typeof TAB_VALUES)[number]

/** Shared recipe catalogs (BAKER_STAFF). Tools and recipe categories are both plain `{ name }` lists. */
export default function IngredientCatalogPage() {
  // Active tab lives in the URL so reload/Back/shared links reopen the same tab.
  const [tab] = useUrlState<CatalogTab>("tab", "ingredients", TAB_VALUES)
  const [, setSearchParams] = useSearchParams()

  /** Replaces the whole query: the tabs share `q`, `status` and `page`, so one tab's filters must not reach the next. */
  function changeTab(next: string) {
    setSearchParams(next === "ingredients" ? {} : { tab: next }, { replace: true, preventScrollReset: true })
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Danh mục nguyên liệu"
        description="Nguyên liệu, đơn vị, dụng cụ và danh mục công thức dùng chung cho mọi công thức."
      />

      <Tabs value={tab} onValueChange={changeTab}>
        <TabsList>
          <TabsTrigger value="ingredients">Nguyên liệu</TabsTrigger>
          <TabsTrigger value="units">Đơn vị</TabsTrigger>
          <TabsTrigger value="tools">Dụng cụ</TabsTrigger>
          <TabsTrigger value="recipe-categories">Danh mục</TabsTrigger>
        </TabsList>

        <TabsContent value="ingredients" className="mt-4">
          <IngredientsTab />
        </TabsContent>
        <TabsContent value="units" className="mt-4">
          <UnitsTab />
        </TabsContent>
        <TabsContent value="tools" className="mt-4">
          <NamedCatalogTab
            service={toolService}
            noun="dụng cụ"
            importResource="tools"
            usageHint="Đây là xóa vĩnh viễn. Nếu dụng cụ đang được dùng trong công thức, thao tác có thể thất bại — hãy cân nhắc đổi tên thay vì xóa."
          />
        </TabsContent>
        <TabsContent value="recipe-categories" className="mt-4">
          <NamedCatalogTab
            service={recipeCategoryService}
            noun="danh mục"
            importResource="recipe-categories"
            usageHint="Đây là xóa vĩnh viễn. Nếu danh mục đang được gán cho công thức, thao tác có thể thất bại — hãy cân nhắc đổi tên thay vì xóa."
          />
        </TabsContent>
      </Tabs>
    </div>
  )
}
