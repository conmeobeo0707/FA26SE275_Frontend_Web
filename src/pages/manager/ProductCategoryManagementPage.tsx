import { useEffect, useState } from "react";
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
import { formatDateTime } from "@/lib/format";
import type { ApiProductCategory, ProductCategoryRequest } from "@/types";

export default function ProductCategoryManagementPage() {
  const [categories, setCategories] = useState<ApiProductCategory[]>([]);
  const [editing, setEditing] = useState<ApiProductCategory | null>(null);
  const [categoryName, setCategoryName] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
    } catch {
      setError("Không thể lưu danh mục. Kiểm tra tên và thử lại.");
    } finally {
      setSaving(false);
    }
  }

  async function deleteCategory(category: ApiProductCategory) {
    if (!window.confirm(`Xóa danh mục ${category.categoryName}?`)) return;
    setError(null);
    try { await productCategoryService.remove(category.productCategoryId); await loadCategories(); }
    catch (error) {
      if (getApiErrorStatus(error) === 404) {
        await loadCategories();
        setError("Danh mục đã được xóa.");
        return;
      }
      setError(getApiErrorMessage(error, "Không thể xóa danh mục. Vui lòng thử lại.", {
        409: "Không thể xóa danh mục đang được sản phẩm sử dụng.",
      }));
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Danh mục sản phẩm
          </h1>
          <p className="text-sm text-muted-foreground">
            Quản lý danh mục độc lập với thông tin sản phẩm.
          </p>
        </div>
        <Button onClick={openCreate}>Thêm danh mục</Button>
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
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
                <TableRow>
                  <TableCell
                    colSpan={3}
                    className="py-12 text-center text-muted-foreground"
                  >
                    Đang tải…
                  </TableCell>
                </TableRow>
              ) : categories.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={3}
                    className="py-12 text-center text-muted-foreground"
                  >
                    Chưa có danh mục
                  </TableCell>
                </TableRow>
              ) : (
                categories.map((category) => (
                  <TableRow key={category.productCategoryId}>
                    <TableCell className="font-medium">
                      {category.categoryName}
                    </TableCell>
                    <TableCell>{formatDateTime(category.createdAt)}</TableCell>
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
                        onClick={() => void deleteCategory(category)}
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
    </div>
  );
}
