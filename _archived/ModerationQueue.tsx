import { Card, CardContent } from "@/components/ui/card";
import { PageHeader } from "@/components/common/PageHeader";
import { mockStaffDashboard } from "@/mockdata/dashboard";

export default function ModerationQueue() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Moderation Queue"
        description="AI-flagged and user-reported content awaiting staff review."
      />
      <div className="space-y-3">
        {mockStaffDashboard.moderationQueue.map((item) => (
          <Card key={item.id}>
            <CardContent className="flex flex-col gap-1 py-4">
              <p className="text-sm font-medium">{item.item}</p>
              <p className="text-xs text-muted-foreground">
                Flagged by {item.flaggedBy} — {item.reason}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
