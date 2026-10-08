import { useEffect, useState } from "react";
import { PlusCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "@/components/common/PageHeader";
import { adminService } from "@/services/adminService";
import type { User } from "@/types";

export default function StaffManagement() {
  const [staff, setStaff] = useState<User[]>([]);

  useEffect(() => {
<<<<<<< Updated upstream
    userService.list().then((users) => setStaff(users.filter((user) => user.role === "staff")));
=======
    adminService.listStaff().then(setStaff);
>>>>>>> Stashed changes
  }, []);

  async function handleDeactivate(id: string) {
    await adminService.deactivateStaff(id);
    setStaff((current) => current.filter((member) => member.id !== id));
  }

  return (
    <div className="flex flex-col gap-6">
<<<<<<< Updated upstream
      <PageHeader title="Staff Management" description="Manage support and moderation staff accounts." />
=======
      <PageHeader
        title="Staff Management"
        description="Manage Manager, Staff, and Bakerstaff accounts."
        actions={
          <Button>
            <PlusCircle className="h-4 w-4" />
            Add staff
          </Button>
        }
      />
>>>>>>> Stashed changes
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {staff.map((member) => (
                <TableRow key={member.id}>
                  <TableCell className="font-medium">{member.name}</TableCell>
                  <TableCell className="text-muted-foreground">{member.email}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className="capitalize">
                      {member.role}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge>Active</Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="sm" onClick={() => handleDeactivate(member.id)}>
                      Deactivate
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
