import { useState } from "react"
import { Check, Copy } from "lucide-react"

import { Button } from "@/components/ui/button"
import { copyToClipboard } from "@/lib/clipboard"

/** Labelled, truncated id with a copy button, for detail sheets. */
export function CopyableId({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false)

  return (
    <div className="flex items-center justify-between rounded-md border bg-muted/40 px-3 py-2">
      <div className="flex flex-col overflow-hidden">
        <span className="text-xs text-muted-foreground">{label}</span>
        <span className="truncate font-mono text-xs" title={value}>
          {value}
        </span>
      </div>
      <Button
        variant="ghost"
        size="icon"
        className="size-7 shrink-0"
        aria-label={copied ? `Đã sao chép ${label}` : `Sao chép ${label}`}
        title={`Sao chép ${label}`}
        onClick={async () => {
          await copyToClipboard(value, label)
          setCopied(true)
          setTimeout(() => setCopied(false), 1500)
        }}
      >
        {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
      </Button>
    </div>
  )
}
