import { CalendarIcon } from "lucide-react"
import { addDays } from "date-fns"
import { vi } from "date-fns/locale"

import { parseIsoWeekValue, toIsoWeekValue } from "@/lib/isoWeek"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"

interface WeekPickerProps {
  /** ISO week string ("2026-W41"), or "" for empty. */
  value: string
  onChange: (value: string) => void
  placeholder?: string
  className?: string
  disabled?: boolean
  id?: string
}

function weekDaysOf(weekStart: Date): Date[] {
  return Array.from({ length: 7 }, (_, i) => addDays(weekStart, i))
}

/**
 * Popover + Calendar week picker, styled like the app's own `DatePicker` instead of the native
 * `<input type="week">` picker. Highlighting all 7 days of the week uses a plain custom modifier
 * recomputed from `value` on every render — `react-day-picker`'s own `mode="range"` selection is
 * deliberately not used: without an `onSelect` handler it falls back to its built-in two-click
 * range-building logic and ignores further `selected` prop updates, so a single click only ever
 * highlights the clicked day, not the whole week.
 */
export function WeekPicker({ value, onChange, placeholder = "Chọn tuần", className, disabled, id }: WeekPickerProps) {
  const weekStart = parseIsoWeekValue(value)
  const match = /^(\d{4})-W(\d{2})$/.exec(value)

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          disabled={disabled}
          className={cn(
            "w-full justify-start gap-2 font-normal",
            !match && "text-muted-foreground",
            className,
          )}
        >
          <CalendarIcon className="size-4 shrink-0" />
          <span className="truncate">{match ? `Tuần ${Number(match[2])}, ${match[1]}` : placeholder}</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-2" align="start">
        <Calendar
          mode="single"
          locale={vi}
          showWeekNumber
          defaultMonth={weekStart}
          modifiers={{ weekSelected: weekStart ? weekDaysOf(weekStart) : [] }}
          modifiersClassNames={{
            weekSelected: "[&_button]:bg-primary [&_button]:text-primary-foreground [&_button:hover]:bg-primary",
          }}
          onDayClick={(day) => onChange(toIsoWeekValue(day))}
        />
      </PopoverContent>
    </Popover>
  )
}
