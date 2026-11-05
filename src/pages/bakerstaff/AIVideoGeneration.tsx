import { useEffect, useState } from "react";
import { Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "@/components/common/PageHeader";
import { useAuth } from "@/hooks/useAuth";
import { recipeApiService } from "@/services/recipeApiService";
import type { ApiRecipe, RecipeVideoStatus } from "@/types";

const STATUS_VARIANT: Record<RecipeVideoStatus, "default" | "secondary" | "outline" | "destructive"> = {
  not_generated: "outline",
  queued: "secondary",
  processing: "secondary",
  ready: "default",
  failed: "destructive",
};

const STATUS_LABEL: Record<RecipeVideoStatus, string> = {
  not_generated: "Chưa tạo",
  queued: "Đang chờ",
  processing: "Đang xử lý",
  ready: "Đã sẵn sàng",
  failed: "Thất bại",
};

export default function AIVideoGeneration() {
  const { user } = useAuth();
  const [recipes, setRecipes] = useState<ApiRecipe[]>([]);
  // The backend has no AI-video-generation endpoint yet — "triggering"
  // generation is still local-only UI state, seeded from whether a video is
  // already attached to the recipe.
  const [statusOverrides, setStatusOverrides] = useState<Record<string, RecipeVideoStatus>>({});

  useEffect(() => {
    if (!user) return;
    recipeApiService.search({ userId: user.id, size: 100 }).then(({ content }) => setRecipes(content));
  }, [user]);

  function statusFor(recipe: ApiRecipe): RecipeVideoStatus {
    return statusOverrides[recipe.id] ?? (recipe.videoUrl ? "ready" : "not_generated");
  }

  function handleGenerate(id: string) {
    setStatusOverrides((current) => ({ ...current, [id]: "queued" }));
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Tạo Video AI" description="Kích hoạt tạo video AI từ nội dung công thức của bạn và theo dõi trạng thái." />
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Công thức</TableHead>
                <TableHead>Bước thực hiện</TableHead>
                <TableHead>Trạng thái video</TableHead>
                <TableHead className="text-right">Hành động</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {recipes.map((recipe) => {
                const status = statusFor(recipe);
                return (
                  <TableRow key={recipe.id}>
                    <TableCell className="font-medium">{recipe.title}</TableCell>
                    <TableCell className="text-muted-foreground">{recipe.steps.length} bước</TableCell>
                    <TableCell>
                      <Badge variant={STATUS_VARIANT[status]} className="capitalize">
                        {STATUS_LABEL[status]}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={status === "queued" || status === "processing"}
                        onClick={() => handleGenerate(recipe.id)}
                      >
                        <Sparkles className="h-4 w-4" />
                        Tạo
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
