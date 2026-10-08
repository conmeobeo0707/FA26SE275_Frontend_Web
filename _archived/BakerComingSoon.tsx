import { ChefHat } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

/**
 * Bakers use the mobile app. On web they only see this placeholder
 * after logging in.
 */
export function BakerComingSoon() {
  return (
    <Card className="border-dashed">
      <CardContent className="flex flex-col items-center justify-center gap-3 py-16 text-center">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
          <ChefHat className="h-6 w-6" />
        </span>
        <div>
          <p className="font-medium">Baker experience is coming soon</p>
          <p className="mt-1 max-w-sm text-sm text-muted-foreground">
            Baker features are available on the mobile app for now. The web experience will follow.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
