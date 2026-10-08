import { useEffect, useState } from "react";
import { Package, PlusCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "@/components/common/PageHeader";
import { managerService } from "@/services/managerService";
import type { Product } from "@/types";

export default function ProductManagement() {
  const [products, setProducts] = useState<Product[]>([]);

  useEffect(() => {
    managerService.listProducts().then(setProducts);
  }, []);

  async function handleDelete(id: string) {
    await managerService.deleteProduct(id);
    setProducts((current) => current.filter((product) => product.id !== id));
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Product Management"
        description="Manage the products your bakery sells."
        actions={
          <Button>
            <PlusCircle className="h-4 w-4" />
            Add product
          </Button>
        }
      />
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Unit</TableHead>
                <TableHead>Price</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {products.map((product) => (
                <TableRow key={product.id}>
                  <TableCell className="flex items-center gap-2 font-medium">
                    <Package className="h-4 w-4 text-muted-foreground" />
                    {product.name}
                  </TableCell>
                  <TableCell className="text-muted-foreground">{product.categoryName}</TableCell>
                  <TableCell className="text-muted-foreground">{product.unit}</TableCell>
                  <TableCell>{product.price.toLocaleString()} ₫</TableCell>
                  <TableCell>
                    <Badge variant={product.isActive ? "default" : "outline"}>{product.isActive ? "Active" : "Inactive"}</Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="sm">
                      Edit
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => handleDelete(product.id)}>
                      Delete
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
