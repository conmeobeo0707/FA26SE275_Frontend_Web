import { Link } from "react-router-dom";
import { CookingPot } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/config/routes";

export default function NotFound() {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center gap-4 px-4 text-center">
      <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
        <CookingPot className="h-8 w-8" />
      </span>
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">404 — Page not found</h1>
        <p className="mt-2 text-muted-foreground">We couldn&apos;t find the page you were looking for.</p>
      </div>
      <Button asChild>
        <Link to={ROUTES.home}>Back to home</Link>
      </Button>
    </div>
  );
}
