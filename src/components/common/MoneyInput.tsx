import { useState, type ComponentProps } from "react"

import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

/** "1234567.5" → "1.234.567,5" (vi-VN grouping), shown when the field is not being edited. */
function toDisplay(raw: string): string {
  if (raw === "") return ""
  const [intPart, decPart] = raw.split(".")
  const grouped = (intPart || "0").replace(/\B(?=(\d{3})+(?!\d))/g, ".")
  return decPart === undefined ? grouped : `${grouped},${decPart}`
}

/** "1234567.5" → "1234567,5": what the field shows while it is being edited (no grouping dots). */
const toPlain = (raw: string) => raw.replace(".", ",")

/** Typed text → only digits and one decimal comma, at most 2 decimals. Dots are dropped (read as grouping). */
function sanitize(text: string): string {
  const [intPart, ...rest] = text.replace(/[^\d,]/g, "").split(",")
  const intDigits = intPart.replace(/^0+(?=\d)/, "")
  return rest.length === 0 ? intDigits : `${intDigits || "0"},${rest.join("").slice(0, 2)}`
}

/** Sanitized text ("1234567,5") → raw value ("1234567.5"). */
const toRaw = (clean: string) => clean.replace(",", ".")

interface MoneyInputProps extends Omit<ComponentProps<"input">, "value" | "onChange" | "type"> {
  /** Raw amount as a plain number string ("1234567.5"), or "" when empty. */
  value: string
  onChange: (raw: string) => void
  /** Red border, for a value that breaks a rule shown next to the field. */
  invalid?: boolean
}

/**
 * Amount field in đồng. Shows "1.234.567" when idle, but plain digits while focused: Vietnamese
 * input methods (Unikey, EVKey) replay keystrokes with backspaces, so text that reformats itself
 * mid-typing makes digits jump around. Nothing is parsed while an IME composition is open either.
 */
export function MoneyInput({ value, onChange, invalid, className, onFocus, onBlur, ...props }: MoneyInputProps) {
  /** What the field shows while focused; `null` when it isn't, so the formatted value is shown. */
  const [draft, setDraft] = useState<string | null>(null)
  const [composing, setComposing] = useState(false)

  function commit(text: string) {
    const clean = sanitize(text)
    setDraft(clean)
    onChange(toRaw(clean))
  }

  // While focused, keep showing the user's own text unless the value was changed from outside.
  const shown =
    draft === null ? toDisplay(value) : composing || toRaw(sanitize(draft)) === value ? draft : toPlain(value)

  return (
    <div className="relative">
      <Input
        {...props}
        type="text"
        inputMode="decimal"
        autoComplete="off"
        aria-invalid={invalid || undefined}
        className={cn("pr-8 text-right tabular-nums", className)}
        value={shown}
        onFocus={(event) => {
          setDraft(toPlain(value))
          onFocus?.(event)
        }}
        onBlur={(event) => {
          setDraft(null)
          setComposing(false)
          onBlur?.(event)
        }}
        onCompositionStart={() => setComposing(true)}
        onCompositionEnd={(event) => {
          setComposing(false)
          commit(event.currentTarget.value)
        }}
        onChange={(event) => {
          if (composing) setDraft(event.target.value)
          else commit(event.target.value)
        }}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-sm text-muted-foreground"
      >
        ₫
      </span>
    </div>
  )
}
