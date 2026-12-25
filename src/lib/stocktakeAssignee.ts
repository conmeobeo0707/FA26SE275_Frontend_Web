import type { StocktakeAssignee } from "@/services/stocktakeService";

/** Contact line under a staff name: email first (it is what tells two people with the same name apart). */
export function assigneeContact(staff: Pick<StocktakeAssignee, "email" | "phoneNumber">) {
  return [staff.email, staff.phoneNumber].filter(Boolean).join(" · ");
}
