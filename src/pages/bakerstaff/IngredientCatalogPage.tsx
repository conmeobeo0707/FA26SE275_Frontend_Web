import { PageHeader } from "@/components/common/PageHeader"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { IngredientsTab } from "./catalog/IngredientsTab"
import { RecipeCategoriesTab } from "./catalog/RecipeCategoriesTab"
import { ToolsTab } from "./catalog/ToolsTab"
import { UnitsTab } from "./catalog/UnitsTab"

/** Shared recipe catalogs (BAKER_STAFF). Each tab lives in `./catalog/`. */
export default function IngredientCatalogPage() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Danh mục nguyên liệu"
        description="Nguyên liệu, đơn vị, dụng cụ và danh mục công thức dùng chung cho mọi công thức."
      />

      <Tabs defaultValue="ingredients">
        <TabsList>
          <TabsTrigger value="ingredients">Nguyên liệu</TabsTrigger>
          <TabsTrigger value="units">Đơn vị</TabsTrigger>
          <TabsTrigger value="tools">Dụng cụ</TabsTrigger>
          <TabsTrigger value="recipe-categories">Danh mục công thức</TabsTrigger>
        </TabsList>

        <TabsContent value="ingredients" className="mt-4">
          <IngredientsTab />
        </TabsContent>
        <TabsContent value="units" className="mt-4">
          <UnitsTab />
        </TabsContent>
        <TabsContent value="tools" className="mt-4">
          <ToolsTab />
        </TabsContent>
        <TabsContent value="recipe-categories" className="mt-4">
          <RecipeCategoriesTab />
        </TabsContent>
      </Tabs>
    </div>
  )
}
