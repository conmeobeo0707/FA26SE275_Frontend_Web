import { ChefHat } from "lucide-react";
import { cn } from "@/lib/utils";

export function Logo({ className }: { className?: string }) {
  return (
    <div className={cn("flex items-center gap-2 font-semibold", className)}>
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
        <ChefHat className="h-4.5 w-4.5" />
      </span>
      <span className="text-lg tracking-tight">CrumbTrail</span>
    </div>
  );
}
