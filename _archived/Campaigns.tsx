import { Megaphone, PlusCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { PageHeader } from "@/components/common/PageHeader";
import { mockStoreDashboard } from "@/mockdata/dashboard";

export default function Campaigns() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Campaigns"
        description="Create and manage advertising campaigns for your products."
        actions={
          <Button>
            <PlusCircle className="h-4 w-4" />
            New campaign
          </Button>
        }
      />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {mockStoreDashboard.campaignPerformance.map((campaign) => (
          <Card key={campaign.id}>
            <CardContent className="space-y-2 py-4">
              <div className="flex items-center justify-between gap-2">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Megaphone className="h-4.5 w-4.5" />
                </span>
                <Badge variant={campaign.status === "active" ? "default" : "outline"}>{campaign.status}</Badge>
              </div>
              <p className="font-medium">{campaign.name}</p>
              <p className="text-xs text-muted-foreground">
                Reach {campaign.reach} · CTR {campaign.ctr}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
