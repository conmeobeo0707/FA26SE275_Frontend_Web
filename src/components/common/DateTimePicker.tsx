import { useEffect, useRef } from "react"
import { CalendarIcon } from "lucide-react"
import { format, isValid, parse } from "date-fns"
import { vi } from "date-fns/locale"
import { TZDate } from "react-day-picker"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"

const VALUE_FORMAT = "yyyy-MM-dd'T'HH:mm"
const HOURS = Array.from({ length: 12 }, (_, i) => i + 1) // 1..12
const MINUTES = Array.from({ length: 60 }, (_, i) => i)
const PERIODS = ["SA", "CH"] as const
type Period = (typeof PERIODS)[number]

function parseValue(value: string, referenceDate: Date): Date | undefined {
  if (!value) return undefined
  const parsed = parse(value, VALUE_FORMAT, referenceDate)
  return isValid(parsed) ? parsed : undefined
}

function toHour12(hour24: number): number {
  const h = hour24 % 12
  return h === 0 ? 12 : h
}

function to24Hour(hour12: number, period: Period): number {
  const h = hour12 % 12
  return period === "CH" ? h + 12 : h
}

const pad2 = (n: number) => String(n).padStart(2, "0")

function TimeColumn<T extends string | number>({
  values,
  selected,
  label,
  onSelect,
}: {
  values: T[]
  selected: T
  label: (v: T) => string
  onSelect: (v: T) => void
}) {
  const selectedRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    selectedRef.current?.scrollIntoView({ block: "center" })
  }, [])

  return (
    <div className="flex h-56 w-14 flex-col gap-1 overflow-y-auto py-1">
      {values.map((v) => {
        const isSelected = v === selected
        return (
          <button
            key={String(v)}
            ref={isSelected ? selectedRef : undefined}
            type="button"
            onClick={() => onSelect(v)}
            className={cn(
              "flex h-9 shrink-0 items-center justify-center rounded-lg text-sm transition-colors",
              isSelected ? "bg-primary font-medium text-primary-foreground" : "text-foreground hover:bg-accent/15",
            )}
          >
            {label(v)}
          </button>
        )
      })}
    </div>
  )
}

interface DateTimePickerProps {
  /** "yyyy-MM-ddTHH:mm" (the same shape a native `<input type="datetime-local">` produces), or "" for empty. */
  value: string
  onChange: (value: string) => void
  placeholder?: string
  className?: string
  disabled?: boolean
  id?: string
  /** Earliest selectable day (inclusive) — time-of-day within that day isn't restricted here, callers still validate the combined value. */
  minDate?: Date
  /** Latest selectable day (inclusive) — same time-of-day caveat as `minDate`. */
  maxDate?: Date
  timeZone?: string
}

/**
 * Popover datetime picker: a `Calendar` for picking the single day (plain single-select, not a
 * range like `WeekPicker`) plus three independent scrollable columns (hour / minute / SA·CH) for
 * the time. Each piece of state — day, hour, minute, period — updates on its own and the four are
 * merged into one `Date` on every change, mirroring a native datetime-local widget without its
 * unthemed browser chrome.
 */
export function DateTimePicker({ value, onChange, placeholder = "Chọn ngày giờ", className, disabled, id, minDate, maxDate, timeZone }: DateTimePickerProps) {
  const now = timeZone ? new TZDate(Date.now(), timeZone) : new Date()
  const selected = parseValue(value, now)
  const base = selected ?? now
  const hour12 = toHour12(base.getHours())
  const minute = base.getMinutes()
  const period: Period = base.getHours() >= 12 ? "CH" : "SA"
  const disabledMatchers = [
    ...(minDate ? [{ before: minDate }] : []),
    ...(maxDate ? [{ after: maxDate }] : []),
  ]

  function commit(patch: { date?: Date; hour12?: number; minute?: number; period?: Period }) {
    const chosenDate = patch.date ?? base
    const next = timeZone ? new TZDate(chosenDate, timeZone) : new Date(chosenDate)
    next.setHours(to24Hour(patch.hour12 ?? hour12, patch.period ?? period), patch.minute ?? minute, 0, 0)
    onChange(format(next, VALUE_FORMAT))
  }

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          disabled={disabled}
          className={cn("w-full justify-start gap-2 font-normal", !selected && "text-muted-foreground", className)}
        >
          <CalendarIcon className="size-4 shrink-0" />
          <span className="truncate">
            {selected ? `${format(selected, "dd/MM/yyyy")} ${pad2(hour12)}:${pad2(minute)} ${period}` : placeholder}
          </span>
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-2" align="start">
        <div className="flex gap-2">
          <Calendar
            mode="single"
            locale={vi}
            selected={selected}
            defaultMonth={selected ?? (timeZone ? now : undefined)}
            timeZone={timeZone}
            disabled={disabledMatchers.length > 0 ? disabledMatchers : undefined}
            onSelect={(day) => day && commit({ date: day })}
          />
          <div className="flex gap-1 border-l pl-2">
            <TimeColumn values={HOURS} selected={hour12} label={pad2} onSelect={(h) => commit({ hour12: h })} />
            <TimeColumn values={MINUTES} selected={minute} label={pad2} onSelect={(m) => commit({ minute: m })} />
            <TimeColumn values={[...PERIODS]} selected={period} label={(p) => p} onSelect={(p) => commit({ period: p })} />
          </div>
        </div>
        <div className="flex items-center justify-between border-t pt-2">
          <button type="button" className="text-sm text-primary hover:underline" onClick={() => onChange("")}>
            Xoá
          </button>
          <button type="button" className="text-sm text-primary hover:underline" onClick={() => commit({ date: timeZone ? new TZDate(Date.now(), timeZone) : new Date() })}>
            Hôm nay
          </button>
        </div>
      </PopoverContent>
    </Popover>
  )
}
