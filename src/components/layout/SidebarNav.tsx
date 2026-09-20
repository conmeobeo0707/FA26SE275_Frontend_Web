import { NavLink } from "react-router-dom";
import { cn } from "@/lib/utils";
import { getNavigationForRole } from "@/config/navigation";
import type { UserRole } from "@/types";

interface SidebarNavProps {
  role: UserRole;
  onNavigate?: () => void;
}

/**
 * Renders the nav item list for a role. Used by both the desktop sidebar
 * and the mobile drawer so there is exactly one place the link markup lives.
 */
export function SidebarNav({ role, onNavigate }: SidebarNavProps) {
  const items = getNavigationForRole(role);

  return (
    <nav className="flex flex-col gap-1">
      {items.map((item) => (
        <NavLink
          key={item.path}
          to={item.path}
          end={item.end}
          onClick={onNavigate}
          className={({ isActive }) =>
            cn(
              "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
              isActive
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )
          }
        >
          <item.icon className="h-4.5 w-4.5 shrink-0" />
          {item.label}
        </NavLink>
      ))}
    </nav>
  );
}
