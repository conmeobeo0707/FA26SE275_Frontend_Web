import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ChefHat, PlusCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "@/components/common/PageHeader";
import { ROUTES } from "@/config/routes";
import { useAuth } from "@/hooks/useAuth";
import { bakerstaffService } from "@/services/bakerstaffService";
import type { Recipe } from "@/types";

export default function RecipeList() {
  const { user } = useAuth();
  const [recipes, setRecipes] = useState<Recipe[]>([]);

  useEffect(() => {
    if (!user) return;
    bakerstaffService.listRecipes(user.id).then(setRecipes);
  }, [user]);

  async function handleDelete(id: string) {
    await bakerstaffService.deleteRecipe(id);
    setRecipes((current) => current.filter((recipe) => recipe.id !== id));
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="My Recipes"
        description="Manage the recipes you've authored."
        actions={
          <Button asChild>
            <Link to={ROUTES.BAKERSTAFF.recipeUpload}>
              <PlusCircle className="h-4 w-4" />
              New recipe
            </Link>
          </Button>
        }
      />
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Title</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Rating</TableHead>
                <TableHead>Video</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {recipes.map((recipe) => (
                <TableRow key={recipe.id}>
                  <TableCell className="flex items-center gap-2 font-medium">
                    <ChefHat className="h-4 w-4 text-muted-foreground" />
                    {recipe.title}
                  </TableCell>
                  <TableCell className="text-muted-foreground">{recipe.category}</TableCell>
                  <TableCell>
                    <Badge variant={recipe.status === "published" ? "default" : "outline"} className="capitalize">
                      {recipe.status}
                    </Badge>
                  </TableCell>
                  <TableCell>{recipe.rating.toFixed(1)} ({recipe.reviewCount})</TableCell>
                  <TableCell>
                    <Badge variant="outline" className="capitalize">
                      {recipe.videoStatus.replace("_", " ")}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="sm" asChild>
                      <Link to={ROUTES.BAKERSTAFF.recipeEdit(recipe.id)}>Edit</Link>
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => handleDelete(recipe.id)}>
                      Delete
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
