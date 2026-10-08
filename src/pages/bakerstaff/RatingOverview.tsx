import { useEffect, useState } from "react";
import { Star } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/common/PageHeader";
import { useAuth } from "@/hooks/useAuth";
import { bakerstaffService } from "@/services/bakerstaffService";
import type { Rating, Recipe } from "@/types";

export default function RatingOverview() {
  const { user } = useAuth();
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [ratings, setRatings] = useState<Record<string, Rating>>({});

  useEffect(() => {
    if (!user) return;
    bakerstaffService.listRecipes(user.id).then(async (ownRecipes) => {
      setRecipes(ownRecipes);
      const entries = await Promise.all(
        ownRecipes.map(async (recipe) => [recipe.id, await bakerstaffService.getRating(recipe.id)] as const),
      );
      setRatings(Object.fromEntries(entries.filter(([, rating]) => rating)) as Record<string, Rating>);
    });
  }, [user]);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Rating Overview" description="See the average rating and rating breakdown per recipe." />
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
                  <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                  <span className="text-lg font-semibold">{(rating?.average ?? recipe.rating).toFixed(1)}</span>
                  <span className="text-sm text-muted-foreground">({rating?.count ?? recipe.reviewCount} reviews)</span>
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
