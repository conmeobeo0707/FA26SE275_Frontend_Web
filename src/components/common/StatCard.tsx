import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { DashboardStat } from "@/types";

export function StatCard({ label, value, icon: Icon, description, trend }: DashboardStat) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">{label}</CardTitle>
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <Icon className="h-4.5 w-4.5" />
        </span>
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-semibold">{value}</div>
        {description && <p className="mt-1 text-xs text-muted-foreground">{description}</p>}
        {trend && (
          <p
            className={
              "mt-1 text-xs font-medium " +
              (trend.direction === "up"
                ? "text-emerald-600"
                : trend.direction === "down"
                  ? "text-red-600"
                  : "text-muted-foreground")
            }
          >
            {trend.value}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
