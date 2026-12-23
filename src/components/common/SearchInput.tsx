import type { ComponentProps } from "react"
import { Search, X } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

interface SearchInputProps extends ComponentProps<typeof Input> {
  /** Shows an × while there is text; it should empty the value. */
  onClear?: () => void
  /** Classes for the input itself; `className` sizes the whole box. */
  inputClassName?: string
}

/** The one search box: `Input` with a search icon on the left (and an optional clear button on the right). */
export function SearchInput({ className, inputClassName, onClear, value, ...props }: SearchInputProps) {
  const showClear = !!onClear && value !== undefined && value !== ""
  return (
    <div className={cn("relative", className)}>
      <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
      <Input enterKeyHint="search" value={value} className={cn("pl-9", onClear && "pr-9", inputClassName)} {...props} />
      {showClear && (
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          className="absolute top-1/2 right-2 -translate-y-1/2 text-muted-foreground"
          onClick={onClear}
          aria-label="Xóa tìm kiếm"
        >
          <X />
        </Button>
      )}
    </div>
  )
}
