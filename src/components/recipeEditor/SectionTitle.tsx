import { Badge } from "@/components/ui/badge"

/** Card heading with an optional item count and one-line description. */
export function SectionTitle({ title, count, description }: { title: string; count?: number; description?: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <h2 className="flex items-center gap-2 font-semibold">
        {title}
        {count !== undefined && count > 0 && <Badge variant="secondary" className="tabular-nums">{count}</Badge>}
      </h2>
      {description && <p className="text-xs font-normal text-muted-foreground">{description}</p>}
    </div>
  )
}
