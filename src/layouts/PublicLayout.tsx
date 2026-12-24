import { Suspense, useEffect } from "react";
import { Link, Outlet, useLocation, useNavigationType } from "react-router-dom";
import { RouteErrorBoundary } from "@/components/common/ErrorBoundary";
import { PageLoading } from "@/components/common/PageLoading";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/common/Logo";
import { useAuth } from "@/hooks/useAuth";
import { ROUTES, dashboardPathForRole } from "@/config/routes";

export function PublicLayout() {
  const { isAuthenticated, user } = useAuth();
  const { pathname } = useLocation();
  const navigationType = useNavigationType();

  // The router keeps the scroll position, so a card clicked halfway down the landing page would open its
  // recipe halfway down too. Back/Forward (POP) keeps the position the browser restores.
  useEffect(() => {
    if (navigationType !== "POP") window.scrollTo(0, 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="border-b">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link to={ROUTES.home}>
            <Logo />
          </Link>
          <div className="flex items-center gap-2">
            {isAuthenticated ? (
              <Button asChild>
                <Link to={user ? dashboardPathForRole(user.role) : ROUTES.dashboard}>Bảng điều khiển</Link>
              </Button>
            ) : (
              <>
                <Button variant="ghost" asChild>
                  <Link to={ROUTES.login}>Đăng nhập</Link>
                </Button>
                <Button asChild>
                  <Link to={ROUTES.register}>Đăng ký</Link>
                </Button>
              </>
            )}
          </div>
        </div>
      </header>
      <main className="flex-1">
        <RouteErrorBoundary>
          <Suspense fallback={<div className="mx-auto max-w-6xl px-4 py-8 sm:px-6"><PageLoading /></div>}>
            <Outlet />
          </Suspense>
        </RouteErrorBoundary>
      </main>
      <footer className="border-t py-6">
        <div className="mx-auto max-w-6xl px-4 text-center text-sm text-muted-foreground sm:px-6">
          © {new Date().getFullYear()} BakeAI. Chợ công thức và nguyên liệu làm bánh ứng dụng AI dành cho người yêu làm bánh.
        </div>
      </footer>
    </div>
  );
}
