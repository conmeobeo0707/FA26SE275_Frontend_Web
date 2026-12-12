import { useState } from "react"

import { ConfirmationDialog } from "@/components/common/ConfirmationDialog"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { getRecipeErrorMessage } from "@/lib/apiError"
import type { ApiPageResponse, ApproveCatalogItemRequest, CatalogImportResource, CatalogStatus, PageParams } from "@/types"
import { catalogNameDialogCopy, type CatalogNameDialogMode } from "@/lib/catalogCopy"
import { CatalogImportButton } from "@/components/ingredientCatalog/CatalogImportButton"
import { CatalogListShell } from "@/components/ingredientCatalog/CatalogListShell"
import { CatalogNameDialog } from "@/components/ingredientCatalog/CatalogNameDialog"
import { CatalogNameCell, CatalogRowActions, CatalogStatusFilter } from "@/components/ingredientCatalog/CatalogRowParts"
import { useApprovableCatalogList } from "@/hooks/useCatalogList"

const NAME_MAX_LENGTH = 150

interface NamedItem {
  id: string
  name: string
  status?: CatalogStatus
  usageCount?: number
}

/** The shared shape of `toolService` and `recipeCategoryService` (both `{ name }` catalogs). */
export interface NamedCatalogService<T extends NamedItem> {
  list(search?: string, params?: PageParams & { status?: CatalogStatus }): Promise<ApiPageResponse<T>>
  create(payload: { name: string }): Promise<T>
  update(id: string, payload: { name: string }): Promise<T>
  remove(id: string): Promise<void>
  /** Present for catalogs with an AI_GENERATED → PUBLISHED review (tools); enables the status filter. */
  approve?(id: string, payload?: ApproveCatalogItemRequest): Promise<T>
}

interface NamedCatalogTabProps<T extends NamedItem> {
  /** Must be a module-level service object (stable reference). */
  service: NamedCatalogService<T>
  /** Lower-case noun used in labels, e.g. "dụng cụ". */
  noun: string
  /** Shown in the delete confirmation: what a delete can break. */
  usageHint: string
  importResource: CatalogImportResource
}

/**
 * Paged, searchable list of a flat `{ id, name }` catalog with create / rename / delete — plus, when the service
 * has `approve`, the pending (AI_GENERATED) filter, approve action and usage column.
 * Used by the tools and recipe-category tabs.
 */
export function NamedCatalogTab<T extends NamedItem>({ service, noun, usageHint, importResource }: NamedCatalogTabProps<T>) {
  const approvable = !!service.approve
  const list = useApprovableCatalogList(service.list, `Không thể tải danh sách ${noun}.`, approvable)
  const [actionError, setActionError] = useState<string | null>(null)
  const [dialog, setDialog] = useState<{ open: boolean; mode: CatalogNameDialogMode; item: T | null }>({
    open: false,
    mode: "create",
    item: null,
  })
  const [deleteTarget, setDeleteTarget] = useState<T | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  const copy = catalogNameDialogCopy(noun, dialog.mode)

  async function handleSave(name: string) {
    const { mode, item } = dialog
    if (mode === "create") {
      await service.create({ name })
      list.reload()
    } else if (mode === "approve" && item && service.approve) {
      // Approved items leave the pending list.
      await service.approve(item.id, name !== item.name ? { name } : undefined)
      list.reload()
    } else if (item) {
      const saved = await service.update(item.id, { name })
      list.setItems((current) => current.map((row) => (row.id === saved.id ? { ...row, name: saved.name } : row)))
    }
  }

  async function handleDelete() {
    const target = deleteTarget
    if (!target) return
    setIsDeleting(true)
    setActionError(null)
    try {
      await service.remove(target.id)
      list.reload()
    } catch (err) {
      setActionError(getRecipeErrorMessage(err, `Không thể xóa "${target.name}" — có thể ${noun} đang được dùng trong công thức.`))
    } finally {
      setIsDeleting(false)
      setDeleteTarget(null)
    }
  }

  const tableHeader = (
    <TableHeader>
      <TableRow>
        <TableHead className="w-12 pl-4">#</TableHead>
        <TableHead>Tên {noun}</TableHead>
        {approvable && <TableHead className="text-right">Lượt dùng</TableHead>}
        <TableHead className="pr-4 text-right">Thao tác</TableHead>
      </TableRow>
    </TableHeader>
  )

  return (
    <>
      <CatalogListShell
        list={list}
        searchPlaceholder={`Tìm theo tên ${noun}...`}
        countLabel={`${list.totalElements} ${noun}`}
        addLabel={`Thêm ${noun}`}
        onAdd={() => setDialog({ open: true, mode: "create", item: null })}
        actionError={actionError}
        onDismissError={() => setActionError(null)}
        emptyMessage={
          list.search
            ? `Không có ${noun} nào khớp "${list.search}".`
            : list.isPendingView
              ? `Không có ${noun} nào đang chờ duyệt.`
              : "Danh sách đang trống."
        }
        skeletonColumns={approvable ? ["text", "text", "text", "actions"] : ["text", "text", "actions"]}
        tableHeader={tableHeader}
        filters={approvable && <CatalogStatusFilter value={list.status} onChange={list.changeStatus} />}
        extraActions={<CatalogImportButton resource={importResource} onImported={list.reload} />}
      >
        <Table>
          {tableHeader}
          <TableBody>
            {list.items.map((item, index) => (
              <TableRow key={item.id}>
                <TableCell className="pl-4 text-muted-foreground tabular-nums">{list.rowNumber(index)}</TableCell>
                <TableCell className="font-medium"><CatalogNameCell name={item.name} status={item.status} /></TableCell>
                {approvable && <TableCell className="text-right tabular-nums text-muted-foreground">{item.usageCount ?? 0}</TableCell>}
                <TableCell className="pr-4">
                  <CatalogRowActions
                    item={item}
                    onApprove={approvable ? () => setDialog({ open: true, mode: "approve", item }) : undefined}
                    onRename={() => setDialog({ open: true, mode: "rename", item })}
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
        // Only approvable catalogs merge a same-name AI item on create — categories get no create hint.
        description={dialog.mode === "create" && !approvable ? undefined : copy.description}
        label={`Tên ${noun}`}
        maxLength={NAME_MAX_LENGTH}
        initialName={dialog.item?.name ?? ""}
        submitLabel={copy.submitLabel}
        errorFallback={copy.errorFallback}
        onSubmit={(name) => handleSave(name)}
      />

      <ConfirmationDialog
        open={!!deleteTarget}
        title={`Xóa "${deleteTarget?.name ?? ""}"?`}
        description={usageHint}
        confirmLabel="Xóa"
        destructive
        isLoading={isDeleting}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        onConfirm={() => void handleDelete()}
      />
    </>
  )
}
