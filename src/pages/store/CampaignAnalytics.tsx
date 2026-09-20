import { BarChart3 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/common/PageHeader";
import { StatCard } from "@/components/common/StatCard";
import { mockStoreDashboard } from "@/mockdata/dashboard";

export default function CampaignAnalytics() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Campaign Analytics" description="Performance reports for your finished and active campaigns." />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {mockStoreDashboard.stats.map((stat) => (
          <StatCard key={stat.label} {...stat} />
        ))}
      </div>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <BarChart3 className="h-4.5 w-4.5" />
            Detailed reports
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Charts and exportable reports will appear here once the analytics API is connected.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
