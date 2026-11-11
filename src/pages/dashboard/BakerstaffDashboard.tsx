import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/hooks/useAuth";
import { recipeApiService } from "@/services/recipeApiService";
import type { ApiRecipe } from "@/types";

export function BakerstaffDashboard() {
  const { user } = useAuth();
  const [recipes, setRecipes] = useState<ApiRecipe[]>([]);

  useEffect(() => {
    if (!user) return;
    recipeApiService.search({ userId: user.id, size: 100 }).then(({ content }) => setRecipes(content));
  }, [user]);

  const published = recipes.filter((recipe) => recipe.recipeStatus === "PUBLISHED").length;
  // AI video generation has no backend endpoint yet (still a bakerstaffService
  // mock) — "pending" here just means no video has been attached at all.
  const pendingVideos = recipes.filter((recipe) => !recipe.videoUrl).length;

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-muted-foreground">Công thức</p>
            <p className="mt-1 text-2xl font-semibold">{recipes.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-muted-foreground">Đã xuất bản</p>
            <p className="mt-1 text-2xl font-semibold">{published}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-muted-foreground">Video đang chờ</p>
            <p className="mt-1 text-2xl font-semibold">{pendingVideos}</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Công thức của bạn</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {recipes.map((recipe) => (
            <div key={recipe.id} className="flex items-center justify-between gap-3 rounded-lg border p-3">
              <p className="min-w-0 truncate text-sm font-medium">{recipe.title}</p>
              <Badge variant={recipe.recipeStatus === "PUBLISHED" ? "default" : "outline"} className="capitalize">
                {recipe.recipeStatus?.toLowerCase() === "published" ? "đã xuất bản" : "bản nháp"}
              </Badge>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
