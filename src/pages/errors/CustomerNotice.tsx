import { Smartphone } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { ROUTES } from "@/config/routes";

/**
 * Landing page for CUSTOMER accounts: the web is for staff roles only,
 * customers use the mobile app.
 */
export default function CustomerNotice() {
  const { isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  const handleBack = () => {
    if (isAuthenticated) logout();
    navigate(isAuthenticated ? ROUTES.login : ROUTES.home, { replace: true });
  };

  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center gap-4 px-4 text-center">
      <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 text-primary">
        <Smartphone className="h-8 w-8" />
      </span>
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Đang phát triển</h1>
        <p className="mt-2 max-w-md text-muted-foreground">
          Trang web dành cho khách hàng hiện đang được phát triển. Vui lòng sử dụng ứng dụng di động để tiếp tục.
        </p>
      </div>
      <Button onClick={handleBack}>{isAuthenticated ? "Đăng xuất" : "Về trang chủ"}</Button>
    </div>
  );
}
