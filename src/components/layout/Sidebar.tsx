import { Logo } from "@/components/common/Logo";
import { SidebarNav } from "./SidebarNav";
import type { UserRole } from "@/types";

export function Sidebar({ role }: { role: UserRole }) {
  return (
    <aside className="hidden w-64 shrink-0 border-r bg-sidebar text-sidebar-foreground lg:flex lg:flex-col">
      <div className="flex h-16 items-center border-b px-6">
        <Logo />
      </div>
      <div className="flex-1 overflow-y-auto px-3 py-4">
        <SidebarNav role={role} />
      </div>
    </aside>
  );
}
