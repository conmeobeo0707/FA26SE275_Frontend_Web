import { Link, useLocation } from "react-router-dom";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { navigationItems } from "@/config/navigation";
import { ROUTES, dashboardPathForRole } from "@/config/routes";
import { useAuth } from "@/hooks/useAuth";
import { useBreadcrumbStore } from "@/stores/breadcrumbStore";

// Labels for authenticated routes not in the sidebar nav (which already
// covers every feature page). Keyed by full path, same as PATH_LABELS below.
const EXTRA_PATH_LABELS: Record<string, string> = {
  [ROUTES.profile]: "Hồ sơ",
  [ROUTES.editProfile]: "Chỉnh sửa hồ sơ",
  [ROUTES.settings]: "Cài đặt",
  [ROUTES.notifications]: "Thông báo",
  [ROUTES.support]: "Hỗ trợ",
  [ROUTES.BAKERSTAFF.recipeCreate]: "Tạo công thức",
  [ROUTES.BAKERSTAFF.aiVideoClips]: "Thư viện clip AI",
  [ROUTES.MANAGER.productCategories]: "Danh mục sản phẩm",
};

// Single source of truth for breadcrumb labels: reuse the exact Vietnamese
// labels already defined in navigationItems instead of guessing them from
// the URL slug.
const PATH_LABELS: Record<string, string> = Object.fromEntries(
  navigationItems.map((item) => [item.path, item.label]),
);
Object.assign(PATH_LABELS, EXTRA_PATH_LABELS);

// First path segment for every role-prefixed route (see ROUTES.ADMIN/MANAGER/STAFF/BAKERSTAFF
// in config/routes.ts) — dropped from the breadcrumb, it's just a URL namespace, not a page.
const ROLE_SEGMENTS = new Set(["admin", "manager", "staff", "bakerstaff"]);

// URL namespace segments that aren't pages themselves (no PATH_LABELS entry, nothing
// to link to) — dropped from the breadcrumb wherever they appear, not just at index 0.
const NON_PAGE_SEGMENTS = new Set(["recommendations"]);

// Action segments that end many routes (`/<entity>/:id/edit`, `/<entity>/create`).
const SEGMENT_LABELS: Record<string, string> = {
  edit: "Chỉnh sửa",
  create: "Tạo mới",
};

function toLabel(segment: string) {
  if (/^[0-9a-f-]{8,}$/i.test(segment)) return "Chi tiết";
  if (SEGMENT_LABELS[segment]) return SEGMENT_LABELS[segment];
  return segment
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export function Breadcrumbs() {
  const { pathname } = useLocation();
  const { user } = useAuth();
  const dynamicLabels = useBreadcrumbStore((state) => state.labels);
  const segments = pathname.split("/").filter(Boolean);

  if (segments.length === 0) return null;

  const dashboardPath = user ? dashboardPathForRole(user.role) : ROUTES.dashboard;
  // On the dashboard itself (role-prefixed or legacy /dashboard), show just the root crumb.
  const isDashboardPage = segments[segments.length - 1] === "dashboard";

  // Index of the last segment that actually renders as a crumb (role segment is
  // dropped — it's a URL namespace, not a page), so we know which one is "last"
  // for styling/lookup even though its array index isn't segments.length - 1.
  const visibleIndexes = segments
    .map((_, index) => index)
    .filter((index) => !(index === 0 && ROLE_SEGMENTS.has(segments[0])))
    .filter((index) => !NON_PAGE_SEGMENTS.has(segments[index]));
  const lastVisibleIndex = visibleIndexes[visibleIndexes.length - 1];

  return (
    <Breadcrumb>
      <BreadcrumbList>
        <BreadcrumbItem>
          <BreadcrumbLink asChild>
            <Link to={dashboardPath}>Bảng điều khiển</Link>
          </BreadcrumbLink>
        </BreadcrumbItem>
        {!isDashboardPage &&
          visibleIndexes.map((index) => {
            const segment = segments[index];
            // Path kept from the full segment list (including any dropped role
            // segment) so the link target still points at the real URL.
            const path = "/" + segments.slice(0, index + 1).join("/");
            const isLast = index === lastVisibleIndex;
            // Looked up by full path first (e.g. "Đơn hàng" for /staff/orders,
            // whether it's the last crumb or an intermediate one); falls back to
            // a plain capitalized slug only when no known route matches.
            // A page-registered label (e.g. the recipe title for /bakerstaff/recipes/:id) wins.
            const label = dynamicLabels[path] || PATH_LABELS[path] || toLabel(segment);
            return (
              <span key={path} className="flex items-center gap-1.5 sm:gap-2.5">
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  {isLast ? (
                    <BreadcrumbPage className="max-w-[16rem] truncate" title={label}>{label}</BreadcrumbPage>
                  ) : (
                    <BreadcrumbLink asChild>
                      <Link to={path} className="max-w-[16rem] truncate" title={label}>{label}</Link>
                    </BreadcrumbLink>
                  )}
                </BreadcrumbItem>
              </span>
            );
          })}
      </BreadcrumbList>
    </Breadcrumb>
  );
}
