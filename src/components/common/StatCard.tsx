import { ArrowDown, ArrowUp } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { TREND_TONE_CLASS } from "@/lib/statusStyles";
import { cn } from "@/lib/utils";
import type { DashboardStat } from "@/types";

interface StatCardProps extends DashboardStat {
  /** Shows a skeleton in place of the value (and description) while the figure loads. */
  isLoading?: boolean;
  /** E.g. `TREND_TONE_CLASS.up` for money in, `.down` for money out. */
  valueClassName?: string;
}

export function StatCard({ label, value, icon: Icon, description, trend, isLoading = false, valueClassName }: StatCardProps) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">{label}</CardTitle>
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <Icon className="h-4 w-4" />
        </span>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="flex flex-col gap-2">
            <Skeleton className="h-8 w-32" />
            {description && <Skeleton className="h-3 w-40" />}
          </div>
        ) : (
          <>
            <div className={cn("text-2xl font-semibold", valueClassName)}>{value}</div>
            {description && <p className="mt-1 text-xs text-muted-foreground">{description}</p>}
          </>
        )}
        {!isLoading && trend && (
          <p
            className={cn(
              "mt-1 flex items-center gap-1 text-xs font-medium",
              trend.direction === "up"
                ? TREND_TONE_CLASS.up
                : trend.direction === "down"
                  ? TREND_TONE_CLASS.down
                  : "text-muted-foreground",
            )}
          >
            {trend.direction === "up" ? (
              <ArrowUp className="size-3 shrink-0" aria-hidden="true" />
            ) : trend.direction === "down" ? (
              <ArrowDown className="size-3 shrink-0" aria-hidden="true" />
            ) : null}
            {trend.value}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
