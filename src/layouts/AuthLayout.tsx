import { Link, Outlet } from "react-router-dom";
import { Logo } from "@/components/common/Logo";
import { ROUTES } from "@/config/routes";

export function AuthLayout() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex justify-center">
          <Link to={ROUTES.home}>
            <Logo />
          </Link>
        </div>
        <Outlet />
      </div>
    </div>
  );
}
