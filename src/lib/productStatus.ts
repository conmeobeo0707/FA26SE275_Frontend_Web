import { ApiProductStatus } from "@/types"
import type { StatusTone } from "@/lib/statusStyles"

export const PRODUCT_STATUS_LABEL = {
  [ApiProductStatus.Active]: "Có thể bán",
  [ApiProductStatus.Inactive]: "Hết hàng",
  [ApiProductStatus.Discontinue]: "Ngưng bán",
} satisfies Record<ApiProductStatus, string>

export const PRODUCT_STATUS_TONE = {
  [ApiProductStatus.Active]: "success",
  [ApiProductStatus.Inactive]: "warning",
  [ApiProductStatus.Discontinue]: "neutral",
} satisfies Record<ApiProductStatus, StatusTone>

export const PRODUCT_STATUSES = Object.values(ApiProductStatus)
