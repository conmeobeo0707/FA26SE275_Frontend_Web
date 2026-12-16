import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Clock, Flag, Heart, Star } from "lucide-react";
import { DataPagination } from "@/components/common/DataPagination";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { recipeApiService } from "@/services/recipeApiService";
import { recipeCategoryService } from "@/services/recipeCategoryService";
import { recipeCommentService } from "@/services/recipeCommentService";
import { apiDifficultyToUi, RECIPE_PLACEHOLDER_IMAGE } from "@/lib/recipeAdapters";
import { RATING_STAR_CLASS } from "@/lib/statusStyles";
import { ROUTES } from "@/config/routes";
import { LIST_PAGE_SIZE } from "@/lib/pagination";
import type { ApiRecipe, ApiRecipeComment } from "@/types";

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
      <div className="flex flex-col gap-6">
        <Skeleton className="h-64 w-full rounded-xl sm:h-80" />
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <Skeleton className="h-7 w-64" />
              <Skeleton className="h-5 w-16 rounded-full" />
            </div>
            <Skeleton className="mt-3 h-4 w-full max-w-2xl" />
            <Skeleton className="mt-2 h-4 w-2/3 max-w-2xl" />
            <div className="mt-3 flex items-center gap-4">
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-4 w-28" />
            </div>
          </div>
          <div className="flex shrink-0 gap-2">
            <Skeleton className="h-9 w-24" />
            <Skeleton className="h-9 w-24" />
          </div>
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
    <div className="flex flex-col gap-6">
      <div className="overflow-hidden rounded-xl">
        <img
          src={recipe.imageUrls?.[0] ?? RECIPE_PLACEHOLDER_IMAGE}
          alt={recipe.title}
          className="h-64 w-full object-cover sm:h-80"
        />
      </div>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight">{recipe.title}</h1>
            <Badge variant="outline" className="capitalize">
              {apiDifficultyToUi(recipe.difficulty)}
            </Badge>
            {categoryName && <Badge variant="secondary">{categoryName}</Badge>}
          </div>
          <p className="mt-2 max-w-2xl text-muted-foreground">{recipe.description}</p>
          <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
            {durationMinutes > 0 && (
              <span className="flex items-center gap-1">
                <Clock className="h-4 w-4" />
                {durationMinutes} phút
              </span>
            )}
            <span className="flex items-center gap-1">
              <Star className={`h-4 w-4 ${RATING_STAR_CLASS}`} />
              {rating ? `${rating.average.toFixed(1)} (${rating.count} lượt đánh giá)` : "Chưa có đánh giá"}
            </span>
          </div>
        </div>
        <div className="flex shrink-0 gap-2">
          <Button variant="outline">
            <Heart className="h-4 w-4" />
            Lưu
          </Button>
          <Button variant="outline">
            <Flag className="h-4 w-4" />
            Báo cáo
          </Button>
        </div>
      </div>

      <Tabs defaultValue="steps">
        <TabsList>
          <TabsTrigger value="steps">Các bước</TabsTrigger>
          <TabsTrigger value="ingredients">Nguyên liệu</TabsTrigger>
          <TabsTrigger value="comments">Bình luận ({commentTotals.elements})</TabsTrigger>
        </TabsList>

        <TabsContent value="steps" className="mt-4 space-y-3">
          {steps.map((step) => (
            <Card key={step.id}>
              <CardHeader className="flex-row items-center gap-3 space-y-0">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-medium text-primary-foreground">
                  {step.stepNumber}
                </span>
                <CardTitle className="text-base">Bước {step.stepNumber}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">{step.instruction}</p>
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        <TabsContent value="ingredients" className="mt-4">
          <Card>
            <CardContent className="py-4">
              <ul className="grid list-disc gap-1.5 pl-4 text-sm sm:grid-cols-2">
                {recipe.ingredients.map((ingredient) => (
                  <li key={ingredient.id}>
                    {ingredient.quantity} {ingredient.unitName} {ingredient.ingredientName}
                    {ingredient.note && <span className="text-muted-foreground"> ({ingredient.note})</span>}
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="comments" className="mt-4 space-y-3">
          {commentError && <p className="text-sm text-destructive">Không thể tải bình luận. Vui lòng thử lại.</p>}
          {!commentError && comments.length === 0 && <p className="text-sm text-muted-foreground">Chưa có bình luận nào.</p>}
          {comments.map((comment) => (
            <Card key={comment.id}>
              <CardContent className="flex gap-3 py-4">
                <Avatar size="sm">
                  <AvatarImage src={comment.user?.avatarUrl} alt={comment.user?.fullName ?? "Người dùng"} />
                  <AvatarFallback>{(comment.user?.fullName ?? "U").charAt(0).toUpperCase()}</AvatarFallback>
                </Avatar>
                <div className="space-y-1">
                  <p className="text-xs font-medium text-muted-foreground">
                    {comment.user?.fullName ?? `Người dùng ${comment.userId}`}
                  </p>
                  <p className={comment.deleted ? "text-sm italic text-muted-foreground" : "text-sm"}>{comment.content}</p>
                </div>
              </CardContent>
            </Card>
          ))}
          <DataPagination page={commentPage + 1} totalPages={commentTotals.pages} onPageChange={(p) => setCommentPage(p - 1)} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
