import { Link } from "react-router-dom";
import { ShieldX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { ROUTES } from "@/config/routes";

export default function Unauthorized() {
  const { isAuthenticated } = useAuth();

  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center gap-4 px-4 text-center">
      <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
        <ShieldX className="h-8 w-8" />
      </span>
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Access denied</h1>
        <p className="mt-2 text-muted-foreground">You don&apos;t have permission to view this page.</p>
      </div>
      <Button asChild>
        <Link to={isAuthenticated ? ROUTES.dashboard : ROUTES.home}>
          {isAuthenticated ? "Back to dashboard" : "Back to home"}
        </Link>
      </Button>
    </div>
  );
}
