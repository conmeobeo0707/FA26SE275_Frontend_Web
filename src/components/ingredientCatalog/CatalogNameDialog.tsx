import { useEffect, useState } from "react"
import { Loader2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { getRecipeErrorMessage } from "@/lib/apiError"

const MAX_ALIASES = 20

interface CatalogNameDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string
  /** Field label, e.g. "Tên đơn vị". */
  label: string
  placeholder?: string
  maxLength: number
  initialName: string
  /** Set to show the comma-separated "other names" field (create only). */
  aliasPlaceholder?: string
  aliasMaxLength?: number
  submitLabel: string
  /** Fallback when the BE error has no mapped message. */
  errorFallback: string
  onSubmit: (name: string, aliases: string[]) => Promise<void>
}

/** Name (+ optional aliases) form shared by the create / rename / approve flows of the catalog tabs. */
export function CatalogNameDialog({
  open,
  onOpenChange,
  title,
  description,
  label,
  placeholder,
  maxLength,
  initialName,
  aliasPlaceholder,
  aliasMaxLength = maxLength,
  submitLabel,
  errorFallback,
  onSubmit,
}: CatalogNameDialogProps) {
  const [name, setName] = useState("")
  const [aliasText, setAliasText] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    if (!open) return
    setName(initialName)
    setAliasText("")
    setError(null)
  }, [open, initialName])

  async function handleSubmit() {
    const trimmed = name.trim()
    if (!trimmed) return setError(`Vui lòng nhập ${label.toLowerCase()}.`)
    const aliases = aliasText
      .split(",")
      .map((alias) => alias.trim())
      .filter(Boolean)
    if (aliases.length > MAX_ALIASES) return setError(`Tối đa ${MAX_ALIASES} tên gọi khác.`)
    if (aliases.some((alias) => alias.length > aliasMaxLength)) return setError(`Mỗi tên gọi khác tối đa ${aliasMaxLength} ký tự.`)
    setIsSubmitting(true)
    setError(null)
    try {
      await onSubmit(trimmed, aliases)
      onOpenChange(false)
    } catch (err) {
      setError(getRecipeErrorMessage(err, errorFallback))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !isSubmitting && onOpenChange(next)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        {error && <p className="text-sm text-destructive">{error}</p>}
        <div className="grid gap-2">
          <Label htmlFor="catalog-name">{label} <span className="text-destructive">*</span></Label>
          <Input
            id="catalog-name"
            autoFocus
            maxLength={maxLength}
            placeholder={placeholder}
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && void handleSubmit()}
          />
        </div>
        {aliasPlaceholder !== undefined && (
          <div className="grid gap-2">
            <Label htmlFor="catalog-aliases">Tên gọi khác (không bắt buộc)</Label>
            <Input id="catalog-aliases" placeholder={aliasPlaceholder} value={aliasText} onChange={(e) => setAliasText(e.target.value)} />
          </div>
        )}
        <DialogFooter>
          <Button variant="outline" disabled={isSubmitting} onClick={() => onOpenChange(false)}>Hủy</Button>
          <Button disabled={isSubmitting} onClick={() => void handleSubmit()}>
            {isSubmitting && <Loader2 className="size-4 animate-spin" />}
            {submitLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
