import { Link, useLocation } from "react-router-dom";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";

function toLabel(segment: string) {
  if (/^[0-9a-f-]{8,}$/i.test(segment)) return "Chi tiết";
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
            <Link to="/dashboard">Bảng điều khiển</Link>
          </BreadcrumbLink>
        </BreadcrumbItem>
        {segments
          .filter((segment) => segment !== "dashboard")
          .map((segment, index, arr) => {
            const path = "/" + segments.slice(0, segments.indexOf(segment) + 1).join("/");
            const isLast = index === arr.length - 1;
            return (
              <span key={path} className="flex items-center gap-1.5 sm:gap-2.5">
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  {isLast ? (
                    <BreadcrumbPage>{toLabel(segment)}</BreadcrumbPage>
                  ) : (
                    <BreadcrumbLink asChild>
                      <Link to={path}>{toLabel(segment)}</Link>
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
