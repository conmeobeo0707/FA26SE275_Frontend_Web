import type { ReactNode } from "react"

import { formatDateTime } from "@/lib/format"
import { cn } from "@/lib/utils"

const DOT_CLASS = {
  /** A step that just happened, e.g. "Khách gửi yêu cầu". */
  neutral: "bg-muted-foreground/40",
  primary: "bg-primary",
  /** Under way, not finished. */
  primarySoft: "bg-primary/40",
  warning: "bg-warning",
  success: "bg-success",
  danger: "bg-destructive",
  /** Closed without an outcome, e.g. cancelled by the customer. */
  muted: "bg-muted-foreground",
} as const

export type TimelineTone = keyof typeof DOT_CLASS

export interface TimelineStep {
  key: string
  tone: TimelineTone
  title: ReactNode
  /** Server date; shown on the right of the title. */
  time?: string | null
  /** Extra lines under the title (who did it, a note, a link…). */
  body?: ReactNode
}

/** What happened to a request or an order, oldest first: a dot per step joined by a line. */
export function Timeline({ steps, className }: { steps: TimelineStep[]; className?: string }) {
  return (
    <ol className={cn("flex flex-col", className)}>
      {steps.map((step, i) => (
        <li key={step.key} className="relative flex gap-3 pb-4 last:pb-0">
          {i < steps.length - 1 && <span className="absolute top-3 left-[5px] h-full w-px bg-border" aria-hidden />}
          <span className={cn("relative mt-1.5 size-[11px] shrink-0 rounded-full ring-2 ring-background", DOT_CLASS[step.tone])} aria-hidden />
          <div className="flex min-w-0 flex-1 flex-col gap-1 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-x-3">
              <span className="font-medium">{step.title}</span>
              {step.time && <span className="text-xs text-muted-foreground">{formatDateTime(step.time)}</span>}
            </div>
            {step.body}
          </div>
        </li>
      ))}
    </ol>
  )
}
