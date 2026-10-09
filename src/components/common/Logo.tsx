import { cn } from "@/lib/utils";
import logo from "@/assets/logo.png";

export function Logo({ className }: { className?: string }) {
  return (
    <div className={cn("flex items-center gap-2 font-semibold", className)}>
      <span className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-lg">
        <img src={logo} alt="CrumbTrail logo" className="h-full w-full object-cover" />
      </span>
      <span className="text-lg tracking-tight">CrumbTrail</span>
    </div>
  );
}
