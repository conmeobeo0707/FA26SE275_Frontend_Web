import { PageHeader } from "@/components/common/PageHeader";
import { RecipeCard } from "@/components/common/RecipeCard";
import { mockRecipes } from "@/mockdata/recipes";
import { mockBakerDashboard } from "@/mockdata/dashboard";

export default function Favorites() {
  const favorites = mockRecipes.filter((recipe) => mockBakerDashboard.recommendedRecipes.includes(recipe.id));

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Favorites" description="Recipes you've bookmarked to bake later." />
      {favorites.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {favorites.map((recipe) => (
            <RecipeCard key={recipe.id} recipe={recipe} />
          ))}
        </div>
      ) : (
        <p className="py-12 text-center text-sm text-muted-foreground">You haven&apos;t saved any recipes yet.</p>
      )}
    </div>
  );
}
