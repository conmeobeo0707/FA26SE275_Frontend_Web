import { toast } from "sonner"

/** Copies `value` and toasts "Đã sao chép {label}" (or the failure). */
export async function copyToClipboard(value: string, label: string) {
  try {
    await navigator.clipboard.writeText(value)
    toast.success(`Đã sao chép ${label}`)
  } catch {
    toast.error(`Không thể sao chép ${label}`)
  }
}
