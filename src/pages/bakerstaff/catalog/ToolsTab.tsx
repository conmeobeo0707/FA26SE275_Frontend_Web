import { toolService } from "@/services/toolService"
import { NamedCatalogTab } from "./NamedCatalogTab"

/** `/api/v1/tools` — tools a recipe (or one of its steps) uses. */
export function ToolsTab() {
  return (
    <NamedCatalogTab
      service={toolService}
      noun="dụng cụ"
      importResource="tools"
      usageHint="Đây là xóa vĩnh viễn. Nếu dụng cụ đang được dùng trong công thức, thao tác có thể thất bại — hãy cân nhắc đổi tên thay vì xóa."
    />
  )
}
