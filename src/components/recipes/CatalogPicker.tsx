import { useEffect, useRef, useState } from "react"
import { Check, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import { getDuplicateNameErrorMessage } from "@/lib/apiError"

export interface CatalogOption {
  id: string
  name: string
  /** extra info shown next to the name (e.g. an ingredient's unit) */
  hint?: string
}

interface CatalogPickerProps {
  /** current free-text query / selected name shown in the input */
  value: string
  placeholder: string
  /** debounced catalog search */
  onSearch: (query: string) => Promise<CatalogOption[]>
  onSelect: (option: CatalogOption) => void
  onCreate: (name: string) => Promise<CatalogOption>
  createLabel: (name: string) => string
}

/**
 * Search-and-pick-or-create field over a flat catalog (ingredient/tool), since both `/api/v1/ingredients`
 * and `/api/v1/tools` now only expose catalog entries — recipes reference them by id, not free text.
 *
 * A plain absolutely-positioned dropdown (not a Radix Popover) — many of these are mounted at once
 * (one per ingredient/tool row), and a Popover's `asChild` ref/event merging onto a controlled,
 * always-present `Input` proved unreliable here; a self-contained dropdown with a manual
 * click-outside listener is simpler and doesn't depend on that merge working.
 */
export function CatalogPicker({ value, placeholder, onSearch, onSelect, onCreate, createLabel }: CatalogPickerProps) {
  const [query, setQuery] = useState(value)
  const [open, setOpen] = useState(false)
  const [options, setOptions] = useState<CatalogOption[]>([])
  const [isSearching, setIsSearching] = useState(false)
  const [isCreating, setIsCreating] = useState(false)
  const [createError, setCreateError] = useState<string | null>(null)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => setQuery(value), [value])

  useEffect(() => {
    if (!open) return
    function handleOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener("mousedown", handleOutside)
    return () => document.removeEventListener("mousedown", handleOutside)
  }, [open])

  function handleChange(next: string) {
    setQuery(next)
    setOpen(true)
    setCreateError(null)
    if (debounceRef.current) clearTimeout(debounceRef.current)
    if (!next.trim()) {
      setOptions([])
      return
    }
    debounceRef.current = setTimeout(async () => {
      setIsSearching(true)
      try {
        setOptions(await onSearch(next.trim()))
      } finally {
        setIsSearching(false)
      }
    }, 300)
  }

  function handleSelect(option: CatalogOption) {
    setQuery(option.name)
    setOpen(false)
    onSelect(option)
  }

  async function handleCreate() {
    const name = query.trim()
    if (!name) return
    setIsCreating(true)
    setCreateError(null)
    try {
      const created = await onCreate(name)
      handleSelect(created)
    } catch (err) {
      setCreateError(getDuplicateNameErrorMessage(err) ?? "Không thể tạo mới (có thể đã tồn tại).")
    } finally {
      setIsCreating(false)
    }
  }

  const exactMatch = options.some((option) => option.name.toLowerCase() === query.trim().toLowerCase())

  return (
    <div ref={containerRef} className="relative">
      <Input
        aria-label={placeholder}
        placeholder={placeholder}
        value={query}
        onChange={(e) => handleChange(e.target.value)}
      />
      {createError && <p className="mt-1 text-xs text-destructive">{createError}</p>}
      {open && query.trim() && (
        <div
          className={cn(
            "absolute top-full left-0 z-50 mt-1 w-64 max-w-[80vw] rounded-md border bg-popover p-1 text-popover-foreground shadow-md",
          )}
        >
          {isSearching && (
            <div className="flex items-center gap-2 p-2 text-sm text-muted-foreground">
              <Loader2 className="size-3 animate-spin" /> Đang tìm...
            </div>
          )}
          {!isSearching && options.length === 0 && (
            <p className="p-2 text-sm text-muted-foreground">Không tìm thấy.</p>
          )}
          {!isSearching &&
            options.map((option) => (
              <button
                key={option.id}
                type="button"
                className="flex w-full items-center justify-between rounded-sm px-2 py-1.5 text-left text-sm hover:bg-accent"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => handleSelect(option)}
              >
                <span>{option.name}</span>
                <span className="flex items-center gap-1 text-xs text-muted-foreground">
                  {option.hint}
                  {option.name.toLowerCase() === query.trim().toLowerCase() && <Check className="size-3" />}
                </span>
              </button>
            ))}
          {query.trim() && !exactMatch && (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="w-full justify-start"
              disabled={isCreating}
              onMouseDown={(e) => e.preventDefault()}
              onClick={handleCreate}
            >
              {isCreating ? <Loader2 className="size-3 animate-spin" /> : null}
              {createLabel(query.trim())}
            </Button>
          )}
        </div>
      )}
    </div>
  )
}
