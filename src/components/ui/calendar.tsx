import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react"
import { DayPicker, type ChevronProps, type DayPickerProps, type DropdownProps } from "react-day-picker"

import { cn } from "@/lib/utils"
import { buttonVariants } from "@/components/ui/button"

export type CalendarProps = DayPickerProps

function Calendar({
  className,
  classNames,
  showOutsideDays = true,
  captionLayout = "dropdown",
  fixedWeeks = true,
  startMonth = new Date(new Date().getFullYear() - 100, 0, 1),
  endMonth = new Date(new Date().getFullYear() + 20, 11, 31),
  components: userComponents,
  formatters: userFormatters,
  ...props
}: CalendarProps) {
  const defaultFormatters = {
    // Numeric month label ("Tháng 01") instead of the spelled-out name
    // ("Tháng Một") — keeps every option the same width so the dropdown
    // never truncates or resizes when switching months.
    formatMonthDropdown: (month: Date) => `Tháng ${String(month.getMonth() + 1).padStart(2, "0")}`,
  }

  const mergedFormatters = {
    ...defaultFormatters,
    ...userFormatters,
  }
  const defaultClassNames = {
    months: "relative flex flex-col sm:flex-row gap-4",
    month: "w-full",
    month_caption: "relative mx-10 mb-1 flex h-9 items-center justify-center z-20",
    caption_label: "flex items-center gap-1 px-2 text-sm font-medium",
    chevron: "shrink-0 text-muted-foreground/80",
    dropdowns: "flex items-center gap-1.5",
    nav: "absolute top-0 flex w-full justify-between z-10",
    button_previous: cn(
      buttonVariants({ variant: "ghost", size: "icon-sm" }),
      "text-muted-foreground/80 hover:text-foreground",
    ),
    button_next: cn(
      buttonVariants({ variant: "ghost", size: "icon-sm" }),
      "text-muted-foreground/80 hover:text-foreground",
    ),
    weekday: "size-9 p-0 text-xs font-medium text-muted-foreground/80",
    day_button:
      "relative flex size-9 items-center justify-center whitespace-nowrap rounded-lg p-0 text-foreground outline-offset-2 group-[[data-selected]:not(.range-middle)]:[transition-property:color,background-color,border-radius,box-shadow] group-[[data-selected]:not(.range-middle)]:duration-150 focus:outline-none group-data-[disabled]:pointer-events-none focus-visible:z-10 hover:bg-accent/15 group-data-[selected]:bg-primary hover:text-foreground group-data-[selected]:text-primary-foreground group-data-[disabled]:text-foreground/30 group-data-[disabled]:line-through group-data-[outside]:text-foreground/30 group-data-[outside]:group-data-[selected]:text-primary-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring/70 group-[.range-start:not(.range-end)]:rounded-e-none group-[.range-end:not(.range-start)]:rounded-s-none group-[.range-middle]:rounded-none group-data-[selected]:group-[.range-middle]:bg-accent/15 group-data-[selected]:group-[.range-middle]:text-foreground",
    day: "group size-9 px-0 text-sm",
    range_start: "range-start",
    range_end: "range-end",
    range_middle: "range-middle",
    today:
      "*:after:pointer-events-none *:after:absolute *:after:bottom-1 *:after:start-1/2 *:after:z-10 *:after:size-[3px] *:after:-translate-x-1/2 *:after:rounded-full *:after:bg-primary [&[data-selected]:not(.range-middle)>*]:after:bg-background [&[data-disabled]>*]:after:bg-foreground/30 *:after:transition-colors",
    outside: "text-muted-foreground data-selected:bg-accent/15 data-selected:text-muted-foreground",
    hidden: "invisible",
    week_number: "size-9 p-0 text-xs font-medium text-muted-foreground/80",
  }

  const mergedClassNames: typeof defaultClassNames = Object.keys(defaultClassNames).reduce(
    (acc, key) => ({
      ...acc,
      [key]: classNames?.[key as keyof typeof classNames]
        ? cn(
            defaultClassNames[key as keyof typeof defaultClassNames],
            classNames[key as keyof typeof classNames],
          )
        : defaultClassNames[key as keyof typeof defaultClassNames],
    }),
    {} as typeof defaultClassNames,
  )

  const defaultComponents = {
    Chevron: (props: ChevronProps) => {
      if (props.orientation === "left") {
        return <ChevronLeft size={16} strokeWidth={2} {...props} aria-hidden="true" />
      }
      if (props.orientation === "down") {
        return <ChevronDown size={14} strokeWidth={2} {...props} aria-hidden="true" />
      }
      return <ChevronRight size={16} strokeWidth={2} {...props} aria-hidden="true" />
    },
    // Fixed width per dropdown (month vs. year) so the caption never reflows
    // horizontally as the selected month/year changes.
    Dropdown: ({ options, className, value, ...selectProps }: DropdownProps) => {
      const isYear = (options?.length ?? 0) > 12
      const selectedLabel = options?.find((option) => option.value === value)?.label
      return (
        <span
          data-disabled={selectProps.disabled}
          className={cn(
            "relative inline-flex h-7 shrink-0 items-center justify-center rounded-md border border-input text-sm font-medium shadow-xs has-focus:border-ring has-focus:ring-[3px] has-focus:ring-ring/50",
            isYear ? "w-20" : "w-24",
          )}
        >
          <select
            className={cn("absolute inset-0 cursor-pointer opacity-0", className)}
            value={value}
            {...selectProps}
          >
            {options?.map(({ value: optionValue, label, disabled }) => (
              <option key={optionValue} value={optionValue} disabled={disabled}>
                {label}
              </option>
            ))}
          </select>
          <span className="pointer-events-none flex items-center justify-center gap-1 whitespace-nowrap px-1" aria-hidden="true">
            <span className="whitespace-nowrap">{selectedLabel}</span>
            <ChevronDown size={14} strokeWidth={2} className="shrink-0 text-muted-foreground/80" />
          </span>
        </span>
      )
    },
  }

  const mergedComponents = {
    ...defaultComponents,
    ...userComponents,
  }

  return (
    <DayPicker
      showOutsideDays={showOutsideDays}
      captionLayout={captionLayout}
      fixedWeeks={fixedWeeks}
      startMonth={startMonth}
      endMonth={endMonth}
      className={cn("w-fit", className)}
      classNames={mergedClassNames}
      components={mergedComponents}
      formatters={mergedFormatters}
      {...props}
    />
  )
}
Calendar.displayName = "Calendar"

export { Calendar }
