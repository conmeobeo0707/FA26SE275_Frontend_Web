import { useEffect, useRef, useState } from "react";
import { Search } from "lucide-react";
import { DataPagination } from "@/components/common/DataPagination";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/common/PageHeader";
import { RecipeCard } from "@/components/common/RecipeCard";
import { RecommendedRecipes } from "./RecommendedRecipes";
import { recipeApiService } from "@/services/recipeApiService";
import { recipeCategoryService } from "@/services/recipeCategoryService";
import { mapApiRecipeToCard } from "@/lib/recipeAdapters";
import { useAuth } from "@/hooks/useAuth";
import { useUrlPage, useUrlState } from "@/hooks/useUrlState";
import { ApiRecipeStatus, UserRole } from "@/types";
import type { Recipe } from "@/types";

const PAGE_SIZE = 24;
const SEARCH_DEBOUNCE_MS = 300;

export default function Recipes() {
  const { user } = useAuth();
  const [query, setQuery] = useUrlState("q", "");
  const [page, setPage] = useUrlPage();
  const [totalPages, setTotalPages] = useState(0);
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let cancelled = false;

    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setIsLoading(true);
      setError(null);
      Promise.all([
        recipeApiService.search({
          search: query.trim() || undefined,
          recipeStatus: ApiRecipeStatus.Published,
          page,
          size: PAGE_SIZE,
        }),
        recipeCategoryService.list(undefined, { size: 100 }),
      ])
        .then(([recipePage, categoryPage]) => {
          if (cancelled) return;
          const categoryNames = new Map(categoryPage.content.map((category) => [category.id, category.name]));
          setTotalPages(recipePage.totalPages);
          setRecipes(recipePage.content.map((recipe) => mapApiRecipeToCard(recipe, categoryNames.get(recipe.categoryId ?? ""))));
        })
        .catch(() => {
          if (!cancelled) setError("Không thể tải công thức. Vui lòng thử lại.");
        })
        .finally(() => {
          if (!cancelled) setIsLoading(false);
        });
    }, SEARCH_DEBOUNCE_MS);

    return () => {
      cancelled = true;
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [query, page]);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Công thức"
        description="Khám phá công thức, hoặc tìm theo tên hay danh mục để biết bạn có thể làm món gì ngay bây giờ."
      />

      {user?.role === UserRole.Customer && <RecommendedRecipes />}

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          aria-label="Tìm công thức"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setPage(0);
          }}
          placeholder="Tìm theo tên hoặc danh mục…"
          className="pl-9"
        />
      </div>

      {error && <p className="py-4 text-center text-sm text-destructive">{error}</p>}

      {!error && isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, index) => (
            <div key={index} className="aspect-4/5 animate-pulse rounded-xl bg-muted" />
          ))}
        </div>
      ) : !error && recipes.length > 0 ? (
        <section aria-labelledby="all-recipes-heading">
          {/* Visually hidden: gives the RecipeCard <h3> titles a parent <h2> under the page <h1>. */}
          <h2 id="all-recipes-heading" className="sr-only">Tất cả công thức</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {recipes.map((recipe) => (
              <RecipeCard key={recipe.id} recipe={recipe} />
            ))}
          </div>
        </section>
      ) : !error ? (
        <p className="py-12 text-center text-sm text-muted-foreground">Không có công thức nào khớp với tìm kiếm của bạn.</p>
      ) : null}

      {!error && !isLoading && (
        <DataPagination page={page + 1} totalPages={totalPages} onPageChange={(p) => setPage(p - 1)} />
      )}
    </div>
  );
}
