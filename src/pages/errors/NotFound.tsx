import { Link } from "react-router-dom";
import { CookingPot } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/config/routes";

export default function NotFound() {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center gap-4 px-4 text-center">
      <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
        <CookingPot className="h-8 w-8" />
      </span>
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">404 — Không tìm thấy trang</h1>
        <p className="mt-2 text-muted-foreground">Chúng tôi không thể tìm thấy trang bạn đang tìm kiếm.</p>
      </div>
      <Button asChild>
        <Link to={ROUTES.home}>Về trang chủ</Link>
      </Button>
    </div>
  );
}
