import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Clock, Star, Users } from "lucide-react";
import { DataPagination } from "@/components/common/DataPagination";
import { RecipeCoverImage } from "@/components/common/RecipeCoverImage";
import { EmptyState } from "@/components/common/EmptyState";
import { ErrorState } from "@/components/common/ErrorState";
import { RecipeCommentItem, RecipeIngredientList, RecipeStepList, RecipeToolList } from "@/components/recipes/RecipeDetailSections";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { recipeApiService } from "@/services/recipeApiService";
import { recipeCategoryService } from "@/services/recipeCategoryService";
import { recipeCommentService } from "@/services/recipeCommentService";
import { apiDifficultyToUi, RECIPE_DIFFICULTY_LABEL } from "@/lib/recipeAdapters";
import { RATING_STAR_CLASS, STATUS_TONE_CLASS } from "@/lib/statusStyles";
import { VEGETARIAN_STATUS_LABEL } from "@/lib/vegetarianStatus";
import { ROUTES } from "@/config/routes";
import { LIST_PAGE_SIZE } from "@/lib/pagination";
import { VegetarianStatus } from "@/types";
import type { ApiRecipe, ApiRecipeComment } from "@/types";

const PAGE_CLASS = "mx-auto flex max-w-6xl flex-col gap-6 px-4 py-8 sm:px-6";

