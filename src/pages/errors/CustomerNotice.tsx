import { useState } from "react";
import { Smartphone } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ConfirmationDialog } from "@/components/common/ConfirmationDialog";
import { useAuth } from "@/hooks/useAuth";
import { ROUTES } from "@/config/routes";
import { IconCircle } from "@/components/common/IconCircle";

/**
 * Landing page for CUSTOMER accounts: the web is for staff roles only,
 * customers use the mobile app.
 */
export default function CustomerNotice() {
  const { isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const [confirmOpen, setConfirmOpen] = useState(false);

  const handleBack = () => {
    if (isAuthenticated) {
      setConfirmOpen(true);
      return;
    }
    navigate(ROUTES.home, { replace: true });
  };

  const confirmLogout = () => {
    logout();
    navigate(ROUTES.login, { replace: true });
  };

  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center gap-4 px-4 text-center">
      <IconCircle icon={Smartphone} size="xl" tone="primary" />
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Vui lòng dùng ứng dụng di động</h1>
        <p className="mt-2 max-w-md text-muted-foreground">
          Trang web này dành cho nhân viên và quản lý. Tài khoản khách hàng vui lòng sử dụng ứng dụng di động để mua sắm và theo dõi đơn hàng.
        </p>
      </div>
      <Button onClick={handleBack}>{isAuthenticated ? "Đăng xuất" : "Về trang chủ"}</Button>

      <ConfirmationDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Đăng xuất"
        description="Bạn có chắc muốn đăng xuất khỏi tài khoản?"
        confirmLabel="Đăng xuất"
        cancelLabel="Hủy"
        destructive
        onConfirm={confirmLogout}
      />
    </div>
  );
}
