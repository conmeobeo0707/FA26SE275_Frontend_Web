import { useEffect, useState } from "react";
import { Star } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/common/PageHeader";
import { useAuth } from "@/hooks/useAuth";
import { recipeApiService } from "@/services/recipeApiService";
import { recipeRatingService } from "@/services/recipeRatingService";
import { RATING_STAR_CLASS } from "@/lib/statusStyles";
import type { ApiRecipe } from "@/types";

interface RatingSummary {
  average: number;
  count: number;
  distribution: Record<1 | 2 | 3 | 4 | 5, number>;
}

// recipeRatingService only exposes raw per-user scores — this summarizes
// whatever page comes back (default size below) rather than every score, so
// the average/breakdown are approximate for recipes with very many ratings.
const RATING_SAMPLE_SIZE = 200;

export default function RatingOverview() {
  const { user } = useAuth();
  const [recipes, setRecipes] = useState<ApiRecipe[]>([]);
  const [ratings, setRatings] = useState<Record<string, RatingSummary>>({});
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;

    recipeApiService
      .search({ userId: user.id, size: 100 })
      .then(async ({ content: ownRecipes }) => {
        if (cancelled) return;
        setRecipes(ownRecipes);
        const entries = await Promise.all(
          ownRecipes.map(async (recipe) => {
            const page = await recipeRatingService.listByRecipe(recipe.id, undefined, { size: RATING_SAMPLE_SIZE });
            if (page.content.length === 0) return [recipe.id, null] as const;
            const distribution: RatingSummary["distribution"] = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
            let total = 0;
            for (const { score } of page.content) {
              total += score;
              const bucket = Math.min(5, Math.max(1, Math.round(score))) as 1 | 2 | 3 | 4 | 5;
              distribution[bucket] += 1;
            }
            const summary: RatingSummary = {
              average: total / page.content.length,
              count: page.totalElements,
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
      });

    return () => {
      cancelled = true;
    };
  }, [user]);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Tổng quan đánh giá" description="Xem điểm đánh giá trung bình và phân bố đánh giá theo từng công thức." />
      {error && <p className="text-sm text-destructive">{error}</p>}
      <div className="grid gap-4 sm:grid-cols-2">
        {recipes.map((recipe) => {
          const rating = ratings[recipe.id];
          return (
            <Card key={recipe.id}>
              <CardHeader>
                <CardTitle className="text-base">{recipe.title}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="flex items-center gap-2">
                  <Star className={`h-4 w-4 ${RATING_STAR_CLASS}`} />
                  {rating ? (
                    <>
                      <span className="text-lg font-semibold">{rating.average.toFixed(1)}</span>
                      <span className="text-sm text-muted-foreground">({rating.count} đánh giá)</span>
                    </>
                  ) : (
                    <span className="text-sm text-muted-foreground">Chưa có đánh giá nào</span>
                  )}
                </div>
                {rating &&
                  ([5, 4, 3, 2, 1] as const).map((star) => (
                    <div key={star} className="flex items-center gap-2 text-xs text-muted-foreground">
                      <span className="w-3">{star}</span>
                      <div className="h-1.5 flex-1 rounded-full bg-muted">
                        <div
                          className="h-1.5 rounded-full bg-amber-400"
                          style={{ width: `${(rating.distribution[star] / rating.count) * 100}%` }}
                        />
                      </div>
                      <span className="w-8 text-right">{rating.distribution[star]}</span>
                    </div>
                  ))}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
