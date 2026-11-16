import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatCard } from "@/components/common/StatCard";
import { mockAdminDashboard } from "@/mockdata/dashboard";

export function AdminDashboard() {
  const { stats, recentReports, recentUsers, aiModerationOverview } = mockAdminDashboard;

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <StatCard key={stat.label} {...stat} />
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Báo cáo gần đây</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {recentReports.map((report) => (
              <div key={report.id} className="flex items-center justify-between gap-3 rounded-lg border p-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{report.subject}</p>
                  <p className="truncate text-xs text-muted-foreground">{report.reason}</p>
                </div>
                <Badge variant={report.status === "pending" ? "secondary" : "outline"}>{report.status}</Badge>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Tài khoản gần đây</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {recentUsers.map((user) => (
              <div key={user.id} className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{user.name}</p>
                  <p className="text-xs text-muted-foreground">{user.joinedAt}</p>
                </div>
                <Badge variant="outline" className="capitalize">
                  {user.role}
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Tổng quan kiểm duyệt AI</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {aiModerationOverview.map((entry) => (
            <div key={entry.id} className="flex items-center justify-between gap-3 rounded-lg border p-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{entry.item}</p>
                <p className="text-xs text-muted-foreground">{entry.action}</p>
              </div>
              <Badge variant="outline">Độ tin cậy {Math.round(entry.confidence * 100)}%</Badge>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
