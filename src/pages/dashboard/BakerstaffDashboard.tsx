import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { BookOpen, Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ROUTES } from "@/config/routes";
import { useAuth } from "@/hooks/useAuth";
import { getRecipeErrorMessage } from "@/lib/apiError";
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
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const reload = useCallback(() => setReloadKey((k) => k + 1), []);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    setIsLoading(true);
    setError(null);
    fetchAllPages((params) => recipeApiService.search({ userId: user.id, ...params }))
      .then((data) => {
        if (!cancelled) setRecipes(data);
      })
      .catch((err) => {
        if (!cancelled) setError(getRecipeErrorMessage(err, "Không thể tải công thức của bạn. Vui lòng thử lại."));
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [user, reloadKey]);

  if (isLoading) return <BakerstaffDashboardSkeleton />;

  if (error) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
          <p className="text-sm text-destructive" role="alert">{error}</p>
          <Button variant="outline" onClick={reload}>Thử lại</Button>
        </CardContent>
      </Card>
    );
  }

  // TODO(BE): these totals are computed from the full recipe list on the client; switch to a
  // BE summary endpoint once one exists (stat cards should not aggregate list data).
  const published = recipes.filter((recipe) => recipe.recipeStatus === "PUBLISHED").length;
  const pendingVideos = recipes.filter((recipe) => !recipe.videoUrl).length;
  const totalViews = recipes.reduce((sum, recipe) => sum + (recipe.viewCount ?? 0), 0);
  const totalBookmarks = recipes.reduce((sum, recipe) => sum + (recipe.bookmarkCount ?? 0), 0);

  const stats = [
    { label: "Công thức", value: recipes.length },
    { label: "Đã xuất bản", value: published },
    { label: "Video đang chờ", value: pendingVideos },
    { label: "Lượt xem", value: totalViews },
    { label: "Lượt lưu", value: totalBookmarks },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {stats.map((stat) => (
          <Card key={stat.label}>
            <CardContent className="p-4">
              <p className="text-xs font-medium text-muted-foreground">{stat.label}</p>
              <p className="mt-1 text-2xl font-semibold">{stat.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Công thức của bạn</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {recipes.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-8 text-center">
              <span className="flex size-12 items-center justify-center rounded-xl bg-muted text-muted-foreground">
                <BookOpen className="size-6" aria-hidden="true" />
              </span>
              <div>
                <p className="font-medium">Bạn chưa có công thức nào</p>
                <p className="mt-1 text-sm text-muted-foreground">Tạo công thức đầu tiên để bắt đầu chia sẻ với khách hàng.</p>
              </div>
              <Button asChild>
                <Link to={ROUTES.BAKERSTAFF.recipeCreate}>
                  <Plus className="size-4" /> Tạo công thức
                </Link>
              </Button>
            </div>
          ) : (
            recipes.map((recipe) => (
              <div key={recipe.id} className="flex items-center justify-between gap-3 rounded-lg border p-3">
                <p className="min-w-0 truncate text-sm font-medium">{recipe.title}</p>
                <Badge variant={recipe.recipeStatus === "PUBLISHED" ? "default" : "outline"} className="capitalize">
                  {RECIPE_STATUS_LABEL[recipe.recipeStatus ?? "DRAFT"] ?? "bản nháp"}
                </Badge>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function BakerstaffDashboardSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true" aria-label="Đang tải">
      <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {Array.from({ length: 5 }).map((_, i) => (
          <Card key={i}>
            <CardContent className="p-4">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="mt-2 h-8 w-12" />
            </CardContent>
          </Card>
        ))}
      </div>
      <Card>
        <CardHeader>
          <Skeleton className="h-5 w-40" />
        </CardHeader>
        <CardContent className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-12 w-full rounded-lg" />
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
