import { useEffect, useState } from "react";
import { PlusCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "@/components/common/PageHeader";
import { managerService } from "@/services/managerService";
import type { Supplier } from "@/types";

export default function SupplierManagement() {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);

  useEffect(() => {
    managerService.listSuppliers().then(setSuppliers);
  }, []);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Supplier Management"
        description="Manage the suppliers your bakery buys ingredients from."
        actions={
          <Button>
            <PlusCircle className="h-4 w-4" />
            Add supplier
          </Button>
        }
      />
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Contact</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead>Address</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {suppliers.map((supplier) => (
                <TableRow key={supplier.id}>
                  <TableCell className="font-medium">{supplier.name}</TableCell>
                  <TableCell className="text-muted-foreground">{supplier.contactName ?? "—"}</TableCell>
                  <TableCell className="text-muted-foreground">{supplier.phone}</TableCell>
                  <TableCell className="text-muted-foreground">{supplier.address}</TableCell>
                  <TableCell>
                    <Badge variant={supplier.isActive ? "default" : "outline"}>{supplier.isActive ? "Active" : "Inactive"}</Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="sm">
                      Edit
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
