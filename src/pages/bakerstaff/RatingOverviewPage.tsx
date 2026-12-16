import { useEffect, useState } from "react";
import { Star, MessageSquareOff } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { PageHeader } from "@/components/common/PageHeader";
import { RecipeCoverImage } from "@/components/common/RecipeCoverImage";
import { useAuth } from "@/hooks/useAuth";
import { recipeApiService } from "@/services/recipeApiService";
import { recipeRatingService } from "@/services/recipeRatingService";
import { fetchAllPages } from "@/services/pageParams";
import { RATING_STAR_CLASS } from "@/lib/statusStyles";
import type { ApiRecipeSummary } from "@/types";

interface RatingSummary {
  average: number;
  count: number;
  distribution: Record<1 | 2 | 3 | 4 | 5, number>;
}

// `average`/`count` come straight from the recipe's server-computed `averageRating`/`ratingCount`
// (source of truth). recipeRatingService only exposes raw per-user scores, so every rating is still
// fetched (paginated in full, not just a sample) to draw the 1-5 star distribution breakdown.

function StarRow({ value }: { value: number }) {
  return (
    <div className="flex items-center gap-0.5" aria-hidden>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          className={`h-4 w-4 ${value >= i - 0.25 ? RATING_STAR_CLASS : "text-muted-foreground/30"}`}
        />
      ))}
    </div>
  );
}

export default function RatingOverviewPage() {
  const { user } = useAuth();
  const [recipes, setRecipes] = useState<ApiRecipeSummary[]>([]);
  const [ratings, setRatings] = useState<Record<string, RatingSummary>>({});
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    setIsLoading(true);

    fetchAllPages((params) => recipeApiService.search({ userId: user.id, ...params }))
      .then(async (ownRecipes) => {
        if (cancelled) return;
        setRecipes(ownRecipes);
        const entries = await Promise.all(
          ownRecipes.map(async (recipe) => {
            if (!recipe.ratingCount) return [recipe.id, null] as const;
            const allRatings = await fetchAllPages((params) => recipeRatingService.listByRecipe(recipe.id, undefined, params));
            const distribution: RatingSummary["distribution"] = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
            for (const { score } of allRatings) {
              const bucket = Math.min(5, Math.max(1, Math.round(score))) as 1 | 2 | 3 | 4 | 5;
              distribution[bucket] += 1;
            }
            const summary: RatingSummary = {
              average: recipe.averageRating ?? 0,
              count: recipe.ratingCount,
              distribution,
            };
            return [recipe.id, summary] as const;
          }),
        );
        if (cancelled) return;
        setRatings(
          Object.fromEntries(entries.filter(([, summary]) => summary !== null)) as Record<string, RatingSummary>,
        );
      })
      .catch(() => {
        if (!cancelled) setError("Không thể tải đánh giá. Vui lòng thử lại.");
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [user]);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Tổng quan đánh giá" description="Xem điểm đánh giá trung bình và phân bố đánh giá theo từng công thức." />
      {error && (
        <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {error}
        </p>
      )}
      <div className="grid gap-4 lg:grid-cols-2">
        {isLoading &&
          Array.from({ length: 4 }).map((_, i) => (
            <Card key={i} className="overflow-hidden">
              <CardContent className="flex gap-4 p-4">
                <Skeleton className="h-24 w-24 shrink-0 rounded-lg" />
                <div className="flex-1 space-y-3">
                  <Skeleton className="h-5 w-48" />
                  <Skeleton className="h-8 w-32" />
                  {Array.from({ length: 5 }).map((__, star) => (
                    <div key={star} className="flex items-center gap-2">
                      <Skeleton className="h-3 w-3" />
                      <Skeleton className="h-2 flex-1 rounded-full" />
                      <Skeleton className="h-3 w-8" />
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}

        {!isLoading && recipes.length === 0 && !error && (
          <div className="col-span-full flex flex-col items-center gap-2 rounded-xl border border-dashed py-16 text-center text-muted-foreground">
            <Star className="h-8 w-8" />
            <p className="text-sm">Bạn chưa có công thức nào để hiển thị đánh giá.</p>
          </div>
        )}

        {!isLoading &&
          recipes.map((recipe) => {
            const rating = ratings[recipe.id];
            return (
              <Card key={recipe.id} className="overflow-hidden transition-shadow hover:shadow-md">
                <CardContent className="flex gap-4 p-4">
                  <RecipeCoverImage
                    src={recipe.imageUrls?.[0]}
                    alt={recipe.title}
                    label=""
                    className="h-24 w-24 shrink-0 rounded-lg object-cover"
                  />
                  <div className="min-w-0 flex-1 space-y-3">
                    <h2 className="truncate text-base font-semibold" title={recipe.title}>
                      {recipe.title}
                    </h2>
                    {rating ? (
                      <>
                        <div className="flex items-center gap-3">
                          <span className="text-3xl font-bold leading-none">{rating.average.toFixed(1)}</span>
                          <div className="space-y-1">
                            <StarRow value={rating.average} />
                            <p className="text-xs text-muted-foreground">{rating.count} đánh giá</p>
                          </div>
                        </div>
                        <div className="space-y-1.5">
                          {([5, 4, 3, 2, 1] as const).map((star) => {
                            const pct = (rating.distribution[star] / rating.count) * 100;
                            return (
                              <div key={star} className="flex items-center gap-2 text-xs text-muted-foreground">
                                <span className="flex w-6 items-center gap-0.5">
                                  {star}
                                  <Star className={`h-3 w-3 ${RATING_STAR_CLASS}`} />
                                </span>
                                <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                                  <div className="h-full rounded-full bg-warning transition-all" style={{ width: `${pct}%` }} />
                                </div>
                                <span className="w-8 text-right tabular-nums">{rating.distribution[star]}</span>
                              </div>
                            );
                          })}
                        </div>
                      </>
                    ) : (
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <MessageSquareOff className="h-4 w-4" />
                        Chưa có đánh giá nào
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
      </div>
    </div>
  );
}
