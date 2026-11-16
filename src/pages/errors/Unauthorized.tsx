import { Link } from "react-router-dom";
import { ShieldX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { ROUTES, dashboardPathForRole } from "@/config/routes";

export default function Unauthorized() {
  const { isAuthenticated, user } = useAuth();

  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center gap-4 px-4 text-center">
      <span className="flex h-16 w-16 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
        <ShieldX className="h-8 w-8" />
      </span>
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Không có quyền truy cập</h1>
        <p className="mt-2 text-muted-foreground">Bạn không có quyền xem trang này.</p>
      </div>
      <Button asChild>
        <Link to={isAuthenticated && user ? dashboardPathForRole(user.role) : ROUTES.home}>
          {isAuthenticated ? "Về bảng điều khiển" : "Về trang chủ"}
        </Link>
      </Button>
    </div>
  );
}
