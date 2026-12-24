import { useMemo, useState } from "react"
import { Check, ChevronsUpDown, Users } from "lucide-react"

import { SearchInput } from "@/components/common/SearchInput"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Skeleton } from "@/components/ui/skeleton"
import { assigneeContact } from "@/lib/stocktakeAssignee"
import { cn } from "@/lib/utils"
import type { StocktakeAssignee } from "@/services/stocktakeService"

interface StaffAssigneePickerProps {
  assignees: StocktakeAssignee[]
  isLoading: boolean
  value: string
  onChange: (userId: string) => void
  disabled?: boolean
  className?: string
}

function initials(fullName: string) {
  const words = fullName.trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return "?"
  const last = words[words.length - 1]
  const first = words.length > 1 ? words[0] : ""
  return `${first.charAt(0)}${last.charAt(0)}`.toUpperCase()
}

function Avatar({ name, selected }: { name: string; selected?: boolean }) {
  return (
    <span
      className={cn(
        "flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-semibold text-muted-foreground",
        selected && "bg-primary text-primary-foreground",
      )}
      aria-hidden="true"
    >
      {selected ? <Check className="size-4" /> : initials(name)}
    </span>
  )
}

/**
 * Footer picker for assigning a stocktake. The list shows every active staff member least busy
 * first, each with initials, the email/phone that tells apart people with the same name, and how
 * many stocktakes they already have open. "Phân công" next to it then confirms the pick.
 */
export function StaffAssigneePicker({ assignees, isLoading, value, onChange, disabled, className }: StaffAssigneePickerProps) {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState("")
  const selected = assignees.find((staff) => staff.userId === value)

  const sorted = useMemo(
    () => [...assignees].sort((a, b) =>
      a.openStocktakeCount - b.openStocktakeCount || a.fullName.localeCompare(b.fullName, "vi")),
    [assignees],
  )
  // Names shared by two or more people get a "Trùng tên" hint so the manager checks the email.
  const duplicateNames = useMemo(() => {
    const counts = new Map<string, number>()
    for (const staff of assignees) {
      const key = staff.fullName.trim().toLowerCase()
      counts.set(key, (counts.get(key) ?? 0) + 1)
    }
    return new Set([...counts].filter(([, count]) => count > 1).map(([key]) => key))
  }, [assignees])

  const term = search.trim().toLowerCase()
  const matches = term
    ? sorted.filter((staff) =>
        [staff.fullName, staff.email, staff.phoneNumber].some((field) => field?.toLowerCase().includes(term)))
    : sorted

  function setOpenState(next: boolean) {
    setOpen(next)
    if (!next) setSearch("")
  }

  return (
    // `modal`: the picker lives in the stocktake Sheet (a modal dialog that blocks wheel/touch
    // scrolling outside itself); the portaled list is outside it and would not scroll otherwise.
    <Popover modal open={open} onOpenChange={setOpenState}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          disabled={disabled || isLoading}
          aria-label="Nhân viên phụ trách"
          className={cn("h-auto min-h-9 justify-between gap-2 py-1.5 font-normal", className)}
        >
          {selected ? (
            <span className="flex min-w-0 items-center gap-2 text-left">
              <Avatar name={selected.fullName} />
              <span className="min-w-0">
                <span className="block truncate">{selected.fullName}</span>
                {assigneeContact(selected) && (
                  <span className="block truncate text-xs text-muted-foreground">{assigneeContact(selected)}</span>
                )}
              </span>
            </span>
          ) : (
            <span className="text-muted-foreground">{isLoading ? "Đang tải nhân viên…" : "Chọn nhân viên"}</span>
          )}
          <ChevronsUpDown className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        </Button>
      </PopoverTrigger>
      <PopoverContent side="top" align="end" className="flex w-[26rem] max-w-[calc(100vw-2rem)] flex-col gap-2 p-2">
        <SearchInput
          aria-label="Tìm nhân viên theo tên, email hoặc số điện thoại"
          placeholder="Tìm theo tên, email, SĐT…"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          onClear={() => setSearch("")}
        />
        <p className="px-1 text-xs text-muted-foreground">Người ít phiếu đang làm nhất ở trên cùng.</p>

        {isLoading ? (
          <div className="flex flex-col gap-2" role="status" aria-label="Đang tải danh sách nhân viên">
            {Array.from({ length: 3 }, (_, index) => <Skeleton key={index} className="h-12 w-full rounded-md" />)}
          </div>
        ) : assignees.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-6 text-center text-sm text-muted-foreground">
            <Users className="size-6" aria-hidden="true" />
            Chưa có nhân viên đang hoạt động.
          </div>
        ) : matches.length === 0 ? (
          <p className="py-4 text-center text-sm text-muted-foreground">Không tìm thấy nhân viên.</p>
        ) : (
          <div role="radiogroup" aria-label="Nhân viên phụ trách" className="flex max-h-80 flex-col gap-1 overflow-y-auto">
            {matches.map((staff) => {
              const isSelected = staff.userId === value
              const contact = assigneeContact(staff)
              return (
                <button
                  key={staff.userId}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => { onChange(staff.userId); setOpenState(false) }}
                  className={cn(
                    "flex items-center gap-3 rounded-md border border-transparent px-2 py-2 text-left text-sm transition-colors",
                    "hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    isSelected && "border-primary bg-primary/5 hover:bg-primary/10",
                  )}
                >
                  <Avatar name={staff.fullName} selected={isSelected} />
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-x-2 font-medium">
                      {staff.fullName}
                      {duplicateNames.has(staff.fullName.trim().toLowerCase()) && (
                        <span className="text-xs font-medium text-warning">Trùng tên</span>
                      )}
                    </span>
                    {contact && <span className="block break-all text-xs text-muted-foreground">{contact}</span>}
                  </span>
                  <span
                    className={cn(
                      "shrink-0 rounded-full px-2 py-0.5 text-xs",
                      staff.openStocktakeCount > 0 ? "bg-warning/15 text-warning" : "bg-muted text-muted-foreground",
                    )}
                  >
                    {staff.openStocktakeCount} phiếu
                  </span>
                </button>
              )
            })}
          </div>
        )}
      </PopoverContent>
    </Popover>
  )
}
