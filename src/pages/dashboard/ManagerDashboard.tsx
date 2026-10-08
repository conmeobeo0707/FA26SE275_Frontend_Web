import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/hooks/useAuth";
import { StatCard } from "@/components/common/StatCard";
import { mockManagerDashboard } from "@/mockdata/dashboard";

export function ManagerDashboard() {
  const { stats, revenueByMonth, orderSummary, inventorySummary, expenseSummary } = mockManagerDashboard;
  const { user } = useAuth();

  return (
    <div className="flex flex-col gap-6">
      {user?.storeStatus === "pending" && (
        <div role="status" className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-500/40 dark:bg-amber-500/10 dark:text-amber-200">
          <p className="font-medium">Your store is pending review</p>
          <p className="mt-1 opacity-90">
            {user.storeProfile?.name ?? "Your store"} has been submitted. You can explore your dashboard while our team reviews it.
          </p>
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <StatCard key={stat.label} {...stat} />
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Revenue by month</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {revenueByMonth.map((row) => (
              <div key={row.month} className="flex items-center justify-between gap-3 rounded-lg border p-3">
                <p className="text-sm font-medium">{row.month}</p>
                <p className="text-sm font-medium">{row.revenue.toLocaleString()} ₫</p>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Order summary</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {orderSummary.map((row) => (
              <div key={row.status} className="flex items-center justify-between">
                <Badge variant="outline" className="capitalize">
                  {row.status}
                </Badge>
                <span className="text-sm font-medium">{row.count}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Inventory summary</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {inventorySummary.map((row) => (
              <div key={row.category} className="flex items-center justify-between">
                <p className="text-sm font-medium">{row.category}</p>
                <p className="text-xs text-muted-foreground">{row.lowStock} low stock of {row.total}</p>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Expense summary</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {expenseSummary.map((row) => (
              <div key={row.category} className="flex items-center justify-between">
                <p className="text-sm font-medium capitalize">{row.category}</p>
                <p className="text-xs text-muted-foreground">{row.amount.toLocaleString()} ₫</p>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
