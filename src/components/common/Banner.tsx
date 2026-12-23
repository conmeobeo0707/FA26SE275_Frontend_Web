import type { ReactNode } from "react"
import { AlertCircle, AlertTriangle, Info, X } from "lucide-react"

import { Button } from "@/components/ui/button"
import { STATUS_TONE_CLASS } from "@/lib/statusStyles"
import { cn } from "@/lib/utils"

const ICON = { info: Info, warning: AlertTriangle, danger: AlertCircle } as const

interface BannerProps {
  /** `danger` is for a failed action or load: it is announced to screen readers. */
  tone: keyof typeof ICON
  children: ReactNode
  /** Shows a close (×) button that calls this. */
  onDismiss?: () => void
  /** A small button at the end, e.g. "Thử lại". */
  action?: ReactNode
  className?: string
}

/** Info / warning / error note on a page or inside a detail sheet. Use it instead of a hand-made coloured box. */
export function Banner({ tone, children, onDismiss, action, className }: BannerProps) {
  const Icon = ICON[tone]
  return (
    <div
      role={tone === "danger" ? "alert" : undefined}
      className={cn("flex items-start gap-2 rounded-lg p-3 text-sm", STATUS_TONE_CLASS[tone], className)}
    >
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <div className="min-w-0 flex-1">{children}</div>
      {action && <div className="-my-1 shrink-0">{action}</div>}
      {onDismiss && (
        <Button
          variant="ghost"
          size="icon-xs"
          className="-my-0.5 shrink-0 text-current hover:bg-current/10 hover:text-current"
          onClick={onDismiss}
          aria-label="Đóng"
        >
          <X />
        </Button>
      )}
    </div>
  )
}
