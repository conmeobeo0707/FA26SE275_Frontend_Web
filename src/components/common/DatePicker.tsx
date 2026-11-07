import { CalendarIcon } from "lucide-react"
import { format, isValid, parse } from "date-fns"
import { vi } from "date-fns/locale"

import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"

const VALUE_FORMAT = "yyyy-MM-dd"
const DISPLAY_FORMAT = "dd/MM/yyyy"

interface DatePickerProps {
  /** Date as "yyyy-MM-dd" (native <input type="date"> format), or "" for empty. */
  value: string
  onChange: (value: string) => void
  placeholder?: string
  className?: string
  disabled?: boolean
  id?: string
}

/** Popover + Calendar date picker that reads/writes the same "yyyy-MM-dd" string a native date input would, so it drops into existing form state without changing it. */
export function DatePicker({ value, onChange, placeholder = "Chọn ngày", className, disabled, id }: DatePickerProps) {
  const parsed = value ? parse(value, VALUE_FORMAT, new Date()) : undefined
  const selected = parsed && isValid(parsed) ? parsed : undefined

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
            !selected && "text-muted-foreground",
            className,
          )}
        >
          <CalendarIcon className="size-4 shrink-0" />
          <span className="truncate">{selected ? format(selected, DISPLAY_FORMAT) : placeholder}</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="single"
          locale={vi}
          selected={selected}
          defaultMonth={selected}
          onSelect={(date) => onChange(date ? format(date, VALUE_FORMAT) : "")}
        />
      </PopoverContent>
    </Popover>
  )
}
