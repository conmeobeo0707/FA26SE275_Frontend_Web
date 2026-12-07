import { useState } from "react"

import { ConfirmationDialog } from "@/components/common/ConfirmationDialog"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { getRecipeErrorMessage } from "@/lib/apiError"
import { ingredientService } from "@/services/ingredientService"
import type { Ingredient } from "@/types"
import { catalogNameDialogCopy, type CatalogNameDialogMode } from "./catalogCopy"
import { CatalogAliasDialog } from "./CatalogAliasDialog"
import { CatalogImportButton } from "./CatalogImportButton"
import { CatalogListShell } from "./CatalogListShell"
import { CatalogNameDialog } from "./CatalogNameDialog"
import { CatalogNameCell, CatalogRowActions, CatalogStatusFilter } from "./CatalogRowParts"
import { useApprovableCatalogList } from "./useCatalogList"

// The catalog IS `/api/v1/ingredients` since BE migration V52 (2026-11-22) — the old
// `/api/v1/management/ingredient-catalog/**` (active toggle, "unlinked names" tab) no longer exists.

const NAME_MAX_LENGTH = 150

export function IngredientsTab() {
  const list = useApprovableCatalogList(ingredientService.list, "Không thể tải danh mục nguyên liệu.")
  const [actionError, setActionError] = useState<string | null>(null)
  const [dialog, setDialog] = useState<{ open: boolean; mode: CatalogNameDialogMode; ingredient: Ingredient | null }>({
    open: false,
    mode: "create",
    ingredient: null,
  })
  const [aliasTarget, setAliasTarget] = useState<Ingredient | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Ingredient | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  const copy = catalogNameDialogCopy("nguyên liệu", dialog.mode)

  async function handleSave(name: string, aliases: string[]) {
    const { mode, ingredient } = dialog
    if (mode === "create") {
      await ingredientService.create({ name, aliases: aliases.length ? aliases.map((alias) => ({ alias })) : undefined })
      list.reload()
    } else if (mode === "approve" && ingredient) {
      // Approved items leave the pending list.
      await ingredientService.approve(ingredient.id, name !== ingredient.name ? { name } : undefined)
      list.reload()
    } else if (ingredient) {
      const saved = await ingredientService.update(ingredient.id, { name })
      list.setItems((current) => current.map((item) => (item.id === saved.id ? { ...item, name: saved.name } : item)))
    }
  }

  async function handleDelete() {
    const target = deleteTarget
    if (!target) return
    setIsDeleting(true)
    setActionError(null)
    try {
      await ingredientService.remove(target.id)
      list.reload()
    } catch (err) {
      setActionError(getRecipeErrorMessage(err, `Không thể xóa "${target.name}" — có thể nguyên liệu đang được dùng trong công thức.`))
    } finally {
      setIsDeleting(false)
      setDeleteTarget(null)
    }
  }

  const tableHeader = (
    <TableHeader>
      <TableRow>
        <TableHead className="w-12 pl-4">#</TableHead>
        <TableHead>Tên nguyên liệu</TableHead>
        <TableHead className="text-right">Lượt dùng</TableHead>
        <TableHead className="pr-4 text-right">Thao tác</TableHead>
      </TableRow>
    </TableHeader>
  )

  return (
    <>
      <p className="mb-4 text-sm text-muted-foreground">
        Đơn vị không gắn với nguyên liệu — mỗi công thức tự chọn đơn vị cho từng dòng, từ danh sách ở tab "Đơn vị".
      </p>

      <CatalogListShell
        list={list}
        searchPlaceholder="Tìm theo tên nguyên liệu..."
        countLabel={`${list.totalElements} nguyên liệu`}
        addLabel="Thêm nguyên liệu"
        onAdd={() => setDialog({ open: true, mode: "create", ingredient: null })}
        actionError={actionError}
        onDismissError={() => setActionError(null)}
        emptyMessage={
          list.search
            ? `Không có nguyên liệu nào khớp "${list.search}".`
            : list.isPendingView
              ? "Không có nguyên liệu nào đang chờ duyệt."
              : "Danh mục đang trống."
        }
        skeletonColumns={["text", "text", "text", "actions"]}
        tableHeader={tableHeader}
        filters={<CatalogStatusFilter value={list.status} onChange={list.changeStatus} />}
        extraActions={<CatalogImportButton resource="ingredients" onImported={list.reload} />}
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
                    onApprove={() => setDialog({ open: true, mode: "approve", ingredient: item })}
                    onAliases={() => setAliasTarget(item)}
                    onRename={() => setDialog({ open: true, mode: "rename", ingredient: item })}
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
        label="Tên nguyên liệu"
        placeholder="VD: Bột mì đa dụng"
        maxLength={NAME_MAX_LENGTH}
        initialName={dialog.ingredient?.name ?? ""}
        aliasPlaceholder={dialog.mode === "create" ? "Cách nhau bằng dấu phẩy — VD: all-purpose flour, bột số 11" : undefined}
        submitLabel={copy.submitLabel}
        errorFallback={copy.errorFallback}
        onSubmit={handleSave}
      />

      <CatalogAliasDialog
        owner={aliasTarget}
        onClose={() => setAliasTarget(null)}
        service={ingredientService}
        description='Giúp ô tìm nguyên liệu và nhận diện ảnh khớp được tên tiếng Anh hoặc cách viết khác (VD: "bột mì đa dụng", "all-purpose flour").'
        maxLength={NAME_MAX_LENGTH}
        showLanguage
      />

      <ConfirmationDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title={`Xóa "${deleteTarget?.name ?? ""}" khỏi danh mục?`}
        description="Đây là xóa vĩnh viễn, kèm toàn bộ tên gọi khác của nguyên liệu."
        confirmLabel="Xóa"
        cancelLabel="Hủy"
        destructive
        isLoading={isDeleting}
        onConfirm={() => void handleDelete()}
      />
    </>
  )
}
