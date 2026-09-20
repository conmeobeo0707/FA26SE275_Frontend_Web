import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Clock, Flag, Heart, Star } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { recipeService } from "@/services/recipeService";
import { ROUTES } from "@/config/routes";
import type { Recipe, RecipeComment } from "@/types";

export default function RecipeDetails() {
  const { id } = useParams<{ id: string }>();
  const [recipe, setRecipe] = useState<Recipe | undefined>();
  const [comments, setComments] = useState<RecipeComment[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    setIsLoading(true);
    Promise.all([recipeService.getById(id), recipeService.getComments(id)]).then(([foundRecipe, foundComments]) => {
      setRecipe(foundRecipe);
      setComments(foundComments);
      setIsLoading(false);
    });
  }, [id]);

  if (isLoading) {
    return (
      <div className="flex flex-col gap-4">
        <Skeleton className="h-64 w-full rounded-xl" />
        <Skeleton className="h-8 w-1/2" />
        <Skeleton className="h-24 w-full" />
      </div>
    );
  }

  if (!recipe) {
    return (
      <div className="py-16 text-center">
        <p className="text-sm text-muted-foreground">Recipe not found.</p>
        <Button asChild variant="link">
          <Link to={ROUTES.recipes}>Back to recipes</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="overflow-hidden rounded-xl">
        <img src={recipe.imageUrl} alt={recipe.title} className="h-64 w-full object-cover sm:h-80" />
      </div>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight">{recipe.title}</h1>
            <Badge variant="outline" className="capitalize">
              {recipe.difficulty}
            </Badge>
          </div>
          <p className="mt-2 max-w-2xl text-muted-foreground">{recipe.description}</p>
          <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
            <span className="flex items-center gap-1">
              <Clock className="h-4 w-4" />
              {recipe.durationMinutes} min
            </span>
            <span className="flex items-center gap-1">
              <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
              {recipe.rating.toFixed(1)} ({recipe.reviewCount} reviews)
            </span>
            <span>By {recipe.authorName}</span>
          </div>
        </div>
        <div className="flex shrink-0 gap-2">
          <Button variant="outline">
            <Heart className="h-4 w-4" />
            Save
          </Button>
          <Button variant="outline">
            <Flag className="h-4 w-4" />
            Report
          </Button>
        </div>
      </div>

      <Tabs defaultValue="steps">
        <TabsList>
          <TabsTrigger value="steps">Steps</TabsTrigger>
          <TabsTrigger value="ingredients">Ingredients</TabsTrigger>
          <TabsTrigger value="comments">Comments ({comments.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="steps" className="mt-4 space-y-3">
          {recipe.steps.map((step) => (
            <Card key={step.order}>
              <CardHeader className="flex-row items-center gap-3 space-y-0">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-medium text-primary-foreground">
                  {step.order}
                </span>
                <CardTitle className="text-base">{step.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">{step.description}</p>
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        <TabsContent value="ingredients" className="mt-4">
          <Card>
            <CardContent className="py-4">
              <ul className="grid list-disc gap-1.5 pl-4 text-sm sm:grid-cols-2">
                {recipe.ingredients.map((ingredient) => (
                  <li key={ingredient}>{ingredient}</li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="comments" className="mt-4 space-y-3">
          {comments.length === 0 && <p className="text-sm text-muted-foreground">No comments yet.</p>}
          {comments.map((comment) => (
            <Card key={comment.id}>
              <CardContent className="space-y-1 py-4">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium">{comment.authorName}</p>
                  <span className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                    {comment.rating}
                  </span>
                </div>
                <p className="text-sm text-muted-foreground">{comment.content}</p>
              </CardContent>
            </Card>
          ))}
        </TabsContent>
      </Tabs>
    </div>
  );
}
