import { Link } from "react-router-dom";
import { PlusCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/common/PageHeader";
import { RecipeCard } from "@/components/common/RecipeCard";
import { mockRecipes } from "@/mockdata/recipes";
import { mockBakerDashboard } from "@/mockdata/dashboard";
import { ROUTES } from "@/config/routes";

export default function MyRecipes() {
  const myRecipes = mockRecipes.filter((recipe) => mockBakerDashboard.myRecipes.includes(recipe.id));

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="My Recipes"
        description="Recipes you've created and published."
        actions={
          <Button asChild>
            <Link to={ROUTES.createRecipe}>
              <PlusCircle className="h-4 w-4" />
              Create recipe
            </Link>
          </Button>
        }
      />
      {myRecipes.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {myRecipes.map((recipe) => (
            <RecipeCard key={recipe.id} recipe={recipe} />
          ))}
        </div>
      ) : (
        <p className="py-12 text-center text-sm text-muted-foreground">You haven&apos;t created any recipes yet.</p>
      )}
    </div>
  );
}
