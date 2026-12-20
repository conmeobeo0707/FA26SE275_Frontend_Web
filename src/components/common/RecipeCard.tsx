import { Link } from "react-router-dom";
import { Clock, Leaf, Star } from "lucide-react";
import { RecipeCoverImage } from "@/components/common/RecipeCoverImage";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { ROUTES } from "@/config/routes";
import { RECIPE_DIFFICULTY_LABEL } from "@/lib/recipeAdapters";
import { RATING_STAR_CLASS, STATUS_TONE_CLASS } from "@/lib/statusStyles";
import { VEGETARIAN_STATUS_LABEL } from "@/lib/vegetarianStatus";
import { VegetarianStatus } from "@/types";
import type { Recipe } from "@/types";

export function RecipeCard({ recipe }: { recipe: Recipe }) {
  return (
    <Link
      to={ROUTES.recipeDetails(recipe.id)}
      className="block h-full rounded-xl outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
    >
      <Card className="h-full gap-0 overflow-hidden py-0 transition-shadow hover:shadow-md">
        <div className="relative aspect-video w-full overflow-hidden bg-muted">
          <RecipeCoverImage src={recipe.imageUrl} alt={recipe.title} className="size-full" />
          {recipe.vegetarianStatus === VegetarianStatus.Vegetarian && (
            <span className="absolute left-2 top-2 flex rounded-full bg-background">
              <Badge className={STATUS_TONE_CLASS.success}>
                <Leaf aria-hidden="true" />
                {VEGETARIAN_STATUS_LABEL[VegetarianStatus.Vegetarian]}
              </Badge>
            </span>
          )}
        </div>
        <CardContent className="space-y-2 py-4">
          {recipe.category && <p className="text-xs font-medium text-primary">{recipe.category}</p>}
          <div className="flex items-start justify-between gap-2">
            <h3 className="line-clamp-1 font-medium">{recipe.title}</h3>
            <Badge variant="outline" className="shrink-0">
              {RECIPE_DIFFICULTY_LABEL[recipe.difficulty]}
            </Badge>
          </div>
          <p className="line-clamp-2 text-sm text-muted-foreground">{recipe.description}</p>
          <div className="flex items-center gap-4 pt-1 text-xs text-muted-foreground">
            {recipe.durationMinutes > 0 && (
              <span className="flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                {recipe.durationMinutes} phút
              </span>
            )}
            <span className="flex items-center gap-1">
              <Star className={`h-3.5 w-3.5 ${RATING_STAR_CLASS}`} aria-hidden="true" />
              {recipe.reviewCount > 0 ? `${recipe.rating.toFixed(1)} (${recipe.reviewCount})` : "Chưa có đánh giá"}
            </span>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
