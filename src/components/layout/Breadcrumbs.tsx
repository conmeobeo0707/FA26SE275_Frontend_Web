import { Link, useLocation } from "react-router-dom";
import { ROUTES } from "@/config/routes";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";

function toLabel(segment: string, pathname: string) {
  if (pathname === ROUTES.MANAGER.productCreate && segment === "create") return "Tạo sản phẩm";
  if (/^\/manager\/products\/[^/]+\/edit$/.test(pathname) && segment === "edit") return "Chỉnh sửa sản phẩm";
  if (/^[0-9a-f-]{8,}$/i.test(segment)) return "Details";
  return segment
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export function Breadcrumbs() {
  const { pathname } = useLocation();
  const segments = pathname.split("/").filter(Boolean);

  if (segments.length === 0) return null;

  return (
    <Breadcrumb>
      <BreadcrumbList>
        <BreadcrumbItem>
          <BreadcrumbLink asChild>
            <Link to="/dashboard">Dashboard</Link>
          </BreadcrumbLink>
        </BreadcrumbItem>
        {segments
          .filter((segment, index) => segment !== "dashboard" && !(/^\/manager\/products\/[^/]+\/edit$/.test(pathname) && index === 2))
          .map((segment, index, arr) => {
            const path = "/" + segments.slice(0, segments.indexOf(segment) + 1).join("/");
            const isLast = index === arr.length - 1;
            return (
              <span key={path} className="flex items-center gap-1.5 sm:gap-2.5">
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  {isLast ? (
                    <BreadcrumbPage>{toLabel(segment, pathname)}</BreadcrumbPage>
                  ) : (
                    <BreadcrumbLink asChild>
                      <Link to={path}>{toLabel(segment, pathname)}</Link>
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
