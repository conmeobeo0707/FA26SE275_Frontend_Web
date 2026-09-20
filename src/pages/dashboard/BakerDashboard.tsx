import { Link } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatCard } from "@/components/common/StatCard";
import { mockBakerDashboard } from "@/mockdata/dashboard";
import { mockRecipes } from "@/mockdata/recipes";
import { ROUTES } from "@/config/routes";

function RecipeList({ ids }: { ids: string[] }) {
  const recipes = ids
    .map((id) => mockRecipes.find((recipe) => recipe.id === id))
    .filter((recipe): recipe is NonNullable<typeof recipe> => Boolean(recipe));

  return (
    <div className="space-y-3">
      {recipes.map((recipe) => (
        <Link
          key={recipe.id}
          to={ROUTES.recipeDetails(recipe.id)}
          className="flex items-center gap-3 rounded-lg border p-2 transition-colors hover:bg-muted/50"
        >
          <img src={recipe.imageUrl} alt="" className="h-12 w-12 rounded-md object-cover" />
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{recipe.title}</p>
            <p className="text-xs text-muted-foreground">{recipe.category}</p>
          </div>
        </Link>
      ))}
    </div>
  );
}

export function BakerDashboard() {
  const { stats, recommendedRecipes, recentlyViewed, myRecipes } = mockBakerDashboard;

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => (
          <StatCard key={stat.label} {...stat} />
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Recommended for you</CardTitle>
          </CardHeader>
          <CardContent>
            <RecipeList ids={recommendedRecipes} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Recently viewed</CardTitle>
          </CardHeader>
          <CardContent>
            <RecipeList ids={recentlyViewed} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">My recipes</CardTitle>
          </CardHeader>
          <CardContent>
            <RecipeList ids={myRecipes} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
