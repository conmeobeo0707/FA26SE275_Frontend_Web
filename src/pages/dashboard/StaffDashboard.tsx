import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatCard } from "@/components/common/StatCard";
import { mockStaffDashboard } from "@/mockdata/dashboard";

export function StaffDashboard() {
  const { stats, recentSupportRequests, moderationQueue } = mockStaffDashboard;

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
            <CardTitle className="text-base">Recent support requests</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {recentSupportRequests.map((request) => (
              <div key={request.id} className="flex items-center justify-between gap-3 rounded-lg border p-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{request.user}</p>
                  <p className="truncate text-xs text-muted-foreground">{request.topic}</p>
                </div>
                <Badge variant="secondary" className="capitalize">
                  {request.status}
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Moderation queue</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {moderationQueue.map((item) => (
              <div key={item.id} className="rounded-lg border p-3">
                <p className="text-sm font-medium">{item.item}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Flagged by {item.flaggedBy} — {item.reason}
                </p>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
