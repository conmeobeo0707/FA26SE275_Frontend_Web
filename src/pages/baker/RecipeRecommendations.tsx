import { Sparkles } from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";
import { RecipeCard } from "@/components/common/RecipeCard";
import { mockRecipes } from "@/mockdata/recipes";
import { mockBakerDashboard } from "@/mockdata/dashboard";

export default function RecipeRecommendations() {
  const recommended = mockRecipes.filter((recipe) => mockBakerDashboard.recommendedRecipes.includes(recipe.id));

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Recipe Recommendations"
        description="Personalized suggestions based on your baking history and saved ingredients."
      />
      <div className="flex items-center gap-2 rounded-lg border border-dashed p-3 text-sm text-muted-foreground">
        <Sparkles className="h-4 w-4 shrink-0 text-primary" />
        Recommendations shown below are illustrative — the AI recommendation engine is not yet connected.
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {recommended.map((recipe) => (
          <RecipeCard key={recipe.id} recipe={recipe} />
        ))}
      </div>
    </div>
  );
}
