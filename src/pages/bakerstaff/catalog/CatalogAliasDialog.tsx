import { useEffect, useState } from "react"
import { Loader2, X } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { getApiErrorStatus, getRecipeErrorMessage } from "@/lib/apiError"

interface AliasItem {
  id: string
  alias: string
  languageCode?: string
}

/** The alias half of `ingredientService` / `unitService` — module-level objects, so stable across renders. */
export interface CatalogAliasService<A extends AliasItem> {
  listAliases(ownerId: string): Promise<A[]>
  addAlias(ownerId: string, payload: { alias: string; languageCode?: string }): Promise<A>
  removeAlias(ownerId: string, aliasId: string): Promise<void>
}

interface CatalogAliasDialogProps<A extends AliasItem> {
  /** The catalog item whose aliases are edited; `null` closes the dialog. */
  owner: { id: string; name: string } | null
  onClose: () => void
  service: CatalogAliasService<A>
  description: string
  maxLength: number
  /** Ingredients carry an optional language code per alias; units don't. */
  showLanguage?: boolean
}

export function CatalogAliasDialog<A extends AliasItem>({ owner, onClose, service, description, maxLength, showLanguage }: CatalogAliasDialogProps<A>) {
  const [aliases, setAliases] = useState<A[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [newAlias, setNewAlias] = useState("")
  const [newLang, setNewLang] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [forbidden, setForbidden] = useState(false)

  useEffect(() => {
    if (!owner) return
    let cancelled = false
    setAliases([])
    setIsLoading(true)
    setError(null)
    setForbidden(false)
    setNewAlias("")
    setNewLang("")
    service
      .listAliases(owner.id)
      .then((list) => {
        if (!cancelled) setAliases(list)
      })
      .catch((err) => {
        if (cancelled) return
        if (getApiErrorStatus(err) === 403) setForbidden(true)
        else setError(getRecipeErrorMessage(err, "Không thể tải danh sách tên gọi khác."))
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [owner, service])

  async function handleAdd() {
    const alias = newAlias.trim()
    if (!alias || !owner) return
    setError(null)
    setIsSubmitting(true)
    try {
      const payload = showLanguage ? { alias, languageCode: newLang.trim() || undefined } : { alias }
      const created = await service.addAlias(owner.id, payload)
      setAliases((current) => [...current, created])
      setNewAlias("")
    } catch (err) {
      if (getApiErrorStatus(err) === 403) setForbidden(true)
      else setError(getRecipeErrorMessage(err, "Không thể thêm tên gọi khác."))
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleRemove(alias: A) {
    if (!owner) return
    setError(null)
    try {
      await service.removeAlias(owner.id, alias.id)
      setAliases((current) => current.filter((a) => a.id !== alias.id))
    } catch (err) {
      setError(getRecipeErrorMessage(err, "Không thể xóa tên gọi khác này."))
    }
  }

  return (
    <Dialog open={!!owner} onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Tên gọi khác — "{owner?.name}"</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        {forbidden ? (
          <p className="rounded-md border border-warning/30 bg-warning/10 px-3 py-2 text-sm text-warning">
            Tài khoản của bạn không có quyền quản lý tên gọi khác.
          </p>
        ) : (
          <>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <div className="flex max-h-64 flex-col gap-2 overflow-y-auto">
              {isLoading ? (
                <p className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" /> Đang tải...</p>
              ) : aliases.length === 0 ? (
                <p className="text-sm text-muted-foreground">Chưa có tên gọi khác.</p>
              ) : (
                aliases.map((alias) => (
                  <div key={alias.id} className="flex items-center justify-between gap-2 rounded-md border px-3 py-1.5 text-sm">
                    <span className="flex items-center gap-2">
                      {alias.alias}
                      {alias.languageCode && <Badge variant="outline" className="uppercase">{alias.languageCode}</Badge>}
                    </span>
                    <Button variant="ghost" size="icon-sm" aria-label={`Xóa ${alias.alias}`} onClick={() => void handleRemove(alias)}>
                      <X className="size-4" />
                    </Button>
                  </div>
                ))
              )}
            </div>
            <div className="grid gap-2">
              <Label htmlFor="catalog-new-alias">Thêm tên gọi khác</Label>
              <div className="flex gap-2">
                <Input
                  id="catalog-new-alias"
                  placeholder="Tên gọi khác..."
                  maxLength={maxLength}
                  value={newAlias}
                  onChange={(e) => setNewAlias(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && void handleAdd()}
                />
                {showLanguage && (
                  <Input aria-label="Ngôn ngữ (vi/en)" className="w-20" placeholder="vi/en" maxLength={10} value={newLang} onChange={(e) => setNewLang(e.target.value)} />
                )}
                <Button disabled={isSubmitting || !newAlias.trim()} onClick={() => void handleAdd()}>Thêm</Button>
              </div>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
