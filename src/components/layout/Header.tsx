import { BellOff } from "lucide-react";
import { RouteErrorBoundary } from "@/components/common/ErrorBoundary";
import { Button } from "@/components/ui/button";
import { MobileSidebar } from "./MobileSidebar";
import { NotificationButton } from "./NotificationButton";
import { UserDropdown } from "./UserDropdown";
import { Breadcrumbs } from "./Breadcrumbs";
import type { UserRole } from "@/types";

export function Header({ role }: { role: UserRole }) {
  return (
    <header className="flex h-16 shrink-0 items-center gap-3 border-b bg-background px-4 sm:px-6">
      <MobileSidebar role={role} />
      <div className="min-w-0 flex-1">
        <Breadcrumbs />
      </div>
      <div className="flex items-center gap-1">
        <RouteErrorBoundary
          fallback={
            <Button variant="ghost" size="icon" disabled aria-label="Thông báo tạm thời không hiển thị được">
              <BellOff className="h-5 w-5" />
            </Button>
          }
        >
          <NotificationButton />
        </RouteErrorBoundary>
        <UserDropdown />
      </div>
    </header>
  );
}
