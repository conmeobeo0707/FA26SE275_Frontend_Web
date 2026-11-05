import type { ComponentType, ReactNode } from "react";
import { Construction } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { PageHeader } from "./PageHeader";

interface PlaceholderPageProps {
  title: string;
  description?: string;
  icon?: ComponentType<{ className?: string }>;
  actions?: ReactNode;
  children?: ReactNode;
}

/**
 * Generic shell for feature pages that don't have real business logic yet.
 * Gives the routing architecture something real to render while backend
 * integration is pending, without hardcoding a one-off layout per page.
 */
export function PlaceholderPage({ title, description, icon: Icon = Construction, actions, children }: PlaceholderPageProps) {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={title} description={description} actions={actions} />
      {children ?? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center gap-3 py-16 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <Icon className="h-6 w-6" />
            </span>
            <div>
              <p className="font-medium">Chức năng này sẽ sớm ra mắt</p>
              <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                Giao diện đã sẵn sàng và được tích hợp vào hệ thống điều hướng — dữ liệu và thao tác thực tế sẽ được kết
                nối khi API backend sẵn sàng.
              </p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
