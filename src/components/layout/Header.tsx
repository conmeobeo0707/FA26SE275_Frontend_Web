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
        <NotificationButton />
        <UserDropdown />
      </div>
    </header>
  );
}
