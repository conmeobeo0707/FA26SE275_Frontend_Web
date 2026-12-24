import { useState } from "react";
import { LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/common/PageHeader";
import { ConfirmationDialog } from "@/components/common/ConfirmationDialog";
import { useAuth } from "@/hooks/useAuth";
import { USER_ROLE_LABEL } from "@/types/user";

export default function Settings() {
  const { user, logout } = useAuth();
  const [confirmOpen, setConfirmOpen] = useState(false);
  if (!user) return null;

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Cài đặt" description="Quản lý tùy chọn tài khoản của bạn." />

      <Tabs defaultValue="account">
        <TabsList>
          <TabsTrigger value="account">Tài khoản</TabsTrigger>
          <TabsTrigger value="notifications">Thông báo</TabsTrigger>
          <TabsTrigger value="security">Bảo mật</TabsTrigger>
        </TabsList>

        <TabsContent value="account" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Thông tin tài khoản</CardTitle>
              <CardDescription>Các thông tin này chỉ xem được cho đến khi tích hợp backend hoàn tất.</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="settings-name">Họ và tên</Label>
                <Input id="settings-name" defaultValue={user.name} disabled />
              </div>
              <div className="space-y-2">
                <Label htmlFor="settings-email">Email</Label>
                <Input id="settings-email" defaultValue={user.email} disabled />
              </div>
              <div className="space-y-2">
                <Label htmlFor="settings-role">Vai trò</Label>
                <Input id="settings-role" defaultValue={USER_ROLE_LABEL[user.role]} disabled />
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="notifications" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Tùy chọn thông báo</CardTitle>
              <CardDescription>Chọn những gì bạn muốn được thông báo.</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">Tính năng tùy chọn thông báo sẽ sớm ra mắt.</p>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="security" className="mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Bảo mật</CardTitle>
              <CardDescription>Quản lý mật khẩu và cài đặt phiên đăng nhập.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">Quản lý mật khẩu sẽ khả dụng khi xác thực thực tế được kết nối.</p>
              <Separator />
              <Button variant="destructive" onClick={() => setConfirmOpen(true)}>
                <LogOut className="h-4 w-4" />
                Đăng xuất khỏi thiết bị này
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <ConfirmationDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Đăng xuất"
        description="Bạn có chắc muốn đăng xuất khỏi thiết bị này?"
        confirmLabel="Đăng xuất"
        cancelLabel="Hủy"
        destructive
        onConfirm={logout}
      />
    </div>
  );
}
