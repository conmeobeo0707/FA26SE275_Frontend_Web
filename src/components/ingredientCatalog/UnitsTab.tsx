import { useState } from "react"

import { ConfirmationDialog } from "@/components/common/ConfirmationDialog"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { getRecipeErrorMessage } from "@/lib/apiError"
import { unitService } from "@/services/unitService"
import type { MeasurementUnit } from "@/types"
import { catalogNameDialogCopy, type CatalogNameDialogMode } from "@/lib/catalogCopy"
import { CatalogAliasDialog } from "@/components/ingredientCatalog/CatalogAliasDialog"
import { CatalogImportButton } from "@/components/ingredientCatalog/CatalogImportButton"
import { CatalogListShell } from "@/components/ingredientCatalog/CatalogListShell"
import { CatalogNameDialog } from "@/components/ingredientCatalog/CatalogNameDialog"
import { CatalogNameCell, CatalogRowActions, CatalogStatusFilter } from "@/components/ingredientCatalog/CatalogRowParts"
import { useApprovableCatalogList } from "@/hooks/useCatalogList"

/** BE `INVALID_UNIT_NAME`: at most 50 chars; aliases are capped at 50 too. */
const NAME_MAX_LENGTH = 50

/**
 * `/api/v1/units` — measurement units recipe ingredient rows pick from. Units extracted from videos arrive as
 * AI_GENERATED and can't be picked in the recipe editor until approved here.
 */
export function UnitsTab() {
  const list = useApprovableCatalogList(unitService.list, "Không thể tải danh sách đơn vị.")
  const [actionError, setActionError] = useState<string | null>(null)
  const [dialog, setDialog] = useState<{ open: boolean; mode: CatalogNameDialogMode; unit: MeasurementUnit | null }>({
    open: false,
    mode: "create",
    unit: null,
  })
  const [aliasTarget, setAliasTarget] = useState<MeasurementUnit | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<MeasurementUnit | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  const copy = catalogNameDialogCopy("đơn vị", dialog.mode)

  async function handleSave(name: string, aliases: string[]) {
    const { mode, unit } = dialog
    if (mode === "create") {
      await unitService.create({ name, aliases: aliases.length ? aliases.map((alias) => ({ alias })) : undefined })
      list.reload()
    } else if (mode === "approve" && unit) {
      // Approved units leave the pending list.
      await unitService.approve(unit.id, name !== unit.name ? { name } : undefined)
      list.reload()
    } else if (unit) {
      const saved = await unitService.update(unit.id, { name })
      list.setItems((current) => current.map((item) => (item.id === saved.id ? { ...item, name: saved.name } : item)))
    }
  }

  async function handleDelete() {
    const target = deleteTarget
    if (!target) return
    setIsDeleting(true)
    setActionError(null)
    try {
      await unitService.remove(target.id)
      list.reload()
    } catch (err) {
      setActionError(getRecipeErrorMessage(err, `Không thể xóa "${target.name}".`))
    } finally {
      setIsDeleting(false)
      setDeleteTarget(null)
    }
  }

  const tableHeader = (
    <TableHeader>
      <TableRow>
        <TableHead className="w-12 pl-4">#</TableHead>
        <TableHead>Tên đơn vị</TableHead>
        <TableHead className="text-right">Lượt dùng</TableHead>
        <TableHead className="pr-4 text-right">Thao tác</TableHead>
      </TableRow>
    </TableHeader>
  )

  return (
    <>
      <CatalogListShell
        list={list}
        searchPlaceholder="Tìm theo tên đơn vị..."
        countLabel={`${list.totalElements} đơn vị`}
        addLabel="Thêm đơn vị"
        onAdd={() => setDialog({ open: true, mode: "create", unit: null })}
        actionError={actionError}
        onDismissError={() => setActionError(null)}
        emptyMessage={
          list.search
            ? `Không có đơn vị nào khớp "${list.search}".`
            : list.isPendingView
              ? "Không có đơn vị nào đang chờ duyệt."
              : "Danh sách đang trống."
        }
        skeletonColumns={["text", "text", "text", "actions"]}
        tableHeader={tableHeader}
        filters={<CatalogStatusFilter value={list.status} onChange={list.changeStatus} />}
        extraActions={<CatalogImportButton resource="units" onImported={list.reload} />}
      >
        <Table>
          {tableHeader}
          <TableBody>
            {list.items.map((item, index) => (
              <TableRow key={item.id}>
                <TableCell className="pl-4 text-muted-foreground tabular-nums">{list.rowNumber(index)}</TableCell>
                <TableCell className="font-medium"><CatalogNameCell name={item.name} status={item.status} /></TableCell>
                <TableCell className="text-right tabular-nums text-muted-foreground">{item.usageCount ?? 0}</TableCell>
                <TableCell className="pr-4">
                  <CatalogRowActions
                    item={item}
                    onApprove={() => setDialog({ open: true, mode: "approve", unit: item })}
                    onAliases={() => setAliasTarget(item)}
                    onRename={() => setDialog({ open: true, mode: "rename", unit: item })}
                    onDelete={() => setDeleteTarget(item)}
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CatalogListShell>

      <CatalogNameDialog
        open={dialog.open}
        onOpenChange={(open) => setDialog((current) => ({ ...current, open }))}
        title={copy.title}
        description={copy.description}
        label="Tên đơn vị"
        placeholder="VD: g, ml, muỗng canh"
        maxLength={NAME_MAX_LENGTH}
        initialName={dialog.unit?.name ?? ""}
        aliasPlaceholder={dialog.mode === "create" ? "Cách nhau bằng dấu phẩy — VD: gram, gr" : undefined}
        aliasMaxLength={NAME_MAX_LENGTH}
        submitLabel={copy.submitLabel}
        errorFallback={copy.errorFallback}
        onSubmit={handleSave}
      />

      <CatalogAliasDialog
        owner={aliasTarget}
        onClose={() => setAliasTarget(null)}
        service={unitService}
        description='Giúp nhận diện đơn vị viết theo nhiều cách khi nhập hoặc trích xuất công thức (VD: "g" = "gram", "gr").'
        maxLength={NAME_MAX_LENGTH}
      />

      <ConfirmationDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title={`Xóa đơn vị "${deleteTarget?.name ?? ""}"?`}
        description="Đây là xóa vĩnh viễn, kèm toàn bộ tên gọi khác của đơn vị."
        confirmLabel="Xóa"
        cancelLabel="Hủy"
        destructive
        isLoading={isDeleting}
        onConfirm={() => void handleDelete()}
      />
    </>
  )
}
