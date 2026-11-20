import { useEffect, useState } from "react";
import { Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { RecipeCard } from "@/components/common/RecipeCard";
import { recommendationApiService } from "@/services/recommendationApiService";
import { recipeCategoryService } from "@/services/recipeCategoryService";
import { mapApiRecipeToCard } from "@/lib/recipeAdapters";
import type { RecipeRecommendationItem } from "@/types";

const RECOMMENDATION_COUNT = 10;

export function RecommendedRecipes() {
  const [items, setItems] = useState<RecipeRecommendationItem[]>([]);
  const [categoryNames, setCategoryNames] = useState<Map<string, string>>(new Map());
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      recommendationApiService.getRecommendations(RECOMMENDATION_COUNT),
      recipeCategoryService.list(undefined, { size: 100 }),
    ])
      .then(([recommendation, categoryPage]) => {
        if (cancelled) return;
        setItems(recommendation.recipes);
        setCategoryNames(new Map(categoryPage.content.map((category) => [category.id, category.name])));
      })
      .catch(() => {
        // Recommendations are a bonus section — if they fail to load, just
        // hide the section instead of showing an error above the main list.
        if (!cancelled) setItems([]);
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!isLoading && items.length === 0) return null;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2">
        <Sparkles className="h-5 w-5 text-primary" />
        <h2 className="text-lg font-semibold">Gợi ý cho bạn</h2>
      </div>

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="aspect-4/5 animate-pulse rounded-xl bg-muted" />
          ))}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {items.map((item) => (
            <div key={item.recipe.id} className="flex flex-col gap-2">
              <RecipeCard recipe={mapApiRecipeToCard(item.recipe, categoryNames.get(item.recipe.categoryId ?? ""))} />
              {item.reasons.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {item.reasons.map((reason) => (
                    <Badge key={reason} variant="secondary" className="text-xs">
                      {reason}
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
