import { useId, useState, type ReactNode } from "react"
import { Check, ChevronsUpDown } from "lucide-react"

import { SearchInput } from "@/components/common/SearchInput"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { cn } from "@/lib/utils"
import type { ApiProduct } from "@/types"

interface LotProductFilterProps {
  /** Products that can be picked (already loaded); `""` value means all products. */
  products: ApiProduct[]
  value: string
  onChange: (productId: string) => void
  disabled?: boolean
  className?: string
}

/** Product filter of the lots page: a dropdown with a search box (name or SKU), searched on the client. */
export function LotProductFilter({ products, value, onChange, disabled, className }: LotProductFilterProps) {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState("")
  const panelTitle = useId()
  const selected = products.find((product) => product.productId === value)
  const term = search.trim().toLowerCase()
  const matches = term
    ? products.filter((product) => product.name.toLowerCase().includes(term) || product.sku.toLowerCase().includes(term))
    : products

  function pick(productId: string) {
    onChange(productId)
    setOpen(false)
    setSearch("")
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          disabled={disabled}
          aria-label="Lọc theo sản phẩm"
          className={cn("justify-between font-normal", className)}
        >
          <span className="min-w-0 truncate">
            {selected ? `${selected.name} · ${selected.sku}` : value ? "Sản phẩm đã chọn" : "Tất cả sản phẩm"}
          </span>
          <ChevronsUpDown className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-(--radix-popover-trigger-width) min-w-72 space-y-2 p-2" aria-labelledby={panelTitle}>
        <h3 id={panelTitle} className="sr-only">Chọn sản phẩm</h3>
        <SearchInput
          aria-label="Tìm theo tên hoặc SKU"
          placeholder="Tìm theo tên hoặc SKU…"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <ul className="max-h-64 space-y-1 overflow-y-auto" aria-label="Sản phẩm">
          {!term && (
            <li>
              <OptionButton selected={!value} onClick={() => pick("")}>Tất cả sản phẩm</OptionButton>
            </li>
          )}
          {matches.map((product) => (
            <li key={product.productId}>
              <OptionButton selected={product.productId === value} onClick={() => pick(product.productId)}>
                {product.name}
                <span className="block text-xs text-muted-foreground">{product.sku}</span>
              </OptionButton>
            </li>
          ))}
          {term && matches.length === 0 && (
            <li className="px-2 py-3 text-sm text-muted-foreground">Không tìm thấy sản phẩm.</li>
          )}
        </ul>
      </PopoverContent>
    </Popover>
  )
}

function OptionButton({ selected, onClick, children }: { selected: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <Button
      type="button"
      variant="ghost"
      className="h-auto w-full justify-between whitespace-normal text-left font-normal"
      aria-pressed={selected}
      onClick={onClick}
    >
      <span className="min-w-0 break-words">{children}</span>
      {selected && <Check className="size-4 shrink-0" aria-hidden="true" />}
    </Button>
  )
}
