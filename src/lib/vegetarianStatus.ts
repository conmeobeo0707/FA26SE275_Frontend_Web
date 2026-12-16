import { VegetarianStatus } from "@/types"
import type { StatusTone } from "@/lib/statusStyles"

/** Display order in pickers and filters: the two answers first, then "not answered yet". */
export const VEGETARIAN_STATUSES = [VegetarianStatus.Vegetarian, VegetarianStatus.NonVegetarian, VegetarianStatus.Unknown] as const

/** `UNKNOWN` means nobody tagged it yet — never word it as "không chay". */
export const VEGETARIAN_STATUS_LABEL = {
  [VegetarianStatus.Vegetarian]: "Chay",
  [VegetarianStatus.NonVegetarian]: "Không chay",
  [VegetarianStatus.Unknown]: "Chưa gắn",
} satisfies Record<VegetarianStatus, string>

export const VEGETARIAN_STATUS_TONE = {
  [VegetarianStatus.Vegetarian]: "success",
  [VegetarianStatus.NonVegetarian]: "neutral",
  [VegetarianStatus.Unknown]: "warning",
} satisfies Record<VegetarianStatus, StatusTone>
