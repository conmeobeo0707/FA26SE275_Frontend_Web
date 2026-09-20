import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Search, PlusCircle } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/common/PageHeader";
import { RecipeCard } from "@/components/common/RecipeCard";
import { mockRecipes } from "@/mockdata/recipes";
import { ROUTES } from "@/config/routes";

export default function Recipes() {
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return mockRecipes;
    return mockRecipes.filter(
      (recipe) =>
        recipe.title.toLowerCase().includes(term) ||
        recipe.category.toLowerCase().includes(term) ||
        recipe.ingredients.some((ingredient) => ingredient.toLowerCase().includes(term)),
    );
  }, [query]);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Recipes"
        description="Browse recipes, or search by ingredient to find what you can bake right now."
        actions={
          <Button asChild>
            <Link to={ROUTES.createRecipe}>
              <PlusCircle className="h-4 w-4" />
              Create recipe
            </Link>
          </Button>
        }
      />

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search by name, category, or ingredient…"
          className="pl-9"
        />
      </div>

      {filtered.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((recipe) => (
            <RecipeCard key={recipe.id} recipe={recipe} />
          ))}
        </div>
      ) : (
        <p className="py-12 text-center text-sm text-muted-foreground">No recipes match your search.</p>
      )}
    </div>
  );
}
