import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight } from "lucide-react";
import { RecipeCard } from "@/components/common/RecipeCard";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ROUTES } from "@/config/routes";
import { mapApiRecipeToCard } from "@/lib/recipeAdapters";
import { recipeApiService } from "@/services/recipeApiService";
import { recipeCategoryService } from "@/services/recipeCategoryService";
import { ApiRecipeStatus } from "@/types";

const CARDS_SHOWN = 6;

/**
 * Landing section with the best-rated published recipes. Guests load it, so both calls must stay GETs the BE
 * serves without a token. The section disappears when recipes can't be loaded.
 */
export function FeaturedRecipes() {
  const { data: recipes, isPending } = useQuery({
    queryKey: ["featured-recipes"],
    queryFn: async () => {
      const [recipePage, categoryPage] = await Promise.all([
        recipeApiService.search({
          recipeStatus: ApiRecipeStatus.Published,
          page: 0,
          size: CARDS_SHOWN,
          sort: "averageRating,desc",
        }),
        // Only the category label on the cards depends on this one.
        recipeCategoryService.list(undefined, { size: 100 }).catch(() => null),
      ]);
      const categoryNames = new Map(categoryPage?.content.map((category) => [category.id, category.name]));
      return recipePage.content.map((recipe) => mapApiRecipeToCard(recipe, categoryNames.get(recipe.categoryId ?? "")));
    },
    staleTime: 5 * 60_000,
    retry: 1,
  });

  if (!isPending && !recipes?.length) return null;

  return (
    <section aria-labelledby="featured-recipes-heading" className="mx-auto max-w-6xl px-4 pt-16 sm:px-6 sm:pt-20">
      <div className="mx-auto max-w-2xl text-center">
        <h2 id="featured-recipes-heading" className="font-display text-2xl tracking-tight sm:text-3xl">
          Công thức được yêu thích
        </h2>
        <p className="mt-3 text-muted-foreground">Những công thức được cộng đồng chấm điểm cao nhất.</p>
      </div>
      <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {isPending
          ? Array.from({ length: CARDS_SHOWN }, (_, index) => <Skeleton key={index} className="h-80 rounded-xl" />)
          : recipes?.map((recipe) => <RecipeCard key={recipe.id} recipe={recipe} />)}
      </div>
      <div className="mt-8 text-center">
        <Button size="lg" variant="outline" asChild>
          <Link to={ROUTES.recipes}>
            Xem tất cả công thức
            <ArrowRight className="size-4" />
          </Link>
        </Button>
      </div>
    </section>
  );
}
