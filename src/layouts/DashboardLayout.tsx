import { Suspense } from "react";
import { Outlet } from "react-router-dom";
import { RouteErrorBoundary } from "@/components/common/ErrorBoundary";
import { PageLoading } from "@/components/common/PageLoading";
import { Sidebar } from "@/components/layout/Sidebar";
import { Header } from "@/components/layout/Header";
import { useAuth } from "@/hooks/useAuth";

/**
 * Shell for all authenticated pages: sidebar (desktop) + header + main
 * content. The sidebar/header adapt to `user.role` via a single
 * navigation config rather than per-role layout duplicates.
 */
export function DashboardLayout() {
  const { user } = useAuth();

  if (!user) return null;

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <Sidebar role={user.role} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Header role={user.role} />
        <main className="relative flex-1 overflow-y-auto p-4 sm:p-6">
          <RouteErrorBoundary>
            <Suspense fallback={<PageLoading />}>
              <Outlet />
            </Suspense>
          </RouteErrorBoundary>
        </main>
      </div>
    </div>
  );
}