export default function RecipeDetails() {
  const { id } = useParams<{ id: string }>();
  const [recipe, setRecipe] = useState<ApiRecipe | undefined>();
  const [categoryName, setCategoryName] = useState<string | null>(null);
  const [comments, setComments] = useState<ApiRecipeComment[]>([]);
  const [commentPage, setCommentPage] = useState(0);
  const [commentTotals, setCommentTotals] = useState({ elements: 0, pages: 0 });
  const [commentError, setCommentError] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    setIsLoading(true);
    setNotFound(false);

    recipeApiService
      .get(id)
      .then(async (foundRecipe) => {
        if (cancelled) return;
        setRecipe(foundRecipe);

        const category = foundRecipe.categoryId
          ? await recipeCategoryService.get(foundRecipe.categoryId).catch(() => null)
          : null;
        if (cancelled) return;
        setCategoryName(category?.name ?? null);
      })
      .catch(() => {
        if (!cancelled) setNotFound(true);
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [id]);

  useEffect(() => {
    setCommentPage(0);
  }, [id]);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    setCommentError(false);
    recipeCommentService
      .listByRecipe(id, undefined, { page: commentPage, size: LIST_PAGE_SIZE })
      .then((result) => {
        if (cancelled) return;
        setComments(result.content);
        setCommentTotals({ elements: result.totalElements, pages: result.totalPages });
      })
      .catch(() => {
        if (!cancelled) setCommentError(true);
      });
    return () => {
      cancelled = true;
    };
  }, [id, commentPage]);

  if (isLoading) {
    return (
      <div className={PAGE_CLASS}>
        <Skeleton className="h-72 w-full rounded-xl" />
        <div className="grid gap-4 lg:grid-cols-[300px_1fr]">
          <Skeleton className="h-80 rounded-xl" />
          <Skeleton className="h-80 rounded-xl" />
        </div>
      </div>
    );
  }

  if (notFound || !recipe) {
    return (
      <div className="py-16 text-center">
        <p className="text-sm text-muted-foreground">Không tìm thấy công thức.</p>
        <Button asChild variant="link">
          <Link to={ROUTES.recipes}>Quay lại danh sách công thức</Link>
        </Button>
      </div>
    );
  }

  const durationMinutes = (recipe.prepTimeMinutes ?? 0) + (recipe.cookTimeMinutes ?? 0);
  const rating = recipe.ratingCount ? { average: Number(recipe.averageRating ?? 0), count: recipe.ratingCount } : null;
  const steps = recipe.steps.slice().sort((a, b) => a.stepNumber - b.stepNumber);

  return (
    <div className={PAGE_CLASS}>
      <Card className="overflow-hidden py-0">
        <div className="grid md:grid-cols-[2fr_3fr]">
          <RecipeCoverImage
            src={recipe.imageUrls?.[0]}
            alt={recipe.title}
            className="aspect-4/3 size-full max-h-80 md:max-h-none"
          />
          <div className="flex min-w-0 flex-col gap-4 p-6 md:justify-center md:p-8">
            <div className="flex flex-wrap gap-2">
              {categoryName && <Badge variant="outline">{categoryName}</Badge>}
              <Badge variant="outline">{RECIPE_DIFFICULTY_LABEL[apiDifficultyToUi(recipe.difficulty)]}</Badge>
              {recipe.vegetarianStatus === VegetarianStatus.Vegetarian && (
                <Badge className={STATUS_TONE_CLASS.success}>{VEGETARIAN_STATUS_LABEL[recipe.vegetarianStatus]}</Badge>
              )}
            </div>
            <div>
              <h1 className="text-2xl font-semibold tracking-tight text-balance wrap-break-word sm:text-3xl">
                {recipe.title}
              </h1>
              {recipe.description && (
                <p className="mt-2 leading-relaxed text-muted-foreground">{recipe.description}</p>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted-foreground">
              {durationMinutes > 0 && (
                <span className="flex items-center gap-1.5">
                  <Clock className="size-4" aria-hidden="true" />
                  {durationMinutes} phút
                </span>
              )}
              {!!recipe.servings && (
                <span className="flex items-center gap-1.5">
                  <Users className="size-4" aria-hidden="true" />
                  {recipe.servings} khẩu phần
                </span>
              )}
              <span className="flex items-center gap-1.5">
                <Star className={`size-4 ${RATING_STAR_CLASS}`} aria-hidden="true" />
                {rating ? `${rating.average.toFixed(1)} (${rating.count} lượt đánh giá)` : "Chưa có đánh giá"}
              </span>
            </div>
            {!!recipe.allergens?.length && (
              <div className="flex flex-wrap items-center gap-1.5 border-t pt-4 text-sm">
                <span className="text-muted-foreground">Chất gây dị ứng:</span>
                {recipe.allergens.map((allergen) => (
                  <Badge key={allergen.id} className={STATUS_TONE_CLASS.warning}>
                    {allergen.name}
                  </Badge>
                ))}
              </div>
            )}
          </div>
        </div>
      </Card>

      <Tabs defaultValue="guide">
        <TabsList>
          <TabsTrigger value="guide">Hướng dẫn</TabsTrigger>
          <TabsTrigger value="comments">Bình luận ({commentTotals.elements})</TabsTrigger>
        </TabsList>

        <TabsContent value="guide" className="grid items-start gap-4 pt-4 lg:grid-cols-[300px_1fr]">
          <div className="flex flex-col gap-4 lg:sticky lg:top-4">
            <Card>
              <CardContent className="flex flex-col gap-3">
                <h2 className="font-semibold">Nguyên liệu</h2>
                <RecipeIngredientList ingredients={recipe.ingredients} />
              </CardContent>
            </Card>

            {recipe.tools.length > 0 && (
              <Card>
                <CardContent className="flex flex-col gap-3">
                  <h2 className="font-semibold">Dụng cụ</h2>
                  <RecipeToolList tools={recipe.tools} />
                </CardContent>
              </Card>
            )}
          </div>

          <div className="flex min-w-0 flex-col gap-4">
            {recipe.videoUrl && (
              <div className="aspect-video w-full overflow-hidden rounded-xl bg-black">
                <video src={recipe.videoUrl} controls preload="metadata" className="size-full object-contain" />
              </div>
            )}

            <Card>
              <CardContent className="flex flex-col gap-5">
                <h2 className="font-semibold">Các bước thực hiện ({steps.length})</h2>
                <RecipeStepList steps={steps} />
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="comments" className="flex flex-col gap-4 pt-4">
          <Card>
            <CardContent>
              {commentError ? (
                <ErrorState compact message="Không thể tải bình luận. Vui lòng thử lại." />
              ) : comments.length === 0 ? (
                <EmptyState compact title="Chưa có bình luận nào." />
              ) : (
                <ul className="divide-y">
                  {comments.map((comment) => (
                    <li key={comment.id} className="py-4 first:pt-0 last:pb-0">
                      <RecipeCommentItem comment={comment} fallbackName="Thành viên" />
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
          <DataPagination page={commentPage + 1} totalPages={commentTotals.pages} onPageChange={(p) => setCommentPage(p - 1)} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
