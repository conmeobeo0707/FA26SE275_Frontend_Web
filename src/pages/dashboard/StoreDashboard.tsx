import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatCard } from "@/components/common/StatCard";
import { mockStoreDashboard } from "@/mockdata/dashboard";

export function StoreDashboard() {
  const { stats, campaignPerformance, popularIngredients } = mockStoreDashboard;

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
            <CardTitle className="text-base">Hiệu suất chiến dịch</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {campaignPerformance.map((campaign) => (
              <div key={campaign.id} className="flex items-center justify-between gap-3 rounded-lg border p-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{campaign.name}</p>
                  <p className="text-xs text-muted-foreground">
                    Lượt tiếp cận {campaign.reach} · CTR {campaign.ctr}
                  </p>
                </div>
                <Badge variant={campaign.status === "active" ? "default" : "outline"}>{campaign.status}</Badge>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Nguyên liệu phổ biến</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {popularIngredients.map((ingredient) => (
              <div key={ingredient.id} className="flex items-center justify-between">
                <p className="text-sm font-medium">{ingredient.name}</p>
                <span className="text-xs font-medium text-emerald-600">{ingredient.trend}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <Card className="border-dashed">
        <CardHeader>
          <CardTitle className="text-base">Dự báo nhu cầu AI</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Biểu đồ dự báo sẽ hiển thị tại đây khi dịch vụ dự báo nhu cầu bằng AI được kết nối.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
