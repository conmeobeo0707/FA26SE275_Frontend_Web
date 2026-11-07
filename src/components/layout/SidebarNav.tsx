import { NavLink } from "react-router-dom";
import { cn } from "@/lib/utils";
import { getNavigationForRole } from "@/config/navigation";
import type { NavigationItem, UserRole } from "@/types";

/** Roles whose items (see `section` on each NavigationItem) render as grouped sections. */
const GROUPED_ROLES: UserRole[] = ["STAFF", "MANAGER", "ADMIN", "BAKER_STAFF"];

interface SidebarNavProps {
  role: UserRole;
  onNavigate?: () => void;
  /** Icon-only mode: hides item labels and section headings, keeps icons. */
  collapsed?: boolean;
}

function NavItemLink({
  item,
  onNavigate,
  collapsed,
}: {
  item: NavigationItem;
  onNavigate?: () => void;
  collapsed?: boolean;
}) {
  return (
    <NavLink
      to={item.path}
      end={item.end}
      onClick={onNavigate}
      title={collapsed ? item.label : undefined}
      className={({ isActive }) =>
        cn(
          "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
          isActive
            ? "bg-primary font-semibold text-primary-foreground"
            : "text-muted-foreground hover:bg-muted/60 hover:text-foreground",
        )
      }
    >
      <item.icon className="h-4 w-4 shrink-0" />
      {!collapsed && item.label}
    </NavLink>
  );
}

/**
 * Renders the nav item list for a role. Used by both the desktop sidebar
 * and the mobile drawer so there is exactly one place the link markup lives.
 *
 * Roles in GROUPED_ROLES render grouped by each item's `section` field
 * (section order = order of first appearance in navigationItems); every
 * other role keeps the original flat list.
 */
export function SidebarNav({ role, onNavigate, collapsed }: SidebarNavProps) {
  const items = getNavigationForRole(role);

  if (!GROUPED_ROLES.includes(role)) {
    return (
      <nav className="flex flex-col gap-1">
        {items.map((item) => (
          <NavItemLink key={item.path} item={item} onNavigate={onNavigate} collapsed={collapsed} />
        ))}
      </nav>
    );
  }

  const sections: { title: string; items: NavigationItem[] }[] = [];
  for (const item of items) {
    const title = item.section ?? "Khác";
    let section = sections.find((s) => s.title === title);
    if (!section) {
      section = { title, items: [] };
      sections.push(section);
    }
    section.items.push(item);
  }

  return (
    <nav className="flex flex-col gap-4">
      {sections.map((section) => (
        <div key={section.title} className="flex flex-col gap-2">
          {!collapsed && (
            <p className="px-3 text-[11px] font-semibold tracking-wider text-muted-foreground/70 uppercase">
              {section.title}
            </p>
          )}
          <div className="flex flex-col gap-1">
            {section.items.map((item) => (
              <NavItemLink key={item.path} item={item} onNavigate={onNavigate} collapsed={collapsed} />
            ))}
          </div>
        </div>
      ))}
    </nav>
  );
}
