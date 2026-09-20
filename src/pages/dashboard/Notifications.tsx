import { Bell, CheckCheck, ShieldAlert, Info } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { PageHeader } from "@/components/common/PageHeader";
import { cn } from "@/lib/utils";
import { mockNotifications } from "@/mockdata/notifications";
import type { NotificationType } from "@/types";

const ICONS: Record<NotificationType, typeof Bell> = {
  info: Info,
  success: CheckCheck,
  warning: ShieldAlert,
  report: ShieldAlert,
};

export default function Notifications() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Notifications" description="Stay up to date with activity on your account." />
      <Card>
        <CardContent className="divide-y p-0">
          {mockNotifications.map((notification) => {
            const Icon = ICONS[notification.type];
            return (
              <div key={notification.id} className={cn("flex items-start gap-3 p-4", !notification.read && "bg-primary/5")}>
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground">
                  <Icon className="h-4.5 w-4.5" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium">{notification.title}</p>
                    {!notification.read && (
                      <Badge variant="secondary" className="h-4 px-1.5 text-[10px]">
                        New
                      </Badge>
                    )}
                  </div>
                  <p className="mt-0.5 text-sm text-muted-foreground">{notification.message}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {new Date(notification.createdAt).toLocaleString()}
                  </p>
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
}
