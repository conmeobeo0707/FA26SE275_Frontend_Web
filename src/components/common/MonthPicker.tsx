import { useEffect, useRef, useState, type KeyboardEvent } from "react"
import { CalendarIcon, ChevronLeft, ChevronRight } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"

const MONTH_LABELS = Array.from({ length: 12 }, (_, i) => `Th${i + 1}`)
const GRID_COLS = 4

interface ParsedMonth {
  year: number
  month: number
}

/** Parses the same `"yyyy-MM"` shape a native `<input type="month">` produces. */
function parseMonthValue(value: string): ParsedMonth | undefined {
  const match = /^(\d{4})-(\d{2})$/.exec(value)
  if (!match) return undefined
  return { year: Number(match[1]), month: Number(match[2]) }
}

function toMonthValue(year: number, month: number): string {
  return `${year}-${String(month).padStart(2, "0")}`
}

/** Single comparable key so two `{year, month}` pairs can be ordered with plain `<`/`>`. */
function monthKey(year: number, month: number): number {
  return year * 12 + month
}

interface MonthPickerProps {
  /** Month as "yyyy-MM" (native <input type="month"> format), or "" for empty. */
  value: string
  onChange: (value: string) => void
  placeholder?: string
  className?: string
  disabled?: boolean
  id?: string
  /** Earliest selectable year-month (inclusive), as "yyyy-MM". */
  minMonth?: string
  /** Latest selectable year-month (inclusive), as "yyyy-MM". */
  maxMonth?: string
}

/**
 * Popover + 12-month grid picker, styled like the app's `DatePicker`/`WeekPicker` instead of the
 * native `<input type="month">` picker (whose calendar flyout can't be themed and looks out of
 * place next to the rest of the UI).
 *
 * Supports roving-tabindex arrow-key navigation across the grid, Enter/Space to pick the focused
 * month, Escape to close without choosing (Radix `Popover`'s own default), and closes immediately
 * on click/Enter — a plain `<input type="month">` doesn't wait for a separate confirm step either.
 */
export function MonthPicker({
  value,
  onChange,
  placeholder = "Chọn tháng",
  className,
  disabled,
  id,
  minMonth,
  maxMonth,
}: MonthPickerProps) {
  const parsed = parseMonthValue(value)
  const min = minMonth ? parseMonthValue(minMonth) : undefined
  const max = maxMonth ? parseMonthValue(maxMonth) : undefined
  const today = new Date()
  const currentYear = today.getFullYear()
  const currentMonth = today.getMonth() + 1

  const [open, setOpen] = useState(false)
  const [viewYear, setViewYear] = useState(parsed?.year ?? currentYear)
  const [focusedMonth, setFocusedMonth] = useState(parsed?.month ?? currentMonth)
  const monthRefs = useRef<(HTMLButtonElement | null)[]>([])

  function isMonthDisabled(year: number, month: number): boolean {
    const key = monthKey(year, month)
    if (min && key < monthKey(min.year, min.month)) return true
    if (max && key > monthKey(max.year, max.month)) return true
    return false
  }

  // The chevron is disabled once the ENTIRE neighboring year is out of range, not just its first/last month.
  const canGoPrevYear = !min || monthKey(viewYear - 1, 12) >= monthKey(min.year, min.month)
  const canGoNextYear = !max || monthKey(viewYear + 1, 1) <= monthKey(max.year, max.month)

  function selectMonth(month: number) {
    if (isMonthDisabled(viewYear, month)) return
    onChange(toMonthValue(viewYear, month))
    setOpen(false)
  }

  function moveFocus(nextMonth: number) {
    const clamped = Math.min(12, Math.max(1, nextMonth))
    setFocusedMonth(clamped)
    monthRefs.current[clamped - 1]?.focus()
  }

  function handleGridKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    switch (event.key) {
      case "ArrowRight":
        event.preventDefault()
        moveFocus(focusedMonth + 1)
        break
      case "ArrowLeft":
        event.preventDefault()
        moveFocus(focusedMonth - 1)
        break
      case "ArrowDown":
        event.preventDefault()
        moveFocus(focusedMonth + GRID_COLS)
        break
      case "ArrowUp":
        event.preventDefault()
        moveFocus(focusedMonth - GRID_COLS)
        break
      case "Enter":
      case " ":
        event.preventDefault()
        selectMonth(focusedMonth)
        break
    }
  }

  function handleOpenChange(nextOpen: boolean) {
    setOpen(nextOpen)
    if (nextOpen) {
      setViewYear(parsed?.year ?? currentYear)
      setFocusedMonth(parsed?.month ?? currentMonth)
    }
  }

  // Keeps the roving-tabindex cell under actual DOM focus whenever the grid opens or the viewed
  // year changes (via the chevrons) — arrow keys alone move focus directly, without this effect.
  useEffect(() => {
    if (open) monthRefs.current[focusedMonth - 1]?.focus()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, viewYear])

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          disabled={disabled}
          className={cn(
            "w-full justify-start gap-2 font-normal",
            !parsed && "text-muted-foreground",
            className,
          )}
        >
          <CalendarIcon className="size-4 shrink-0" />
          <span className="truncate">
            {parsed ? `Tháng ${String(parsed.month).padStart(2, "0")}/${parsed.year}` : placeholder}
          </span>
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-3" align="start">
        <div className="mb-2 flex items-center justify-between">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            disabled={!canGoPrevYear}
            className="text-muted-foreground/80 hover:text-foreground"
            onClick={() => setViewYear((y) => y - 1)}
          >
            <ChevronLeft className="size-4" aria-hidden="true" />
            <span className="sr-only">Năm trước</span>
          </Button>
          <span className="text-sm font-medium">{viewYear}</span>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            disabled={!canGoNextYear}
            className="text-muted-foreground/80 hover:text-foreground"
            onClick={() => setViewYear((y) => y + 1)}
          >
            <ChevronRight className="size-4" aria-hidden="true" />
            <span className="sr-only">Năm sau</span>
          </Button>
        </div>
        <div className="grid grid-cols-4 gap-1.5" role="grid" onKeyDown={handleGridKeyDown}>
          {MONTH_LABELS.map((label, i) => {
            const month = i + 1
            const selected = parsed?.year === viewYear && parsed?.month === month
            const isCurrentMonth = viewYear === currentYear && month === currentMonth
            const blocked = isMonthDisabled(viewYear, month)
            return (
              <button
                key={label}
                ref={(el) => { monthRefs.current[i] = el }}
                type="button"
                role="gridcell"
                tabIndex={focusedMonth === month ? 0 : -1}
                aria-disabled={blocked}
                aria-selected={selected}
                aria-current={isCurrentMonth ? "date" : undefined}
                onFocus={() => setFocusedMonth(month)}
                onClick={() => selectMonth(month)}
                className={cn(
                  "rounded-lg px-2 py-1.5 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/70",
                  selected
                    ? "bg-primary text-primary-foreground"
                    : "text-foreground hover:bg-accent/15",
                  !selected && isCurrentMonth && "ring-1 ring-inset ring-primary/50",
                  blocked && "pointer-events-none text-foreground/30 line-through",
                )}
              >
                {label}
              </button>
            )
          })}
        </div>
      </PopoverContent>
    </Popover>
  )
}
