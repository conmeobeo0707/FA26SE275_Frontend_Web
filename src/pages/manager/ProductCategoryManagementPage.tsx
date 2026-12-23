import { formatVnDateTime } from "@/lib/vnTime";
import { useEffect, useState } from "react";
import { Tags } from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";
import { Banner } from "@/components/common/Banner";
import { ConfirmationDialog } from "@/components/common/ConfirmationDialog";
import { TableEmptyRow } from "@/components/common/EmptyState";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { TableRowsSkeleton } from "@/components/ui/skeleton-patterns";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { productCategoryService } from "@/services/productCategoryService";
import { getApiErrorMessage, getApiErrorStatus } from "@/lib/apiError";
import type { ApiProductCategory, ProductCategoryRequest } from "@/types";

export default function ProductCategoryManagementPage() {
  const [categories, setCategories] = useState<ApiProductCategory[]>([]);
  const [editing, setEditing] = useState<ApiProductCategory | null>(null);
  const [categoryName, setCategoryName] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ApiProductCategory | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  async function loadCategories() {
    setLoading(true);
    setError(null);
    try {
      setCategories(await productCategoryService.list());
    } catch {
      setError("Không thể tải danh mục sản phẩm.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadCategories();
  }, []);

  function openCreate() {
    setEditing(null);
    setCategoryName("");
    setError(null);
    setDialogOpen(true);
  }
  function openEdit(category: ApiProductCategory) {
    setEditing(category);
    setCategoryName(category.categoryName);
    setError(null);
    setDialogOpen(true);
  }

  async function saveCategory() {
    const name = categoryName.trim();
    if (!name) {
      setError("Tên danh mục là bắt buộc.");
      return;
    }
    const request: ProductCategoryRequest = { categoryName: name };
    setSaving(true);
    setError(null);
    try {
      if (editing)
        await productCategoryService.update(editing.productCategoryId, request);
      else await productCategoryService.create(request);
      setDialogOpen(false);
      await loadCategories();
    } catch (error) {
      setError(getApiErrorMessage(error, "Không thể lưu danh mục. Kiểm tra tên và thử lại."));
    } finally {
      setSaving(false);
    }
  }

  function askDelete(category: ApiProductCategory) {
    setDeleteError(null);
    setDeleteTarget(category);
  }

  async function deleteCategory() {
    if (!deleteTarget) return;
    setError(null);
    setDeleteError(null);
    setIsDeleting(true);
    try {
      await productCategoryService.remove(deleteTarget.productCategoryId);
      setDeleteTarget(null);
      await loadCategories();
    } catch (error) {
      if (getApiErrorStatus(error) === 404) {
        setDeleteTarget(null);
        await loadCategories();
        setError("Danh mục đã được xóa.");
        return;
      }
      setDeleteError(getApiErrorMessage(error, "Không thể xóa danh mục. Vui lòng thử lại.", {
        409: "Không thể xóa danh mục đang được sản phẩm sử dụng.",
      }));
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Danh mục sản phẩm"
        description="Quản lý danh mục độc lập với thông tin sản phẩm."
        actions={<Button onClick={openCreate}>Thêm danh mục</Button>}
      />
      {error && <Banner tone="danger">{error}</Banner>}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Tên danh mục</TableHead>
                <TableHead>Ngày tạo</TableHead>
                <TableHead className="text-right">Thao tác</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow className="hover:bg-transparent">
                  <TableCell colSpan={3} className="p-0">
                    <TableRowsSkeleton columns={["text", "text", "actions"]} />
                  </TableCell>
                </TableRow>
              ) : categories.length === 0 ? (
                <TableEmptyRow colSpan={3} icon={Tags} title="Chưa có danh mục" />
              ) : (
                categories.map((category) => (
                  <TableRow key={category.productCategoryId}>
                    <TableCell className="font-medium">
                      {category.categoryName}
                    </TableCell>
                    <TableCell>{formatVnDateTime(category.createdAt)}</TableCell>
                    <TableCell className="text-right">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => openEdit(category)}
                      >
                        Sửa
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => askDelete(category)}
                      >
                        Xóa
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editing ? "Sửa danh mục" : "Tạo danh mục"}
            </DialogTitle>
            <DialogDescription>
              Danh mục được quản lý riêng và có thể gán cho sản phẩm.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-2">
            <Label htmlFor="category-name">Tên danh mục*</Label>
            <Input
              id="category-name"
              value={categoryName}
              onChange={(event) => setCategoryName(event.target.value)}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Đóng
            </Button>
            <Button disabled={saving} onClick={() => void saveCategory()}>
              {saving ? "Đang lưu…" : "Lưu"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmationDialog
        open={deleteTarget !== null}
        title={`Xóa danh mục "${deleteTarget?.categoryName ?? ""}"?`}
        description="Danh mục sẽ bị xóa. Không thể xóa danh mục đang được sản phẩm sử dụng."
        confirmLabel="Xóa"
        destructive
        isLoading={isDeleting}
        error={deleteError}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        onConfirm={() => void deleteCategory()}
      />
    </div>
  );
}
