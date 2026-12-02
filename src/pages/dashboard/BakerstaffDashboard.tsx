import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/hooks/useAuth";
import { recipeApiService } from "@/services/recipeApiService";
import { fetchAllPages } from "@/services/pageParams";
import type { ApiRecipeStatus, ApiRecipeSummary } from "@/types";

const RECIPE_STATUS_LABEL: Record<ApiRecipeStatus, string> = {
  PUBLISHED: "đã xuất bản",
  DRAFT: "bản nháp",
  HIDDEN: "đã ẩn",
  PERSONAL: "cá nhân",
};

export function BakerstaffDashboard() {
  const { user } = useAuth();
  const [recipes, setRecipes] = useState<ApiRecipeSummary[]>([]);

  useEffect(() => {
    if (!user) return;
    fetchAllPages((params) => recipeApiService.search({ userId: user.id, ...params })).then(setRecipes);
  }, [user]);

  const published = recipes.filter((recipe) => recipe.recipeStatus === "PUBLISHED").length;
  const pendingVideos = recipes.filter((recipe) => !recipe.videoUrl).length;
  const totalViews = recipes.reduce((sum, recipe) => sum + (recipe.viewCount ?? 0), 0);
  const totalBookmarks = recipes.reduce((sum, recipe) => sum + (recipe.bookmarkCount ?? 0), 0);

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-5">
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
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-muted-foreground">Lượt xem</p>
            <p className="mt-1 text-2xl font-semibold">{totalViews}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-medium text-muted-foreground">Lượt lưu</p>
            <p className="mt-1 text-2xl font-semibold">{totalBookmarks}</p>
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
                {RECIPE_STATUS_LABEL[recipe.recipeStatus ?? "DRAFT"] ?? "bản nháp"}
              </Badge>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
