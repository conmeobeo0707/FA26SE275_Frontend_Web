import { useEffect, useState } from "react";
import { Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "@/components/common/PageHeader";
import { useAuth } from "@/hooks/useAuth";
import { bakerstaffService } from "@/services/bakerstaffService";
import type { Recipe, RecipeVideoStatus } from "@/types";

const STATUS_VARIANT: Record<RecipeVideoStatus, "default" | "secondary" | "outline" | "destructive"> = {
  not_generated: "outline",
  queued: "secondary",
  processing: "secondary",
  ready: "default",
  failed: "destructive",
};

export default function AIVideoGeneration() {
  const { user } = useAuth();
  const [recipes, setRecipes] = useState<Recipe[]>([]);

  useEffect(() => {
    if (!user) return;
    bakerstaffService.listRecipes(user.id).then(setRecipes);
  }, [user]);

  async function handleGenerate(id: string) {
    await bakerstaffService.triggerAiVideoGeneration(id);
    setRecipes((current) => current.map((recipe) => (recipe.id === id ? { ...recipe, videoStatus: "queued" } : recipe)));
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="AI Video Generation" description="Trigger AI video generation from your recipe content and track status." />
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Recipe</TableHead>
                <TableHead>Steps</TableHead>
                <TableHead>Video status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {recipes.map((recipe) => (
                <TableRow key={recipe.id}>
                  <TableCell className="font-medium">{recipe.title}</TableCell>
                  <TableCell className="text-muted-foreground">{recipe.steps.length} steps</TableCell>
                  <TableCell>
                    <Badge variant={STATUS_VARIANT[recipe.videoStatus]} className="capitalize">
                      {recipe.videoStatus.replace("_", " ")}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={recipe.videoStatus === "queued" || recipe.videoStatus === "processing"}
                      onClick={() => handleGenerate(recipe.id)}
                    >
                      <Sparkles className="h-4 w-4" />
                      Generate
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
