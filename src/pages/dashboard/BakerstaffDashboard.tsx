import { useEffect, useState } from "react";
import { Star } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/hooks/useAuth";
import { bakerstaffService } from "@/services/bakerstaffService";
import type { Recipe } from "@/types";

export function BakerstaffDashboard() {
  const { user } = useAuth();
  const [recipes, setRecipes] = useState<Recipe[]>([]);

  useEffect(() => {
    if (!user) return;
    bakerstaffService.listRecipes(user.id).then(setRecipes);
  }, [user]);

  const published = recipes.filter((recipe) => recipe.status === "published").length;
  const pendingVideos = recipes.filter((recipe) => recipe.videoStatus === "not_generated" || recipe.videoStatus === "failed").length;

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-muted-foreground">Recipes</p>
            <p className="mt-1 text-2xl font-semibold">{recipes.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-muted-foreground">Published</p>
            <p className="mt-1 text-2xl font-semibold">{published}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-muted-foreground">Videos pending</p>
            <p className="mt-1 text-2xl font-semibold">{pendingVideos}</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Your recipes</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {recipes.map((recipe) => (
            <div key={recipe.id} className="flex items-center justify-between gap-3 rounded-lg border p-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{recipe.title}</p>
                <p className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Star className="h-3 w-3 fill-amber-400 text-amber-400" /> {recipe.rating.toFixed(1)} ({recipe.reviewCount})
                </p>
              </div>
              <Badge variant={recipe.status === "published" ? "default" : "outline"} className="capitalize">
                {recipe.status}
              </Badge>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
