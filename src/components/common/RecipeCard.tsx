import { Link } from "react-router-dom";
import { Clock, Star } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { ROUTES } from "@/config/routes";
import { RATING_STAR_CLASS } from "@/lib/statusStyles";
import type { Recipe } from "@/types";

export function RecipeCard({ recipe }: { recipe: Recipe }) {
  return (
    <Link to={ROUTES.recipeDetails(recipe.id)}>
      <Card className="overflow-hidden py-0 transition-shadow hover:shadow-md">
        <div className="aspect-video w-full overflow-hidden bg-muted">
          <img src={recipe.imageUrl} alt={recipe.title} className="h-full w-full object-cover" loading="lazy" />
        </div>
        <CardContent className="space-y-2 py-4">
          <div className="flex items-start justify-between gap-2">
            <h3 className="line-clamp-1 font-medium">{recipe.title}</h3>
            <Badge variant="outline" className="shrink-0 capitalize">
              {recipe.difficulty}
            </Badge>
          </div>
          <p className="line-clamp-2 text-sm text-muted-foreground">{recipe.description}</p>
          <div className="flex items-center gap-4 pt-1 text-xs text-muted-foreground">
            <span className="flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" />
              {recipe.durationMinutes} phút
            </span>
            <span className="flex items-center gap-1">
              <Star className={`h-3.5 w-3.5 ${RATING_STAR_CLASS}`} />
              {recipe.rating.toFixed(1)} ({recipe.reviewCount})
            </span>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
