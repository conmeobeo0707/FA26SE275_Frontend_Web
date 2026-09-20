import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "@/components/common/PageHeader";
import { mockStores } from "@/mockdata/stores";

const STATUS_VARIANT = {
  active: "default",
  pending: "secondary",
  suspended: "destructive",
} as const;

export default function StoreManagement() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Store / Vendor Management" description="Review and manage vendor accounts." />
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Store</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Products</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Joined</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {mockStores.map((store) => (
                <TableRow key={store.id}>
                  <TableCell className="font-medium">{store.name}</TableCell>
                  <TableCell className="text-muted-foreground">{store.email}</TableCell>
                  <TableCell>{store.productCount}</TableCell>
                  <TableCell>
                    <Badge variant={STATUS_VARIANT[store.status]} className="capitalize">
                      {store.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{store.joinedAt}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
