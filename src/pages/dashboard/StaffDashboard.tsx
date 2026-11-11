import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatCard } from "@/components/common/StatCard";
import { mockStaffDashboard } from "@/mockdata/dashboard";

export function StaffDashboard() {
  const { stats, recentOrders, lowStockAlerts } = mockStaffDashboard;

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <StatCard key={stat.label} {...stat} />
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Đơn hàng gần đây</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {recentOrders.map((order) => (
              <div key={order.id} className="flex items-center justify-between gap-3 rounded-lg border p-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{order.code}</p>
                  <p className="truncate text-xs text-muted-foreground">{order.customer}</p>
                </div>
                <Badge variant="secondary" className="capitalize">
                  {order.status}
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Cảnh báo sắp hết hàng</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {lowStockAlerts.map((alert) => (
              <div key={alert.id} className="rounded-lg border p-3">
                <p className="text-sm font-medium">{alert.product}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Còn {alert.quantity} — ngưỡng tối thiểu {alert.threshold}
                </p>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
