import type { ReactNode } from "react"
import { AlertTriangle, Info } from "lucide-react"

import { STATUS_TONE_CLASS } from "@/lib/statusStyles"
import { cn } from "@/lib/utils"

/** Info / warning note inside a detail sheet. */
export function Banner({ tone, children }: { tone: "info" | "warning"; children: ReactNode }) {
  const Icon = tone === "warning" ? AlertTriangle : Info
  return (
    <div className={cn("flex items-start gap-2 rounded-lg p-3 text-sm", STATUS_TONE_CLASS[tone])}>
      <Icon className="mt-0.5 size-4 shrink-0" />
      <p>{children}</p>
    </div>
  )
}
